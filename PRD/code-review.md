# Voyager Travel App — Code Review

**Date:** 2026-06-17
**Reviewer:** Code Reviewer Agent
**Repository:** C:\Users\User\OneDrive\Documents\Agentforce Hackathon
**Scope:** Recently implemented/changed backend (auth, users, booking, payments, baggage, userStore, SF client, auth middleware) and frontend (AuthContext, vite.config, and JSX bug-fix pages/components). Supersedes the older `CODE_REVIEW_REPORT.md` for the items below.

---

## Executive Summary

Overall health: **Functional for a hackathon demo, but with one build/runtime-breaking flow and a cluster of real security issues that should not ship to anything internet-facing.**

The fallback architecture (Salesforce / MuleSoft / Stripe / Agentforce all degrade to in-memory or mock implementations) is consistently applied and is the strongest part of the change set. Auth, claims, complaints, currency, and chat contracts line up cleanly between frontend and backend.

The headline problems:

1. **The baggage claim flow is broken end-to-end.** The backend generates a **6-digit** PIN, but both the registration and claim inputs in `Baggage.jsx` are capped at `maxLength="4"`. A user can never type the PIN required to claim. This is a hard functional regression introduced by the "PIN changed to 6 digits" change without updating the frontend.
2. **The baggage status polling never fetches.** `startStatusPolling` is created in the same handler that calls `setBaggageId(...)`, so its closure captures the stale `baggageId === null`, and the interval's `if (!baggageId) return;` short-circuits forever. The tracking screen sits on "Loading status..." indefinitely.
3. **SOQL injection** is present everywhere user input or token claims are interpolated into SOQL strings (`userService.findByEmail`, `auth.js /me`, `users.js /me`). Only latent today because Salesforce is off by default, but it is a genuine injection vector the moment `SF_INSTANCE_URL` is set.
4. **The baggage PIN is returned to the caller on register** (`pin: baggagePin` in the register response, and rendered in the UI). The CONTEXT explicitly flags this tension. The claim flow itself correctly never returns the PIN, so the constraint violation is isolated to the register response.

No raw passwords or `PasswordHash` values are leaked in any response, and no Stripe/SF/MuleSoft secrets are exposed to the frontend. Those constraints are met.

---

## Findings (numbered, by severity)

### 1. Baggage PIN length mismatch breaks the entire claim flow — CRITICAL
- **File:** `frontend/src/pages/app/Baggage.jsx` lines 341 and 493 (`maxLength="4"`, placeholder "4-digit PIN" / "Enter 4-digit PIN") vs `backend/src/routes/baggage.js` line 221 (`String(Math.floor(100000 + Math.random() * 900000))` → 6 digits).
- **Description:** The server issues a 6-digit PIN and stores it. The claim handler compares `baggage.pin !== pin` (strict string compare). The UI input only accepts 4 characters, so the user physically cannot enter the 6-digit value. Every legitimate claim attempt returns `400 Invalid PIN`.
- **Suggested fix:** Update both inputs and the placeholders:
  ```jsx
  maxLength="6"
  placeholder="6-digit PIN"   // and "Enter 6-digit PIN"
  ```
  Drop the optional user-supplied PIN field entirely (see Finding 6) since the backend ignores it.
- **Reasoning:** This is a guaranteed, reproducible failure of the headline baggage feature. Highest priority.

