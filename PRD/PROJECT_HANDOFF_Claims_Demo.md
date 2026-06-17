# Project handoff — Airline claims demo (Salesforce + Agentforce + MuleSoft)

> Self-contained context + build plan for a new chat. Goal: working end-to-end demo by deadline. The demo MUST visibly use all three pillars — **Salesforce** (real CRM + UI), **Agentforce** (AI), **MuleSoft** (integration). Source is a hackathon brief for automated airline claim processing.

---

## 1. What we're building

Automated airline claim processing. A passenger submits a delay/cancellation complaint → MuleSoft orchestrates across systems → a Salesforce Case is created → AI (Agentforce) detects intent, summarises, and recommends → a rules engine computes compensation (EU/NonEU) → an agent reviews and resolves. Plus a delay-triggered luggage-delivery feature (see §7).

Three pillars, each doing real work:
- Salesforce = system of record (Case + custom object) and UI (Experience Cloud / LWC + Service Console).
- Agentforce = intent detection, summarisation, next-best-action, message drafting.
- MuleSoft = API-led integration backbone (System → Process → Experience APIs), DataWeave rules engine, Anypoint MQ pub/sub.

Brief allows backends to be mocked; PSS/flight/baggage systems are MuleSoft APIkit mocks. Salesforce is the real CRM.

---

## 2. Service Request → Salesforce Case mapping

SR = Salesforce `Case` + custom fields:

| SR field | Salesforce field | Type |
|---|---|---|
| Case ID `C<number>` | `External_Case_Id__c` (Text, ext id, unique) | text |
| Title (pax name) | `Subject` | text |
| Status | `Status` (add picklist: Active/Resolved/Cancelled) | picklist |
| SR Type | `Type` (add value: Complaint) | picklist |
| Date of Receipt | `Date_Of_Receipt__c` | date |
| Pax Name | `Pax_Name__c` (120) | text |
| Frequent Flyer Number | `Frequent_Flyer_Number__c` (30, nullable) | text |
| Area | `Area__c` (Pre-flight/Delays/Flight Cancellation) | picklist |
| PNR | `PNR__c` (10) | text |
| Flight No. | `Flight_No__c` (12) | text |
| Flight Date | `Flight_Date__c` | date |
| Sector From | `Sector_From__c` (3) | text |
| Sector To | `Sector_To__c` (3) | text |
| Details | `Description` | long text |
| — | `Compensation_Type__c` (CASH/DISCOUNT/UPGRADE/NONE) | picklist |
| — | `Compensation_Value__c` (6,0) | number |
| — | `Compensation_Notes__c` | long text |
| — | `Voucher_Code__c` (20) | text |
| — | `AI_Summary__c` | long text |
| — | `AI_Recommended_Action__c` | long text |
| — | `Detected_Intent__c` (30) | text |
| — | `Luggage_Offer_Available__c` | checkbox |
| — | `Email__c` | email |

---

## 3. Business rules — compensation engine (GET EXACT, pure DataWeave in Process API)

### EU applicability
| Scenario | EU covered? |
|---|---|
| Departs an EU airport (any airline) | Yes |
| Arrives in EU on an EU-based airline | Yes |
| Arrives in EU on a non-EU airline | No |
| Entirely outside EU | No |

### EU compensation (per passenger, only if EU applies)
| Distance | Delay at destination | Amount |
|---|---|---|
| ≤ 1,500 km | ≥ 3h | €250 |
| 1,500–3,500 km | ≥ 3h | €400 |
| > 3,500 km | 3–4h | €400 |
| > 3,500 km | ≥ 4h | €600 |

Order: (1) EU applicability, (2) compute delay, (3) select bracket.

### NonEU rules (fictitious; most-favourable single outcome)
- FF Premium → 50% discount + business upgrade.
- Else (delay ≥ 3h OR FF Basic) → 50% discount.
- Else → 25% discount.
Represent discount as voucher code `MK-XXXXXX` + remark on Case.

