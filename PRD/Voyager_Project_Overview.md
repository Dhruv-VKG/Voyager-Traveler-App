# Voyager — Project Overview for Claude Code

> **Read this first for context. Build from the companion file `ClaudeCode_Prompts_Voyager_App.md`** (the sequenced prompts). This document explains *what the whole project is, how the pieces fit, and how the app connects to the integration backbone* so you understand the system you're building, not just the screens. This is a hackathon project; the jury spans hospitality, banking, aviation, and technical evaluation, and the demo must visibly use **Salesforce + Agentforce + MuleSoft**.

---

## 1. What this is

**Voyager** is a unified travel-operations app (web, React) with a customer-facing frontend and a backend that integrates Salesforce, Agentforce, and MuleSoft. It started as an airline **claims-processing** system and grew into a full travel app where claims is one of several features. The claims/MuleSoft/Agentforce engine is the technical centrepiece; the surrounding app makes it demoable and gives every juror something in their domain.

Two layers:
1. **The app** (frontend + a thin Node/Express backend) — what `ClaudeCode_Prompts_Voyager_App.md` builds. Login, a tabbed main page, five feature tabs, a live flight board, search, and an Agentforce chatbox.
2. **The integration backbone** — MuleSoft API-led connectivity (System → Process → Experience APIs), a DataWeave compensation rules engine, Salesforce as system of record, Agentforce for AI, Anypoint MQ for events. This was specified earlier and is summarised in §5–§7 so you know what the app's backend proxies to.

The Express backend is deliberately thin: it handles auth, payments, and **proxies** claims/baggage/chat to MuleSoft/Agentforce. Business rules (compensation) live in MuleSoft, not the backend. Each proxy has a documented fallback so a missing endpoint never blocks the demo.

---

## 2. The three pillars (each does real work)

- **Salesforce** — system of record. Stores users (Contact or `User__c`), claims/complaints (`Case`), bookings (`Booking__c`), luggage deliveries (`Luggage_Delivery__c`), transactions. Also the agent-side console for reviewing claims.
- **Agentforce** — the AI layer. Powers the main-page chatbox, classifies complaint/claim intent, summarises cases, recommends next-best-action, and drafts luggage messages.
- **MuleSoft** — the integration backbone. Orchestrates across Salesforce + mocked airline systems (PSS, flight scheduling, baggage), runs the DataWeave compensation engine, and exposes Experience APIs the app calls.

---

## 3. The app — features and how they map

Routed React app: `/login`, `/signup`, then a protected `/app` shell with a tab bar. The visual design is ported **exactly** from the supplied `AIAgency.html` template (dark navy + cobalt + amber, Space Grotesk + Inter, glassmorphism). The template was a one-page marketing site; we preserve its design system and components but restructure into a logged-in, routed app.

**Main dashboard (`/app`)** — live flight tracker (mock data, table with status badges), tabbed search strip, Agentforce chatbox, summary stat cards. The flight board and currency use mock data isolated in single modules (`flights.js`, `rates.js`) so live APIs can be swapped in later behind the same getter interface.

**Five tabs:**
1. **Booking** (`/app/booking`) — pre-fills name/phone/membership from the logged-in user; books flights; Stripe card payment in a modal. Backend creates a `Booking__c`.
2. **Claims** (`/app/claims`) — pre-filled form; flight details (PNR, flight no, date, sectors); claim type Delay (hour-based) or Cancellation; submits to MuleSoft via the backend; shows Case ID + detected intent + compensation. **This is the engine's front door.**
3. **Live Currency + Transfer** (`/app/currency`) — two separate sections: (A) live rates widget + converter (mock now, MCB scraping later), (B) QR send/receive payments (simulated for demo) — kept distinct from Stripe.
4. **Baggage Transport** (`/app/baggage`) — eligibility is **combined**: a flight delay triggers the offer AND a submitted claim + membership tier gate eligibility/priority. Lifecycle OFFERED → ACCEPTED → ASSIGNED → IN_TRANSIT → CONFIRMED. Recipient confirms with a one-time PIN at handoff.
5. **Complaints** (`/app/complaints`) — simple form, category Flight / Staff / Airport hazard, stored as a Salesforce Case.