### 2. Baggage status polling captures a stale `baggageId` and never fetches — CRITICAL
- **File:** `frontend/src/pages/app/Baggage.jsx` lines 52–92.
- **Description:** Inside `registerBaggage`, `setBaggageId(res.data.baggageId)` is called, then `startStatusPolling()` runs synchronously. React state updates are asynchronous, so the closure created by `startStatusPolling` still sees `baggageId === null`; its first line `if (!baggageId) return;` aborts on every tick. The tracking screen never leaves "Loading status...". Additionally, `let statusInterval = null;` is a render-scoped local (re-initialized to `null` on every render), so `stopStatusPolling`/the unmount cleanup cannot reliably clear the timer — a leak.
- **Suggested fix:** Pass the id explicitly and store the interval in a ref:
  ```jsx
  const statusIntervalRef = useRef(null);

  const startStatusPolling = (id) => {
    statusIntervalRef.current = setInterval(async () => {
      try {
        const res = await authAxios.get(`/baggage/${id}/status`);
        setStatusData(res.data);
        if (res.data.status === 'Claimed') {
          clearInterval(statusIntervalRef.current);
          setStep('claimed');
          setClaimSuccess(true);
        }
      } catch (err) { setStatusError('Failed to update status'); }
    }, 5000);
  };
  // call: startStatusPolling(res.data.baggageId);
  // cleanup: if (statusIntervalRef.current) clearInterval(statusIntervalRef.current);
  ```
- **Reasoning:** Without this, tracking and the auto-advance-to-claimed behavior are dead, and timers leak across mount/unmount.

### 3. SOQL injection via interpolated user input / token claims — HIGH
- **Files:** `backend/src/services/userService.js` line 5 (`... WHERE Email__c = '${email}'`); `backend/src/routes/auth.js` line 158 (`... WHERE Id = '${req.user.sfId}'`); `backend/src/routes/users.js` line 12 (same).
- **Description:** Raw `email` (attacker-controlled at login/signup) and `req.user.sfId` are concatenated into SOQL. An email like `x' OR Email__c != '` alters the query. Latent today because the SF branch only runs when `SF_INSTANCE_URL` is set and fallback is inactive, but it is a real injection the moment Salesforce is enabled.
- **Suggested fix:** Escape single quotes / backslashes before interpolation (SOQL has no parameterized query API over REST, so sanitize):
  ```js
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'");
  // WHERE Email__c = '${esc(email)}'
  ```
  Better: validate `email` against an email regex and reject non-conforming input before querying.
- **Reasoning:** Injection that can bypass authentication or exfiltrate other users' records once SF is live.

### 4. Baggage PIN returned to caller on register — HIGH (CONTEXT constraint)
- **File:** `backend/src/routes/baggage.js` line 253 (`pin: baggagePin`); surfaced in `frontend/src/pages/app/Baggage.jsx` lines 369–371.
- **Description:** CONTEXT states the baggage PIN must never be returned to the caller in the claim flow, and explicitly flags the register response as a known tension. The claim flow (`POST /:baggageId/claim`) correctly never echoes the PIN — good. But `POST /register` returns it and the UI prints it. If the intent is "the PIN is a secret the holder must already possess," returning it on register defeats the security model (anyone who can register can read the PIN, then anyone calling status... cannot, but the registrant can hand it off trivially).
- **Suggested fix:** Decide the security model and document it. If the PIN must stay server-side, remove `pin` from the register response and deliver it out-of-band (email/SMS mock). If the demo intentionally shows it once, leave a code comment asserting that and confirm with product. At minimum, never log it (currently it is not logged — good).
- **Reasoning:** Directly named CONTEXT constraint; needs an explicit decision rather than an accidental leak.

### 5. Hardcoded JWT fallback secret — MEDIUM
- **Files:** `backend/src/middleware/auth.js` line 13 and `backend/src/routes/auth.js` line 8 (`|| 'fallback-secret'`).
- **Description:** When `JWT_SECRET` is unset, tokens are signed/verified with the well-known string `'fallback-secret'`. Anyone can forge a valid token (arbitrary `sfId`, `tier`, `email`) and pass `authMiddleware`. Documented as demo-only in `.env.example`, which is the right call, but it is a full auth bypass if it ever runs without the env var in a reachable environment.
- **Suggested fix:** Keep the fallback for local demo, but log a loud warning on boot when `JWT_SECRET` is absent, and consider refusing to start outside `NODE_ENV !== 'production'`:
  ```js
  if (!process.env.JWT_SECRET) console.warn('[SECURITY] JWT_SECRET not set — using insecure demo secret');
  ```
- **Reasoning:** Acceptable for the hackathon; flagged so it is a conscious decision, not a surprise in deployment.