### DataWeave skeleton
```dataweave
%dw 2.0
output application/json
var euAirports = ["CDG","FRA","AMS","MAD","FCO","BCN","MUC","BRU","LIS","VIE"]
var euAirlines = ["AF","LH","KL","IB","AZ","TP"]
fun lookupDistance(a, b) =
  // hardcode pairs from §6; default 0
  (({"MRU-CDG":9700,"MRU-JNB":3200,"MRU-FRA":9100,"MRU-SIN":6400,"MRU-DXB":6300})
    [(a ++ "-" ++ b)] default
   ({"CDG-MRU":9700,"JNB-MRU":3200,"FRA-MRU":9100})[(a ++ "-" ++ b)] default 0)
var distanceKm = lookupDistance(payload.sectorFrom, payload.sectorTo)
var euApplicable =
  (euAirports contains payload.sectorFrom) or
  ((euAirports contains payload.sectorTo) and (euAirlines contains payload.airlineCode))
var euAmount =
  if (distanceKm <= 1500 and payload.delayHours >= 3) 250
  else if (distanceKm <= 3500 and payload.delayHours >= 3) 400
  else if (distanceKm > 3500 and payload.delayHours >= 4) 600
  else if (distanceKm > 3500 and payload.delayHours >= 3) 400
  else 0
var nonEu =
  if (payload.frequentFlyerTier == "Premium")
    {compensationType:"UPGRADE", amountOrPercentage:50, notes:"50% discount + business upgrade"}
  else if (payload.delayHours >= 3 or payload.frequentFlyerTier == "Basic")
    {compensationType:"DISCOUNT", amountOrPercentage:50, notes:"50% discount on next travel"}
  else
    {compensationType:"DISCOUNT", amountOrPercentage:25, notes:"25% discount on next travel"}
---
if (euApplicable and euAmount > 0)
  {eligible:true, euApplicable:true, compensationType:"CASH", amountOrPercentage:euAmount, currency:"EUR",
   notes:"EU rules apply. Distance $(distanceKm)km, delay $(payload.delayHours)h."}
else if (euApplicable)
  {eligible:false, euApplicable:true, compensationType:"NONE", amountOrPercentage:0, notes:"EU applies but below threshold."}
else (nonEu ++ {eligible:true, euApplicable:false})
```

---

## 4. Required integrations → MuleSoft API-led layers

System APIs:
- `sapi-salesforce-crm` (real, Salesforce Connector): `POST/GET/PATCH /service-requests`.
- `sapi-mocks` (APIkit mocks): `GET /pss?pnr=&lastName=`, `GET /bookings/{pnr}`, `GET /flights/{flightNumber}?date=`, `GET /baggage/{pnr}`.

Process APIs:
- `papi-claims-orchestration`: `POST /process/claim` (scatter-gather fan-out + delay calc + PATCH Case + MQ publish).
- Compensation: `POST /compensation/eligibility` (DataWeave per §3).
- `papi-luggage-delivery`: `/luggage/accept`, `/luggage/{id}/status`, `/luggage/{id}/confirm`, `/luggage/decline`.

Experience APIs (`xapi-claims`, CORS on):
- Passenger: `POST /claims`, `GET /claims/{caseId}`, `POST /luggage/accept`, `GET /luggage/{id}`, `POST /luggage/{id}/confirm`.
- Agent: `GET /cases`, `GET /cases/{caseId}`, `PATCH /cases/{caseId}`.

AI (Agentforce): intent classification, recommendation/NBA, luggage message drafting.

Pub/sub: Anypoint MQ queue `claims-events`; subscriber sends confirmation email/log.

---

