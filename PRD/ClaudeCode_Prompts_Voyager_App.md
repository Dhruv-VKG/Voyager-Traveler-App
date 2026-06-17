# Claude Code build prompts — Voyager Travel App

> **How to use this file.** Feed the prompts to Claude Code **in order**, one at a time, waiting for each to finish before the next. Prompt 0 sets up the repo and the design system; everything after depends on it. The app is **React (Vite)** throughout. Two top-level folders: `frontend/` and `backend/`. The visual design is ported **exactly** from the supplied `AIAgency.html` template — same tokens, fonts, components. Do not invent new styling.

---

## Locked decisions (context for every prompt)
- **Structure:** routed React app. Login page → main page with tab navigation. The template's one-page sections become tab bodies. Design system preserved exactly.
- **Auth:** users stored as Salesforce records; authentication runs in the backend (bcrypt password hash + JWT). Salesforce is the user database, not the identity provider. Never store raw passwords.
- **Flight tracker + currency:** use mock data for now, isolated in single data modules so live APIs can be swapped in later behind the same interface.
- **Chatbox:** powered by Agentforce, tied to the claims backend.
- **Stack:** Vite + React (frontend), Node + Express (backend).
- **Tabs:** Booking, Claims, Live Currency + Transfer, Baggage Transport, Complaints. Main page also has a live flight tracker (mock), a search tab, and the Agentforce chatbox.
- **Payments:** Stripe (card) and QR send/receive are **separate sections** on the currency page. Stripe keys live only in the backend.
- **Baggage eligibility:** combined model — a flight delay triggers the offer, AND claim-submitted + membership tier gate eligibility/priority.
- **Membership tiers:** Platinum, Gold, Silver (template also references First/Business/Economy travel classes — keep membership separate from travel class).

---

## DESIGN SYSTEM — port verbatim (give this to Claude Code with Prompt 0)

**Tokens (CSS variables, use exactly):**
```
--navy:#0A0F1E; --navy-mid:#111827; --navy-card:#141C2F;
--cobalt:#1A6BFF; --cobalt-lt:#4D90FF; --amber:#FFB347;
--icy:#F0F4FF; --slate:#8B9CC8;
--glass:rgba(255,255,255,0.05); --border:rgba(255,255,255,0.08);
--glow:0 0 40px rgba(26,107,255,0.35); --r:14px;
```
**Fonts:** Space Grotesk (headings/numbers, weights 300–700), Inter (body, 300–600). Load from Google Fonts.
**Surfaces:** dark navy background; cards are `--navy-card` with `1px solid --border`, radius `--r`. Glassmorphism = `background:--glass; backdrop-filter:blur(16-20px)`.
**Primary button** `.btn-primary`: cobalt bg, white text, glow shadow, lifts on hover. **Ghost button** `.btn-ghost`: transparent, border, cobalt on hover.
**Status badges:** On Time (cobalt/green), Boarding (amber), Delayed (amber/red), Cancelled (red `#E74C3C`). Up=green `#2ECC71`, Down=red.
**Live badge:** small green pulsing dot + uppercase "LIVE".
**Inputs:** translucent white bg, border, cobalt focus ring `0 0 0 3px rgba(26,107,255,0.15)`.
**Nav:** fixed, glass blur, logo with pulsing ring mark.
**Signature components already in template:** orbital animated globe (hero), floating glass cards, tabbed search strip, feature-card grid, live exchange widget + currency converter, live flight operations table, chat window (avatar, msg bubbles `.msg-ai`/`.msg-user`, typing dots). Reuse these as React components.

---

## Prompt 0 — Repo scaffold + design system