### 6. Register accepts a user `pin` field that the backend silently ignores — MEDIUM
- **Files:** `frontend/src/pages/app/Baggage.jsx` lines 335–346 (PIN input, sent in `registrationData`) vs `backend/src/routes/baggage.js` lines 186, 219–221 (destructures `pin` but always overwrites with a generated PIN).
- **Description:** The form invites the user to choose a PIN ("Optional - leave blank to generate"), but the server unconditionally generates one and never honors the supplied value. Confusing contract: the user thinks they set a PIN, then is shown a different one.
- **Suggested fix:** Remove the PIN input from the registration form (simplest, matches the "PIN is server-issued" model) OR honor it server-side with validation (6 digits) if user-chosen PINs are desired. Do not do both half-way.
- **Reasoning:** API-contract mismatch that produces user confusion; ties into Findings 1 and 4.

### 7. Global fallback flag strands real Salesforce users after a single failure — MEDIUM
- **File:** `backend/src/services/userStore.js` lines 4, 22–29 (`_fallback` module-global) used across `auth.js` and `users.js`.
- **Description:** `activateFallback()` flips a process-wide flag the first time any SF call throws. After that, all auth (signup/login/me) is served from the in-memory map, so a user created earlier in Salesforce can no longer log in (they are not in the map), and newly created users live only in memory. For a transient SF blip this permanently degrades the whole process until restart.
- **Suggested fix:** For a hackathon this is acceptable; document it. If you want resilience, scope the fallback per-request (try SF, catch, fall back for that call only) or add a timed reset of `_fallback`.
- **Reasoning:** Surprising behavior under partial outages; low likelihood in demo, real in production.

### 8. Booking amount and pricing computed client-side and trusted — MEDIUM (business-logic placement)
- **Files:** `frontend/src/pages/app/Booking.jsx` lines 24–30 (`calculateAmount`) and the `amount` posted to `/booking` and `/payments/create-intent`.
- **Description:** Fare pricing (Economy/Business/First × passengers) lives in the frontend and is sent as `amount`. CONTEXT says business logic belongs in MuleSoft, not re-implemented here. The backend booking route also trusts `amount`/`paymentStatus` from the client and stores them verbatim. A client could pay $1 for a First-class booking.
- **Suggested fix:** Treat client `amount` as advisory only. When MuleSoft is wired, derive the authoritative price server-side (or via MuleSoft) and reconcile against the Stripe intent. For the demo, add a comment noting the price is mock/non-authoritative.
- **Reasoning:** Demonstrably violates the "no business logic re-implementation" constraint and is an obvious tamper vector; low urgency for a mock but worth flagging.

### 9. Baggage claim ownership check can 500 for fallback tokens missing `email` — LOW
- **File:** `backend/src/routes/baggage.js` line 352 (`baggage.passengerEmail !== user.email`).
- **Description:** Ownership is verified by `user.email` from the JWT. All current token-issuing paths include `email`, so this is fine today. But there is no guard if a token without `email` is ever issued — the comparison would silently fail-closed (403), which is safe, but worth noting the dependency on the JWT always carrying `email`.
- **Suggested fix:** None required; optionally assert `req.user.email` exists in `authMiddleware` or document the JWT payload contract.
- **Reasoning:** Defensive note, not a live bug.

### 10. `SearchStrip` / `ErrorToast` referenced but not reviewed for the `onSearch` contract — LOW
- **Files:** `frontend/src/components/SearchStrip.jsx`, `frontend/src/components/ErrorToast.jsx` (imported in Dashboard / available but not in the changed set).
- **Description:** Out of the stated change scope; `Dashboard` passes `onSearch={setSearchQuery}` and `FlightBoard` consumes `filterQuery`, which is internally consistent. No action.
- **Reasoning:** Completeness note.