---

## 4. Locked technical decisions

- **Frontend:** Vite + React (JS). React Router. Auth context + JWT in storage. Design system ported verbatim from `AIAgency.html`.
- **Backend:** Node + Express. bcrypt + JWT auth. Thin proxy to MuleSoft/Agentforce. Stripe + Agentforce + MuleSoft keys read only from env, never sent to frontend.
- **Auth model:** users stored as Salesforce records; **authentication runs in the backend** (Salesforce is the user DB, not the IdP). Never store raw passwords.
- **Flight tracker + currency:** mock data now, isolated for later live swap.
- **Chatbox:** Agentforce, tied to the claims backend.
- **Payments:** Stripe (card, real, test mode) and QR transfer (simulated) are separate sections.
- **Membership tiers:** Platinum / Gold / Silver — separate from travel class (Economy/Business/First). Tier sets baggage priority (Platinum > Gold > Silver).

---

## 5. Service Request → Salesforce Case mapping (claims engine)

Claims map to a Salesforce `Case` + custom fields:

| SR field | Salesforce field | Type |
|---|---|---|
| Case ID `C<number>` | `External_Case_Id__c` (ext id, unique) | text |
| Title (pax name) | `Subject` | text |
| Status | `Status` (Active/Resolved/Cancelled) | picklist |
| SR Type | `Type` (Complaint) | picklist |
| Date of Receipt | `Date_Of_Receipt__c` | date |
| Pax Name | `Pax_Name__c` | text |
| Frequent Flyer Number | `Frequent_Flyer_Number__c` | text (nullable) |
| Area | `Area__c` (Pre-flight/Delays/Flight Cancellation) | picklist |
| PNR | `PNR__c` | text |
| Flight No. | `Flight_No__c` | text |
| Flight Date | `Flight_Date__c` | date |
| Sector From / To | `Sector_From__c` / `Sector_To__c` | text(3) |
| Details | `Description` | long text |
| Compensation | `Compensation_Type__c` (CASH/DISCOUNT/UPGRADE/NONE), `Compensation_Value__c`, `Compensation_Notes__c`, `Voucher_Code__c` | mixed |
| AI | `AI_Summary__c`, `AI_Recommended_Action__c`, `Detected_Intent__c` | text |
| Luggage trigger | `Luggage_Offer_Available__c` | checkbox |
| Contact | `Email__c` | email |

Other objects: `Booking__c`, `Luggage_Delivery__c` (see §7), `Transaction__c` (QR mock), and the user object.

---

## 6. Compensation rules (live in MuleSoft DataWeave — the app does NOT reimplement these)

**EU applicability:** departs an EU airport (any airline) → yes; arrives in EU on an EU airline → yes; arrives in EU on a non-EU airline → no; entirely outside EU → no.

**EU compensation (if applicable):** ≤1500km & ≥3h → €250; 1500–3500km & ≥3h → €400; >3500km & 3–4h → €400; >3500km & ≥4h → €600.

**NonEU (fictitious, most-favourable outcome):** FF Premium → 50% + business upgrade; else (delay ≥3h or FF Basic) → 50% discount; else → 25% discount. Discount = voucher code `MK-XXXXXX`.

The app collects the inputs (sectors, delay hours, membership/FF tier) and displays the engine's decision. It never computes compensation itself.

---

## 7. Baggage delivery feature (MuleSoft + `Luggage_Delivery__c`)

Delay-triggered offer, eligibility gated by claim + membership. `Luggage_Delivery__c` fields: `Case__c` (lookup), `Status__c` (lifecycle), `Stay_Type__c` (Hotel/Guesthouse/Private residence), `Stay_Name__c`, `Stay_Address__c`, `Recipient_Name__c`, `Recipient_Phone__c`, `Recipient_Is_Passenger__c`, `Handoff_PIN__c` (read-only to UI), `Assigned_Handler__c`, `Bag_Tag__c`, `Offered_At__c`/`Confirmed_At__c`.