```
Create a monorepo with two folders: frontend/ and backend/.

frontend/: Vite + React (JavaScript, not TypeScript). Install react-router-dom, axios. Set up:
- A global stylesheet src/styles/tokens.css containing these exact CSS variables: [paste the TOKENS block above].
- Load Google Fonts Space Grotesk and Inter in index.html.
- A src/styles/components.css with reusable classes ported from this template: .btn/.btn-primary/.btn-ghost/.btn-sm, .feature-card, .status-badge (+ .on-time/.boarding/.delayed/.cancelled), .live-badge, field/input styles with cobalt focus ring, .chat-window/.msg/.msg-ai/.msg-user/.typing-dot, glass card surfaces. Match the template's spacing, radii, and glow shadows exactly.
- React Router with routes: /login, /signup, /app (protected shell) with nested tab routes /app/booking, /app/claims, /app/currency, /app/baggage, /app/complaints, and /app as the dashboard home.
- A protected-route wrapper that checks for a JWT in memory/localStorage and redirects to /login if absent.
- A shared <AppShell> layout: fixed glass top nav (logo with pulsing ring), a tab bar linking the five tabs, and an <Outlet/> for tab content. Dark navy background everywhere.

backend/: Node + Express (JavaScript). Install express, cors, dotenv, jsonwebtoken, bcryptjs, axios, stripe, qrcode. Set up:
- src/server.js with CORS enabled, JSON body parsing, a /health route, and routers mounted under /api (auth, users, claims, booking, currency, baggage, complaints, chat, payments — create empty router stubs for each now).
- .env.example with: PORT, JWT_SECRET, SF_INSTANCE_URL, SF_CLIENT_ID, SF_CLIENT_SECRET, SF_USERNAME, SF_TOKEN, STRIPE_SECRET_KEY, AGENTFORCE_URL, AGENTFORCE_TOKEN, MULESOFT_BASE_URL.
- A src/salesforce/client.js that authenticates to Salesforce (OAuth username-password or client-credentials) and exposes query(soql), create(object, fields), update(object, id, fields). Use axios against the Salesforce REST API. Read creds from env.
- Root README explaining how to run both (npm scripts: dev for each).

Do not build feature logic yet — just the scaffold, routing, design system, and empty routers. Confirm both apps start.
```

---

## Prompt 1 — Auth: login + signup (Salesforce-backed)

```
Build authentication. Users are stored in Salesforce; auth runs in the backend.

BACKEND (backend/src/routes/auth.js + a User helper):
- Decide a Salesforce object for users: use Contact with custom fields, OR a custom object User__c. Create a helper that reads/writes: Email, PasswordHash, FirstName, LastName, Phone, MembershipTier (Platinum/Gold/Silver), plus a Salesforce record Id. Document which object you chose in a comment.
- POST /api/auth/signup: validate input, reject duplicate email (SOQL lookup), hash password with bcryptjs, create the Salesforce user record, return a signed JWT (jsonwebtoken) containing { sfId, email, tier }.
- POST /api/auth/login: look up user by email via SOQL, compare bcrypt hash, return JWT on success, 401 on failure.
- GET /api/users/me: verify JWT (auth middleware), return the current user's profile fields from Salesforce (no password hash).
- Add an auth middleware that reads Bearer token, verifies, attaches req.user.
- NEVER return or log PasswordHash. NEVER store raw passwords.

FRONTEND (frontend/src/pages/Login.jsx, Signup.jsx):
- Build a centered login card in the template's style: navy card, glass, cobalt primary button, the pulsing-ring logo above the form. Fields: email, password. "Sign in" primary button, link to /signup.
- Signup card: first name, last name, email, phone, membership tier (select: Platinum/Gold/Silver), password. "Create account" primary button.
- Use axios to call the backend; on success store the JWT and the user profile in an auth context (React context + localStorage). Redirect to /app.
- Show inline error messages in the template's red. No HTML form submit reloads — use onClick/onChange handlers.
- Create src/context/AuthContext.jsx exposing user, token, login(), signup(), logout(), and an axios instance that attaches the Bearer token.

Test: signup creates a Salesforce record, login returns a token, /app is reachable only when authenticated.
```

---

## Prompt 2 — Main dashboard: flight tracker + search + chatbox