### 11. `Math.random()` PIN is not cryptographically secure — LOW
- **File:** `backend/src/routes/baggage.js` line 221.
- **Description:** The PIN uses `Math.random()`, which is predictable. The baggage ID correctly uses `crypto.randomBytes`. For a real claim-secret, the PIN should also use `crypto`.
- **Suggested fix:** `const baggagePin = String(crypto.randomInt(100000, 1000000));`
- **Reasoning:** Minor for a demo; trivial to harden and consistent with the already-imported `crypto`.

---

## API Contract Verification (every frontend → backend call)

Base URL resolution: `AuthContext` sets axios `baseURL = import.meta.env.VITE_API_URL || '/api'`; `vite.config.js` proxies `/api → http://localhost:5000`. `server.js` mounts every router at `/api/<name>`. Paths below are the frontend-relative calls.

| # | Frontend call | Method | Backend route | Body / params (FE → BE) | Verdict |
|---|---|---|---|---|---|
| 1 | `auth.login` → `${API_BASE}/auth/login` (AuthContext:43) | POST | `auth.js` `/login` | `{email, password}` | ✅ Match; returns `{token, user}` |
| 2 | `auth.signup` → `${API_BASE}/auth/signup` (AuthContext:51) | POST | `auth.js` `/signup` | `{firstName,lastName,email,phone,tier,password}` | ✅ Match; BE requires email/password/firstName/lastName |
| 3 | `/users/me` (AuthContext:30) | GET | `users.js` `/me` (auth) | header bearer | ✅ Match; `/auth/me` also exists (dup, harmless) |
| 4 | `/chat/message` (AgentChat:33) | POST | `chat.js` `/message` (auth) | `{message}` → `{reply}` | ✅ Match |
| 5 | `/booking` (Booking:35) | POST | `booking.js` `/` (auth) | `{tripType,from,to,departDate,returnDate,travelClass,passengers,amount,paymentStatus}` → `{bookingId, booking}` | ✅ Match |
| 6 | `/payments/create-intent` (PaymentModal:80) | POST | `payments.js` `/create-intent` (auth) | `{amount,currency}` → `{clientSecret, fallback?}` | ✅ Match |
| 7 | `/claims` (Claims:30) | POST | `claims.js` `/` (auth) | `{title,frequentFlyerNumber,area,pnr,flightNumber,flightDate,sectorFrom,sectorTo,details}` → `{caseId, compensation, ...}` | ✅ Match; FE reads `res.data.compensation.notes` which BE always provides |
| 8 | `/complaints` (Complaints:23) | POST | `complaints.js` `/` (auth) | `{category,details}` → `{caseId}` | ✅ Match |
| 9 | `/currency/rates` (Currency:23) | GET | `currency.js` `/rates` (auth) | `?base=` → `{base, rates, timestamp}` | ✅ Match |
| 10 | `/currency/transfer` (Currency:45) | POST | `currency.js` `/transfer` (auth) | `{amount,currency,recipient}` → `{message,qrCode,paymentInfo}` | ✅ Match |
| 11 | `/baggage/eligibility` (Baggage:34) | GET | `baggage.js` `/eligibility` (auth) | `?pnr&flightNumber&flightDate` → `{eligible,reason,weightLimitKg,flight,passenger}` | ✅ Match |
| 12 | `/baggage/register` (Baggage:58) | POST | `baggage.js` `/register` (auth) | `{pnr,flightNumber,flightDate,weight,dimensions,description,pin}` | ⚠️ `pin` sent but ignored (Finding 6); response `pin` is 6 digits (Finding 1) |
| 13 | `/baggage/:id/status` (Baggage:79,111) | GET | `baggage.js` `/:baggageId/status` (auth) | path id → `{status,trackingEvents,...}` | ✅ Match (but never called due to Finding 2) |
| 14 | `/baggage/:id/claim` (Baggage:107) | POST | `baggage.js` `/:baggageId/claim` (auth) | `{pin}` → `{status:'Claimed', claimedAt}` | ⚠️ Path/body correct, but UI caps PIN at 4 digits vs 6-digit secret (Finding 1) |

**Contract conclusion:** All paths and methods are correct. The only contract defects are the baggage PIN length/echo/ignored-field issues (Findings 1, 4, 6).

---