## 5. Agentforce actions
- `Classify Complaint` → text → JSON `{intent (DELAY|CANCELLATION|BAGGAGE|OVERBOOKING|OTHER), confidence, suggestedArea (Delays|Flight Cancellation), severity, summary}`.
- `Recommend Action` → aggregated case context → JSON `{emailDraft, summary[], recommendedAction}`.
- `Draft Luggage Messages` → stay/recipient/pin → JSON `{passengerNotice, recipientInstructions}`.
All return ONLY JSON. **Fallback** (build first, swap later): MuleSoft HTTP→model returning same JSON, or deterministic keyword classifier + templated text.

---

## 6. Mock data / demo scenarios (build into APIkit fixtures)
| PNR | lastName | Route | Carrier | FF tier | Delay | Expected |
|---|---|---|---|---|---|---|
| AB12CD | Doe | CDG→MRU | MK | none | 4.5h | EU applies (departs CDG), >3500km, ≥4h → €600 CASH |
| EU34FG | Smith | MRU→CDG | MK | Basic | 3.5h | Arrives EU, non-EU airline → NonEU Basic → 50% discount |
| XX56HJ | Patel | MRU→JNB | MK | Premium | 2h | Outside EU → 50% + business upgrade |
| LH78KL | Müller | FRA→MRU | LH | none | 3h | EU applies (departs FRA) → bracket by distance |
| NF99XX | Ghost | — | — | — | — | PSS Not Found → graceful error |

Distances (km): MRU↔CDG≈9700, MRU↔JNB≈3200, MRU↔FRA≈9100, MRU↔SIN≈6400, MRU↔DXB≈6300. Air Mauritius = `MK`, non-EU. (Distances/airline list are demo-grade approximations — verify against scenarios, not authoritative.)

---

## 7. Feature — proactive luggage delivery (delay-triggered)

Concept: on delay, app shows a pop-up offering to deliver luggage to the passenger's stay (hotel/guesthouse/private residence). Passenger enters stay + recipient → system assigns handler + one-time PIN → status tracked → **recipient at destination confirms by PIN/QR at handoff**. Courier abstract.

Lifecycle: `OFFERED → ACCEPTED → ASSIGNED → IN_TRANSIT → CONFIRMED` (+ terminal `DECLINED`).

### `Luggage_Delivery__c` object
`Case__c` (Lookup), `Status__c` (picklist = lifecycle), `Stay_Type__c` (Hotel/Guesthouse/Private residence), `Stay_Name__c`, `Stay_Address__c` (long), `Recipient_Name__c`, `Recipient_Phone__c` (phone), `Recipient_Is_Passenger__c` (checkbox), `Handoff_PIN__c` (6, read-only to UI), `Assigned_Handler__c`, `Bag_Tag__c`, `Offered_At__c`/`Confirmed_At__c` (datetime).

### MuleSoft additions
- In `/process/claim`, after delay calc: Choice `delayHours >= luggage.threshold.hours (3)` → MQ publish `LUGGAGE_DELIVERY_OFFERED {caseId,pnr,paxName,sectorTo}` + PATCH Case `Luggage_Offer_Available__c=true`.
- `sapi-mocks GET /baggage/{pnr}` → bagTag + READY_FOR_DELIVERY.
- `papi-luggage-delivery` flows:
  - `POST /luggage/accept`: create `Luggage_Delivery__c` (ACCEPTED) → generate 6-digit PIN → fetch bagTag → update (Handoff_PIN__c, Bag_Tag__c, Assigned_Handler__c, Status=ASSIGNED) → MQ `LUGGAGE_ASSIGNED` → return `{deliveryId, status, pinSent:true}` (NEVER return PIN).
  - `PATCH /luggage/{id}/status` → set IN_TRANSIT.
  - `POST /luggage/{id}/confirm` body `{pin}`: query stored PIN → match? set CONFIRMED + Confirmed_At__c + MQ `LUGGAGE_DELIVERED` + 200 : 400 unchanged.
  - `POST /luggage/decline` → record DECLINED or log.