```
Build the dashboard home at /app (inside AppShell).

FLIGHT TRACKER (frontend/src/components/FlightBoard.jsx):
- Recreate the template's "Live flight operations board" exactly: a table with columns Flight, Route (code + city names), Departure, Arrival, Class, Status (status-badge), Action. Include the LIVE pulsing badge in the header.
- Pull rows from frontend/src/data/flights.js (mock array matching the template's sample flights, including On Time / Boarding / Delayed / Cancelled statuses). Keep this file as the single seam for swapping to a live API later — export a getFlights() function returning the array, so it can later return a fetch().
- Delayed/Cancelled rows show a "Rebook →" / "Manage →" action.

SEARCH STRIP (frontend/src/components/SearchStrip.jsx):
- Recreate the template's tabbed search strip: tabs (Flights / Hotels / Cars — keep visual, Flights active), field groups (From, To, Date, Passengers/Class), and a cobalt Search button. Styled exactly as the template. Wire it to filter the FlightBoard mock for now.

CHATBOX (frontend/src/components/AgentChat.jsx):
- Recreate the template's chat-window component (avatar, "Voyager AI Agent" header with online status, message bubbles .msg-ai/.msg-user, typing dots, input row with ↑ send button).
- Wire it to POST /api/chat/message on the backend (built in Prompt 7). Show user message immediately, show typing dots while awaiting, render the AI reply. Keep conversation state in component state.

Lay these out on the dashboard: search strip near top, flight board as the main panel, chat window as a side or floating panel — matching the template's dark, glass aesthetic. Add a row of summary stat cards (template's stat style) at the top: e.g. Active Bookings, Open Claims, Flights Tracked.
```

---

## Prompt 3 — Booking tab (Stripe payment)

```
Build the Booking tab at /app/booking.

FRONTEND (frontend/src/pages/Booking.jsx):
- A booking form styled in the template's card aesthetic. Pre-fill Name, Phone, and Membership tier from the AuthContext user (read-only or editable, clearly pre-populated). Membership tier shown as a badge (Platinum/Gold/Silver).
- Booking fields: trip type (one-way/return), From, To, Depart date, Return date, travel class (Economy/Business/First), passengers.
- A "Continue to payment" primary button opens a payment pop-up (modal in template style).
- PAYMENT MODAL: integrate Stripe. Use Stripe Elements (@stripe/react-stripe-js, @stripe/stripe-js) for the card field. On submit, call the backend to create a PaymentIntent, confirm the card payment client-side, show success state in the modal.
- On successful payment, create a booking record (call POST /api/booking) and show a confirmation card.
- No raw card data touches your backend. No HTML form submit reloads.

BACKEND (backend/src/routes/booking.js, payments.js):
- POST /api/payments/create-intent: auth-protected, takes amount + currency, creates a Stripe PaymentIntent with the secret key (server-side only), returns client_secret.
- POST /api/booking: auth-protected, stores a booking in Salesforce (custom object Booking__c or as a related record) with passenger, route, class, amount, paymentStatus. Return the saved booking.
- Stripe secret key from env, never exposed to frontend. Frontend uses the publishable key only.

Test with Stripe test card 4242 4242 4242 4242. Confirm a booking record appears in Salesforce.
```

---

## Prompt 4 — Claims tab (pre-filled form, MuleSoft/Agentforce backend)

```
Build the Claims tab at /app/claims. This connects to the existing claims backend (MuleSoft + Agentforce + Salesforce Case). If MuleSoft endpoints aren't reachable yet, call the backend which proxies to them; stub the proxy to return a created Case if MuleSoft is down.

FRONTEND (frontend/src/pages/Claims.jsx):
- A simple claim form in the template's style. Pre-fill Name, Phone, Membership tier from AuthContext (clearly pre-populated, editable).
- A "Flight details" group: PNR, Flight number, Flight date, Sector From, Sector To.
- Claim type: radio/select Delay or Cancellation. If Delay, show an hour-based input (delay in hours, numeric). If Cancellation, hide the hours field.
- "Submit claim" primary button → POST /api/claims.
- On success show a result card with the returned Case ID, detected intent, and any compensation decision returned. If the response indicates a qualifying delay, surface a note that baggage transport may be available (links to the Baggage tab).

BACKEND (backend/src/routes/claims.js):
- POST /api/claims: auth-protected. Build the claim payload (map to the Service Request / Case fields: paxName, frequentFlyerNumber/tier, pnr, flightNo, flightDate, sectorFrom, sectorTo, claimType, delayHours, details). Forward to the MuleSoft Experience API (MULESOFT_BASE_URL /claims) via axios. Return MuleSoft's unified response (caseId, intent, compensation). If MULESOFT_BASE_URL is unset or the call fails, create the Case directly in Salesforce as a fallback and return a synthesized response so the demo works.
- GET /api/claims/:caseId: fetch claim status (proxy to MuleSoft or query Salesforce).

Keep the compensation rules in MuleSoft (already built) — do not reimplement them here.
```