## Security Findings (summary)

| Severity | Issue | Location |
|---|---|---|
| HIGH | SOQL injection via interpolated `email` / `sfId` | `userService.js:5`, `auth.js:158`, `users.js:12` |
| HIGH | Baggage PIN returned to caller on register (CONTEXT constraint) | `baggage.js:253`, `Baggage.jsx:369` |
| MEDIUM | Hardcoded `fallback-secret` enables token forgery if `JWT_SECRET` unset | `middleware/auth.js:13`, `auth.js:8` |
| MEDIUM | Client-supplied `amount`/`paymentStatus` trusted server-side | `booking.js:10,47`, `Booking.jsx:24` |
| LOW | PIN uses non-crypto `Math.random()` | `baggage.js:221` |
| LOW | No ownership check on `GET /baggage/:id/status` (any authed user can read any baggage by id) | `baggage.js:268`, comment at 278 acknowledges it |

**Constraints satisfied (verified):**
- No raw passwords stored or returned — bcrypt hashing only; `passwordHash` never appears in any response body.
- No `PasswordHash` / `PasswordHash__c` returned — `/me`, login, and signup responses select/return only id/email/name/phone/tier.
- No Stripe/SF/MuleSoft **secret** keys reach the frontend — only the Stripe **publishable** key (`VITE_STRIPE_PUBLISHABLE_KEY`) is used client-side, which is correct. `clientSecret` returned by `/payments/create-intent` is per-intent and intended for the browser.
- Business logic (compensation rules, flight/booking data) is mocked in-process and clearly marked as MuleSoft/Agentforce stand-ins; the one leak is frontend fare pricing (Finding 8).
- `.env.example` files contain only placeholders — no real secrets committed.

---

## Remaining TODOs / Known Limitations

1. **Wire real MuleSoft for claims/baggage** — both still call `getMockBookingAndFlightDetails` even when `MULESOFT_BASE_URL` is set (claims.js:241–252 takes the same mock path in both branches; baggage.js:139–147 only logs intent). Only `booking.js` actually attempts a real MuleSoft HTTP call.
2. **In-memory stores are process-lifetime only** — `userStore`, `bookingsStore`, `baggageStore`, `claimsStore`, `complaintsStore` reset on restart; fine for demo, not for persistence.
3. **Currency `/rates` only supports USD/EUR/GBP as base** (currency.js:6–10); selecting CAD/AUD/JPY as a transfer currency works, but those are not selectable as a base. Acceptable for demo.
4. **Salesforce client is a stub** — `authenticate()` just assigns `SF_TOKEN || 'mock-token'`; there is no OAuth flow, so a non-blank `SF_INSTANCE_URL` with a bad token will fail and trip the global fallback (Finding 7).
5. **`/auth/me` and `/users/me` are duplicate implementations** — consider consolidating to one and having the other delegate, to avoid drift.
6. **AppShell responsive CSS** uses an inline-style `@media` object (AppShell.jsx:142) that React will not apply (inline styles don't support media queries); the working media rules are in the `<style>` block below it, so the inline `@media` key is dead but harmless.
7. **Stripe `return_url`** points to `/app/booking` (PaymentModal:28); with the fallback/demo flow this redirect path is never exercised, but verify it once real Stripe is enabled.

---

## What Was Done Well

- The four-tier fallback pattern (SF / MuleSoft / Stripe / Agentforce → in-memory/mock) is uniform, logged, and keeps the app fully demoable with zero external config. This is the right architecture for a hackathon.
- Secret hygiene is solid: bcrypt everywhere, no password or hash leakage, publishable-only Stripe key on the client, placeholder-only `.env.example`.
- Auth, claims, complaints, currency, and chat contracts match exactly between frontend and backend — no method/path/field drift.
- Baggage `baggageId` correctly uses `crypto.randomBytes`; the claim handler correctly never echoes the PIN and enforces ownership by email.
- The Salesforce client and `auth.js` both guard against missing `SF_INSTANCE_URL` before attempting network calls, preventing noisy crashes in the default demo path.