- Notifier subscriber on `LUGGAGE_ASSIGNED`: query record → call Agentforce `Draft Luggage Messages` → "send"/log PIN to recipient.

### Custody rule (don't get wrong)
PIN generated server-side at ASSIGNED, stored only in Salesforce, delivered to the **recipient**, entered by the party physically at the destination — never the passenger remotely. Bag matched to PNR via `Bag_Tag__c` at airport end.

---

## 8. STEP-BY-STEP BUILD (ordered; spine-first)

> Have open simultaneously: Salesforce (browser), Anypoint Studio, frontend editor. Test against the 5 PNRs throughout. Build the Agentforce fallback BEFORE real Agentforce.

### Phase 1 — Salesforce org (~1h)
1.1 Get a Dev Edition org (developer.salesforce.com/signup); reset security token.
1.2 Create Case custom fields per §2; add Status values Active/Resolved/Cancelled and Type value Complaint.
1.3 Drag new fields onto Case page layout (demo visibility).
1.4 Create `Luggage_Delivery__c` object + fields per §7.

### Phase 2 — Connected App auth (~30m, highest-risk, do early)
2.1 App Manager → New Connected App `MuleSoft Integration`; enable OAuth; callback `https://login.salesforce.com/services/oauth2/callback`; scopes `api`, `refresh_token offline_access`; enable Client Credentials Flow. Save, wait 2–10 min.
2.2 Manage → Edit Policies → set Client Credentials "Run As" = integration user.
2.3 Copy Consumer Key + Secret.
2.4 TEST the token via curl client_credentials before touching MuleSoft. Fix here if it fails.
```
curl -X POST https://login.salesforce.com/services/oauth2/token \
  -d grant_type=client_credentials -d client_id=KEY -d client_secret=SECRET
```

### Phase 3 — System APIs (~1.5h)
3.1 `sapi-mocks`: RAML + APIkit for `/pss`, `/bookings`, `/flights`, `/baggage`. Use Choice-on-pnr to return per-PNR fixtures matching §6 (timestamps produce the right delays). Test each endpoint.
3.2 `sapi-salesforce-crm`: add Salesforce Connector (OAuth client-credentials w/ Phase 2 creds). Flows `POST/GET/PATCH /service-requests` → Salesforce Create/Query/Update Case. Test POST → Case appears. Fallback: HTTP→ `/services/data/v60.0/sobjects/Case` with bearer token.

### Phase 4 — Process API: orchestration + rules (~2.5h, the heart)
4.1 Compensation engine first: `POST /compensation/eligibility` with §3 DataWeave + lookupDistance. Test all 5 scenarios green before continuing.
4.2 `POST /process/claim`: (1) create Case via SAPI; (2) Scatter-Gather: PSS flown + PSS booking + flight + AI intent (stub for now); (3) compute delayHours; (4) call compensation; (5) call AI recommend (stub); (6) PATCH Case with compensation+AI+Area; (7) Choice delay≥3 → MQ `LUGGAGE_DELIVERY_OFFERED` + PATCH Luggage_Offer_Available__c; (8) MQ `CLAIM_CREATED`; (9) return unified context.
4.3 Anypoint MQ: create client+queue `claims-events`; subscriber flow logs/sends confirmation. Test full flow with AB12CD.

### Phase 5 — Experience APIs (~1h)
`xapi-claims` with CORS enabled: passenger `POST /claims`, `GET /claims/{caseId}` (incl luggageOffer flag); agent `GET /cases`, `GET /cases/{caseId}`, `PATCH /cases/{caseId}`. → Working two-pillar system (safety net).

### Phase 6 — Agentforce (~2h)
6.4 FIRST build fallback in MuleSoft (HTTP→model or keyword classifier returning same JSON); swap Phase 4 stubs to it.
6.1 Enable Agentforce/Einstein in Setup (skip to fallback if unsupported).
6.2 Build agent with 3 actions (§5), each returning ONLY JSON.
6.3 Expose as invocable/REST; replace stubs with real calls; add defensive JSON parsing.