---

## Prompt 5 — Live Currency + Transfer tab (two payment sections)

```
Build the Currency + Transfer tab at /app/currency. TWO separate sections, clearly divided.

SECTION A — Live rates + converter (frontend/src/pages/Currency.jsx, components/ExchangeWidget.jsx):
- Recreate the template's exchange widget exactly: a list of currency rows (pair, rate, up/down change badge) with the LIVE pulsing badge, plus the converter (amount input, from/to selects, swap arrow, large cobalt result).
- Pull rates from frontend/src/data/rates.js (mock, MUR-based pairs e.g. USD, EUR, GBP, ZAR, INR). Export getRates() as the single seam for later MCB live scraping. Converter math runs client-side off these rates.

SECTION B — Payment / transfer (QR send + receive):
- A transaction-style panel with two modes: "Pay" (scan a QR to pay) and "Receive" (display a QR to receive money). Styled in the template's card aesthetic.
- RECEIVE: form for amount + note → call backend POST /api/payments/qr/generate → render the returned QR (qrcode lib) in a card.
- PAY: a QR scanner (use html5-qrcode or a camera-input + decode). On scan, parse the payload and show a confirm-payment card. For the demo, completing a scanned payment can call POST /api/payments/qr/settle which records a mock transaction (no real money movement — state this in the UI).
- Keep Stripe (card) and this QR rail visually and functionally separate. Note in the UI that QR transfer is simulated for the demo.

BACKEND (extend backend/src/routes/payments.js):
- POST /api/payments/qr/generate: auth-protected, takes amount+note, builds a payment payload (e.g. JSON with a transaction id, payee sfId, amount), returns it as a string to be QR-encoded (frontend renders the QR) or returns a data-URL QR using the qrcode lib.
- POST /api/payments/qr/settle: records a mock transaction record in Salesforce (Transaction__c or similar), returns success. No real funds.
```

---

## Prompt 6 — Baggage Transport tab (delay-triggered + eligibility-gated)

```
Build the Baggage Transport tab at /app/baggage. Eligibility is COMBINED: a flight delay triggers the offer, AND a submitted claim + membership tier gate eligibility/priority. This connects to the existing luggage-delivery backend (MuleSoft + Luggage_Delivery__c). Stub via the backend if MuleSoft is down.

FRONTEND (frontend/src/pages/Baggage.jsx):
- On load, call GET /api/baggage/eligibility — returns whether the user has a qualifying delayed claim and their priority tier (from membership). 
  - If eligible: show the delivery request panel.
  - If not: show an explanatory empty state in the template's style (e.g. "Baggage transport unlocks when you have a qualifying delayed-flight claim. Your tier: Gold.").
- DELIVERY REQUEST PANEL (the pop-up/offer): fields for stay type (Hotel / Guesthouse / Private residence), stay name, stay address, recipient name, recipient phone, and a "I'll receive it myself" checkbox. "Request transport" primary button → POST /api/baggage/accept.
- After accepting, show a TRACKING view: a vertical stepper of the lifecycle OFFERED → ACCEPTED → ASSIGNED → IN_TRANSIT → CONFIRMED, current step highlighted, polling GET /api/baggage/:id every few seconds. Show "PIN sent to recipient" (never show the PIN itself).
- A separate RECIPIENT CONFIRM view/route: a 6-digit PIN input → POST /api/baggage/:id/confirm → success or invalid-PIN error.

BACKEND (backend/src/routes/baggage.js):
- GET /api/baggage/eligibility: auth-protected. Check the user's claims (qualifying delay) + membership tier; return { eligible, tier, priority }. Proxy to MuleSoft or compute from Salesforce.
- POST /api/baggage/accept: forward to MuleSoft luggage Experience API (/luggage/accept) with stay+recipient+caseId; return { deliveryId, status }. Fallback: create Luggage_Delivery__c directly.
- GET /api/baggage/:id: return delivery status.
- POST /api/baggage/:id/confirm: forward PIN to MuleSoft (/luggage/:id/confirm); correct PIN → CONFIRMED, wrong → 400.

Membership priority: Platinum > Gold > Silver (reflect in the eligibility response and UI badge).
```