**Custody rule (critical):** PIN is generated server-side at ASSIGNED, stored only in Salesforce, delivered to the **recipient**, and entered by whoever is physically at the destination — never the passenger remotely. The app shows "PIN sent to recipient", never the PIN itself. Wrong PIN on confirm → 400, status unchanged.

---

## 8. MuleSoft API surface the app's backend proxies to

The Express backend forwards to these MuleSoft **Experience APIs** (base = `MULESOFT_BASE_URL`):
- Claims: `POST /claims`, `GET /claims/{caseId}`.
- Luggage: `POST /luggage/accept`, `GET /luggage/{id}`, `POST /luggage/{id}/confirm`.
- (Agent-side `GET /cases` etc. exist for the Salesforce console, not the customer app.)

Behind those, MuleSoft runs the Process API orchestration (scatter-gather across Salesforce CRM + mocked PSS/flight/baggage System APIs + Agentforce + the compensation engine) and publishes `CLAIM_CREATED` / `LUGGAGE_DELIVERY_OFFERED` / `LUGGAGE_ASSIGNED` / `LUGGAGE_DELIVERED` to Anypoint MQ. **Fallback:** if `MULESOFT_BASE_URL` is unset/unreachable, the backend writes Salesforce directly and synthesizes the response so the app still works.

Agentforce is reached at `AGENTFORCE_URL` for the chatbox and (via MuleSoft) for classification/recommendation/luggage-message drafting.

---

## 9. Demo data (mock, build into the app + MuleSoft fixtures)

| PNR | lastName | Route | Carrier | FF tier | Delay | Expected |
|---|---|---|---|---|---|---|
| AB12CD | Doe | CDG→MRU | MK | none | 4.5h | EU applies, >3500km, ≥4h → €600 CASH |
| EU34FG | Smith | MRU→CDG | MK | Basic | 3.5h | Arrives EU on non-EU airline → NonEU 50% |
| XX56HJ | Patel | MRU→JNB | MK | Premium | 2h | Outside EU → 50% + upgrade |
| LH78KL | Müller | FRA→MRU | LH | none | 3h | EU applies (departs FRA) → bracket by distance |
| NF99XX | Ghost | — | — | — | — | PSS Not Found → graceful error |

Distances (km, demo-grade approximations — verify against scenarios, not authoritative): MRU↔CDG≈9700, MRU↔JNB≈3200, MRU↔FRA≈9100, MRU↔SIN≈6400, MRU↔DXB≈6300. Air Mauritius = `MK`, non-EU. Flight-board and currency rows are mock and isolated in `flights.js` / `rates.js`.

---

## 10. End-to-end demo flow (what success looks like)

Signup → login → dashboard (flight board + Agentforce chat) → book a flight with Stripe test card → submit a delay claim (engine returns Case ID + intent + compensation) → baggage transport unlocks because of the qualifying delayed claim + tier → request transport → recipient confirms with PIN → file a complaint. Agent side: the Case appears in Salesforce with AI summary + compensation for review.

---

## 11. Assumptions, risks, and what's mock vs live

**Assumptions made (flag if wrong):** users on Salesforce Contact-or-`User__c` (backend picks and documents); QR transfer simulated (no real funds — avoids regulatory weight for the demo); membership tiers separate from travel class; complaints stored as Cases distinguished by category.

**Live/proxied (need real keys/endpoints):** Salesforce auth, Stripe (test mode), Agentforce, MuleSoft claims+luggage. Each has a documented fallback so a missing key never blocks the demo.

**Mock by design (isolated for later swap):** flight board (`flights.js`), currency rates (`rates.js`). Live flight API + MCB scraping are later work.

**Main risks:** Salesforce Connected App auth and Agentforce org enablement are the usual time sinks — build the fallback paths first. The template is desktop-first; responsive handling is a dedicated step. If "mobile" must be a true native app (Expo), that's a separate build not covered by the current prompts.

**Constraint reminder:** business rules stay in MuleSoft; the app's backend proxies and falls back, it does not reimplement compensation logic. Never expose Stripe/Agentforce/MuleSoft secrets to the frontend. Never store raw passwords or surface the luggage PIN to the passenger.