### Phase 7 — Luggage flows (~1.5h)
Build `papi-luggage-delivery` (accept/status/confirm/decline) + Experience pass-throughs (CORS) + `LUGGAGE_ASSIGNED` notifier per §7. Make wrong-PIN→400→status-unchanged solid.

### Phase 8 — Frontend (~2.5h)
React/Vite/Tailwind (or Experience Cloud LWC). Claim form `/` → confirmation (caseId/intent/delay/compensation). Luggage pop-up (stay type buttons, stay name/address, recipient name/phone, "I'll receive it" checkbox; Accept→POST /luggage/accept→tracking stepper polling GET /luggage/{id}; Not now→decline). Recipient confirm screen (6-digit PIN→POST confirm). Agent dashboard `/agent` → case list w/ status badges → detail w/ compensation card + AI panel + stats strip (count, delay/cancel split, comp total). `.env` for API base+key. No HTML `<form>` submit — onClick/onChange only. Fallback: keep React shell on Experience API if Experience Cloud runs long.

### Phase 9 — Specs, dashboard, test, docs (~1.5h)
Collect RAML (API specs deliverable). Build a Salesforce report+dashboard (count, issue type, comp totals). Run all 10 acceptance tests (§9 below). Write README (architecture diagram, data flow, assumptions/limitations incl luggage personal-data note, run steps).

---

## 9. Acceptance tests
1. AB12CD/Doe "delayed over 5 hours" → Case created, intent DELAY, EU, €600 CASH, AI draft, MQ event.
2. EU34FG/Smith → NonEU 50% + voucher.
3. XX56HJ/Patel (Premium) → 50% + upgrade.
4. NF99XX/Ghost → PSS Not Found → graceful error, no crash.
5. Agent edits reply, clicks Resolve → Case Status=Resolved, dashboard updates.
6. RAML specs document every endpoint.
7. Delay ≥ threshold → `LUGGAGE_DELIVERY_OFFERED` fired; app shows pop-up.
8. Accept offer → `Luggage_Delivery__c` ACCEPTED→ASSIGNED, PIN generated, bag tag matched.
9. Confirm w/ correct PIN → CONFIRMED + Confirmed_At__c + `LUGGAGE_DELIVERED`; wrong PIN → 400, unchanged.
10. Decline → flow ends cleanly.

---

## 10. Risk / cut order (read before crunch)
- Critical path to demoable: Phases 1–5 + Agentforce fallback (6.4) = all three pillars + working claim flow.
- Biggest time sinks: Connected App auth (Phase 2 — test token early) and Agentforce enablement (Phase 6 — fallback first).
- Cut order if time short: drop `LUGGAGE_DELIVERED` event + decline analytics first, then luggage UI polish, keep accept→assign→confirm spine.
- If MuleSoft is new to you, System API + Scatter-Gather take longer than budgeted; protect the core claim flow over the luggage feature.

## 11. Assumptions & limitations (for README)
- PSS/flight/baggage are MuleSoft APIkit mocks; Salesforce is real CRM.
- EU rules are simplified brief rules, not real EU261.
- Auth = Connected App + simple OAuth (basic security; SSO out of scope).
- No real payment — compensation recorded, not disbursed.
- Pub/sub via Anypoint MQ.
- AI = Agentforce with HTTP/model fallback so demo never blocks on enablement.
- Luggage: courier abstract; stay address + recipient contact are personal data needing consent/retention in real deployment; recipient authorization via one-time PIN possession.

## 12. Next artifacts to request in the new chat
RAML for each API; full DataWeave for orchestrator + compensation; Scatter-Gather flow XML importable into Anypoint Studio; Salesforce field-creation checklist; the luggage Experience RAML + accept/confirm DataWeave.