---

## Prompt 7 — Complaints tab + Agentforce chat backend

```
Build the Complaints tab and the chat backend.

COMPLAINTS (frontend/src/pages/Complaints.jsx + backend/src/routes/complaints.js):
- A simple complaint form in the template's style. Pre-fill name/phone from AuthContext. Category select: Flight / Staff / Airport hazard. A details textarea. "Submit complaint" primary button → POST /api/complaints.
- Backend POST /api/complaints: auth-protected, store as a Salesforce Case (RecordType or a Category field distinguishing complaints from claims) with category + description + reporter. Return confirmation. Optionally classify severity via Agentforce.
- Show a confirmation card with a reference number.

CHAT BACKEND (backend/src/routes/chat.js):
- POST /api/chat/message: auth-protected. Forward the user message (+ short conversation history + the user's context like tier and recent claim) to Agentforce (AGENTFORCE_URL with AGENTFORCE_TOKEN) via axios. Agentforce can answer travel/claims questions and trigger claim-related actions. Parse Agentforce's response and return { reply }.
- Defensive parsing: Agentforce should return text or JSON; strip code fences, handle errors, and if Agentforce is unreachable return a graceful fallback reply so the chat never hard-fails.
- Wire the frontend AgentChat (Prompt 2) to this endpoint if not already.

Test: complaint creates a Salesforce Case; chat returns an Agentforce reply (or graceful fallback).
```

---

## Prompt 8 — Polish, integration pass, and demo data

```
Final integration and polish pass.

- Ensure every tab reads the logged-in user from AuthContext and pre-fills where specified (booking, claims, complaints).
- Ensure the AppShell nav highlights the active tab, shows the user's name + membership badge, and has a logout button (clears token, redirects to /login).
- Add loading and error states (template-styled) to every async action: spinners on buttons, error toasts/cards in the template's red.
- Confirm the design system is consistent across all pages — no off-palette colors, Space Grotesk on headings/numbers, Inter on body, glass cards, cobalt primary buttons, correct status-badge colors.
- Verify the data seams: frontend/src/data/flights.js and rates.js are the only places with mock data, each exporting a getter that can later become a live fetch.
- Backend: confirm all routers are auth-protected except /api/auth/* and /health. Confirm Stripe and Agentforce/MuleSoft keys are read only from env and never sent to the frontend.
- Add a SEED/demo note in the README: test user credentials, the 5 demo flight rows, how to run frontend + backend, and which integrations are mock vs live (flights + currency = mock; auth, Stripe, claims, baggage, chat = live/proxied).
- Responsive check: the app should be usable on mobile widths (the template is desktop-first; ensure the nav collapses and grids stack).

Run the full flow end to end: signup → login → dashboard (flight board + chat) → booking with Stripe test card → submit a delay claim → baggage eligibility unlocks → request transport → confirm with PIN → file a complaint. Fix anything broken.
```

---

## Build order & risk notes (for you, not Claude Code)
- Run prompts **0 → 8 in sequence**. 0, 1, 2 are the spine (scaffold, auth, dashboard). If time is short, the highest-value demo path is 0,1,2,4,6 (auth + dashboard + claims + baggage — your core hackathon story), then 3,5,7 (booking/payments, currency, complaints) as the surrounding product.
- **Genuine integration risks** (each needs real keys/endpoints): Salesforce auth (Prompt 0/1), Stripe (Prompt 3), Agentforce (Prompt 7), MuleSoft claims+luggage (Prompts 4/6). Every one has a documented fallback so a missing key never blocks the demo.
- **Mock-by-design:** flight board and currency rates. Swapping to live (flight API, MCB scraping) is later work and isolated to two files.
- **Things I assumed so the prompts are complete** (change if wrong): users stored on Salesforce Contact-or-User__c (Claude Code picks and documents); QR transfer is simulated (no real funds, regulatory weight avoided for the demo); membership tiers Platinum/Gold/Silver are separate from travel class Economy/Business/First; complaints stored as Salesforce Cases distinguished by category.
- The template is desktop-first; mobile responsiveness is handled in Prompt 8. If you need a true native mobile app (not responsive web), that's a separate Expo build — tell me and I'll add prompts.
