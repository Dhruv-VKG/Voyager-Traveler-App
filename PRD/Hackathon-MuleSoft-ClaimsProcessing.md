# **1\. Objective**

 

The objective of this hackathon is to design and implement an automated, intelligent claim processing solution for an airline, using MuleSoft and the Anypoint Platform as the central integration and orchestration layer.

The solution should:

·         Automate the end-to-end flow of passenger complaint / claim handling  
·         Use MuleSoft to:  
o    Connect multiple airline systems (e.g. CRM, Flight Scheduling, Passenger Reservation)  
o    Orchestrate business processes across these systems  
o    Expose APIs that frontend applications and other services can consume  
·         Leverage AI models (e.g., Mistral, Anthropic, or similar) to:  
o    Detect intent from free-text complaint descriptions  
o    Suggest actions or responses for customer service agents  
o    Summarise case details for faster handling  
·         Support intelligent decisioning based on:  
o    EU and Non‑EU compensation rules  
o    Passenger profile (e.g., frequent flyer status)  
o    Flight schedule and delay information  
   
By the end of the hackathon, participants should have a working prototype that demonstrates how an airline can process claims more quickly, more consistently, and with less manual effort.

 

# **2\. Background / Problem Statement**

2.1 Context

Airlines receive a significant volume of passenger complaints and compensation claims, particularly related to:

* Flight delays  
* Flight cancellations  
* Missed connections  
* Service disruptions (e.g., schedule changes, overbooking)  
   

These claims are submitted through various channels, including web forms on the airline's website, the airline's mobile app, email, or their call center, where agents record complaint details in the CRM system.

 

 

2.2 Current Challenges  
   
In numerous airlines today, claim processing remains predominantly manual and labour-intensive. Agents are required to carefully review and interpret each complaint, consulting multiple systems to assemble pertinent information:

1\.       **CRM** for claim records,  
2\.       **Passenger Reservation system** for booking related details & evidence of travel,  
3\.       **Flight scheduling Systems or Operational Messages** to verify delays and departure times.

Agents must also navigate intricate compensation regulations—both EU and non-EU—to determine passenger entitlements, often applying these rules manually.

This manual process presents the following key challenges:

1\)      Risks of Errors and Inconsistency

Interpretation of guidelines can vary among agents. Manual calculations and application of rules may result in incorrect compensation amounts, inconsistent treatment, and heightened potential for complaints, escalations, or legal exposure for the airline.

2\)      Suboptimal Customer Experience

Claims processing durations frequently extend over days or weeks, leading to delayed or incomplete communication with passengers and insufficient transparency regarding compensation determination.

3\)      Complexity of Business Rules

EU regulations are influenced by flight origin/destination, airline nationality, route distance, and delay at destination. Non-EU or carrier-specific rules introduce additional thresholds, alternative forms of compensation such as discounts or vouchers, and unique provisions for frequent flyers.

4\)      System Fragmentation

Typical systems involved include:

·         **CRM** – repository for service requests,  
·         **Passenger Reservation System** – Booking data,  
·         **Flight Scheduling System** – scheduled versus actual times,  
·         **Frequent Flyer System** – loyalty data,  
·         **Rules Engine / Compensation Logic** – entitlement determination.

With limited integration, agents must access several applications and manually transfer information, further complicating the process.

 

 

2.3 Opportunity  
   
There is a strong opportunity to:

* **Automate data retrieval** from backend systems using MuleSoft APIs.  
* **Standardize and codify compensation rules** into a rules engine or microservice.  
* **Use AI** to:  
  * Understand the nature and intent of the claim from free text.  
  * Suggest compensation options or actions.  
  * Summarise complex case information for the agent.  
* **Improve customer satisfaction** with faster response times and transparent, consistent decisions.  
   

The hackathon challenges you to design and prototype a solution that addresses these issues within a realistic and feasible scope.

 

# **3\. Scope of the Hackathon**

3.1 In Scope

Participants are expected to focus on the following areas (where applicable):

1. Intake & Automation  
   * Process claims submitted via a web form or simple UI.  
   * Automatically create or simulate creation of a Service Request (SR) in a CRM-like system (this can be a mock CRM or a simple database/API).

2. AI Assistance  
   * Intent detection: Use AI to categorise the complaint (e.g., delay, cancellation).  
   * Recommendations: Use AI to suggest next best actions or standard responses, based on complaint details and eligibility.  
   * Optional: Summarisation of long complaint texts.

3. Integration with MuleSoft  
   * Use MuleSoft Anypoint Platform as the core integration, orchestration, and API management backbone for the solution.  
   * Implement API-led connectivity with clear separation of concerns:  
     * System APIs: Expose data and capabilities from backend systems (CRM, Booking, Flight Scheduling, Passenger Information, etc.).  
     * Process APIs: Orchestrate business logic such as claim validation, eligibility checks, and compensation calculation.  
     * Experience APIs: Provide tailored APIs for consumer applications (agent dashboard, web portal, mobile app).  
   * Implement orchestration workflows to invoke multiple systems, aggregate responses, and produce a unified claim decision context.  
   * Optionally use an event-driven messaging pattern (publish–subscribe) for status updates, notifications, and downstream system synchronization.  
4. Frontend Submission Channel (Optional)  
   * Participants may design a simple submission interface (web/mobile) or provide mock-ups/wireframes to illustrate how passengers would:  
     * Enter flight and personal details  
     * Describe their complaint  
     * Submit a claim  
   * The UI can be basic but should clearly show how it interacts with the underlying APIs.

5. Data Storage (If Required)  
   * Simple data persistence for:  
     * Claims / service requests  
     * Logs or audit information  
   * Can be implemented with:  
     * A database (SQL/NoSQL)  
     * In-memory storage  
     * Mock services, depending on team’s skill level

6. Messaging / Event-Driven Models (Optional but Encouraged)  
   * Use message queues or event streams to:  
     * Notify other systems when a claim is created or updated.  
     * Trigger asynchronous processes (e.g., send email confirmation).\~

3.2 Out of Scope

* Full production-grade security (e.g. SSO) – use basic auth or simple security models instead.  
* Real, legally accurate EU law implementation – use the simplified rules provided in this document.  
* Integration with real airline systems – mock or simulate CRM/booking/flight systems via APIs.  
* Complex UI/UX design – focus on functionality, not pixel-perfect design.  
* Full payment/settlement systems – e.g. you may simulate “compensation issued” without handling real payments.

 

# **4\. Example Use Case (Illustrative Only)**

4.1 Scenario: Claim Processing Automation for an Airline

1\.       A passenger experiences a flight delay or cancellation.  
2\.       The passenger visits the airline’s web claim form.  
3\.       They fill in their details and submit a complaint.  
4\.       The system automatically creates a Service Request (SR) in the airline’s CRM (or simulated CRM).  
5\.       MuleSoft orchestrates calls to backend systems (reservation system, flight scheduling, etc.).  
6\.       A compensation eligibility engine evaluates:  
o    Whether EU rules apply  
o    Whether Non‑EU rules apply  
o    Passenger’s frequent flyer status  
o    Flight distance and delay  
7\.       The system determines a recommended compensation or benefit.  
8\.       An agent (or automated process) reviews the recommendations and updates the claim status.  
   
4.2 Service Request (SR) Data Structure

When a passenger submits the claim, a Service Request is created with the following attributes:

·         **Case ID:** C\<number\> e.g., C123456  
·         **Title:** \<Passenger Name\> e.g., "John Doe"  
·         **Status:** Active | Resolved | Cancelled  
·         **Service Request Type:** Complaint  
·         **Date of Receipt:** \<Date\> e.g., 2026-03-10  
·         **Pax Name:** \<Name of Passenger\>  
·         **Frequent Flyer Number:** \<Numeric ID\> (may be empty if not a member)  
·         **Area:** "Pre-flight" and/or one of \[Delays, Flight Cancellation\]  
·         **PNR:** \<Booking Reference Number\> e.g., AB12CD  
·         **Flight No.:** \<Numeric or alphanumeric\> e.g., XX123  
·         **Flight Date:** \<Date\> e.g., 2026-03-15  
·         **Sector From:** \<Three-letter airport code\> e.g., MRU (Mauritius)  
·         **Sector To:** \<Three-letter airport code\> e.g., CDG (Paris, Charles De Gaulle)  
·         **Details:** \<Text: Details of complaint\> – free text field where the passenger explains the situation.  
   
Participants can choose to add extra fields if helpful (e.g., email, phone, country, preferred language), but the above fields should be considered core.

 

# **5\. Business Rules**

5.1 EU Compensation Rules

These simplified EU rules define when EU compensation applies:

**Applicability of EU Rules**

| Scenario | Covered by EU Rules ? |
| :---- | ----- |
| Flight departing from an EU airport (any airline) | **Yes** |
| Flight arriving in the EU on an EU-based airline | **Yes** |
| Flight arriving in the EU on a non-EU airline | **No** |
| Flight entirely outside the EU | **No** |

 

**Compensation Amounts (Per Passenger)**

| Flight Distance | Delay at Final Destination | Compensation |
| :---- | :---- | :---- |
| ≤ 1,500 km (short-haul) | ≥ 3 hours | €250 |
| 1,500–3,500 km (medium-haul) | ≥ 3 hours | €400 |
| \> 3,500 km (long-haul) | 3–4 hours | €400 |
| \> 3,500 km (long-haul) | ≥ 4 hours | €600 |

 

Participants should:

·         First determine whether EU rules apply based on origin/destination and airline.  
·         Then calculate the delay at final destination.  
·         Then determine the correct compensation bracket.  
   
   
5.2 Non‑EU Compensation Rules (Fictitious)

For flights not covered by EU rules, use the following fictitious rules:

| Condition | Compensation |
| :---- | :---- |
| Delay \< 3 hours | Discount 25% on next travel |
| Delay ≥ 3 hours | Discount 50% on next travel |
| Frequent Flyer (Basic) | Discount 50% on next travel |
| Frequent Flyer (Premium) | Discount 50% on next travel \+ Upgrade to Business Class |

 

Participants should decide:

·         How to combine rules (e.g., if both delay and frequent flyer rules apply).  
·         How to represent discounts (e.g., voucher code, remark in CRM).  
   
Note: These rules are intentionally simplified and fictitious to make implementation easier.

 

# **6\. Required Integrations & Web Services**

The solution should conceptually integrate with the following APIs/services. In the hackathon, these can be **real, stubbed, or mocked** but must be clearly represented in the architecture.

6.1 CRM – Service Request API

**Purpose:**  
 Retrieve and manage service requests (claims).

**Example Capabilities:**

·         GET /service-requests/{caseId}  
o    Retrieve SR by Case ID.  
·         POST /service-requests  
o    Create a new SR when a claim is submitted.  
·         PATCH /service-requests/{caseId}  
o    Update SR status (e.g., Resolved, Cancelled) and compensation details.  
   
   
6.2 AI Intent Detection

**Purpose:**  
 Analyse the complaint text (Details) to determine:

·         Main intent (e.g., delay, cancellation, baggage issue).  
·         Severity or sentiment (optional).  
·         Suggested category (e.g., maps to Area: Delays, Flight Cancellation).  
   
**Implementation Idea:**

·         Expose a MuleSoft API that calls an AI model (Mistral, Anthropic, etc.).  
·         Input: Free text complaint.  
·         Output: JSON with detected intent and confidence score.  
   
   
6.3 Passenger Reservation System Query – Flown Status

**Purpose:**  
 Confirm whether the passenger actually **flew** and retrieve flight details.

**Example API:**

* GET /pss?pnr={pnr}\&lastName={lastName}

 

**Query Response Fields:**

·         **Status:** Flown | Not Found  
·         **Pax Type:** Adult | Child  
·         **Flight No**  
·         **Date**  
·         **Sector From**  
·         **Sector To**  
·         **Class of Travel**  
·         **Seat No**  
·         **Frequent Flyer Number**  
·         **Frequent Flyer Tier:** Basic | Premium (or similar)  
·         **Aircraft**  
   
   
6.4 Passenger Reservation System Query – Booking Information

**Purpose:**  
 Retrieve booking details and other passengers in the same booking (PNR).

**Example API:**

* GET /bookings/{pnr}

**Typical Output (Example):**

·         List of passengers (names, pax types)  
·         Flight segments (flight number, date, from/to)  
·         Booking status  
   
   
6.5 Flight Scheduling System Query

**Purpose:**  
 Retrieve planned and actual operational data for the flight.

**Example API:**

* GET /flights/{flightNumber}?date={date}

**Flight Scheduling System Response:**

·         **Flight Number**  
·         **Scheduled Flight Date/Time**  
·         **Actual Flight Departure Date/Time**  
·         **New Flight Number** (if applicable – e.g. re-routed or re-numbered flight)  
   
From this information, participants should compute the **actual delay**.

 

 

6.6 Compensation Eligibility Engine (Rule-Based)

**Purpose:**  
 Apply EU and Non‑EU compensation rules to determine what the passenger is entitled to.

**Example API:**

* POST /compensation/eligibility

**Input Example:**

·         EU applicability (true/false)  
·         Flight distance or Sectors (e.g. MRU-CDG)  
·         Delay in hours  
·         Frequent flyer tier  
·         Other contextual information (e.g., reason for delay, optional)

**Output Example:**

·         eligible: true/false  
·         compensationType: CASH | DISCOUNT | UPGRADE  
·         amountOrPercentage  
·         notes: Explanation of the decision.

6.7 AI-Generated Recommendations / Next Best Action

**Purpose:**  
 Assist agents by suggesting:

·         How to respond to the passenger.  
·         Whether to apologise, offer additional goodwill, etc.  
·         A short summary of the claim and decision.

**Example Flow:**

·         MuleSoft aggregates all relevant information (SR, booking, flight, eligibility).  
·         AI service is called with this aggregated data and complaint text.  
·         AI returns:  
o    Suggested email/text response.  
o    Summary of the case.  
o    Recommended actions (e.g., “Offer €400 compensation \+ 10% voucher”).

 

# **7\. Suggested Solution Themes**

Participants can consider the following solution patterns:

1. **API‑Led Connectivity with MuleSoft**

   o    **System APIs:**  CRM API, Booking API, Flight Scheduling API.

   o    **Process API:**   Claim Processing API (orchestration of all systems).

   o    **Experience API:** Frontend API for web form or agent portal.

2. **Event-Driven pub/sub for Claim Updates**

   o    Emit events when:

   §  A new claim is created.

   §  Claim status changes.

   o    Subscribers (e.g., notification service) can send emails/SMS or update dashboards.

3. **Claim Eligibility Microservice**  
   * A dedicated service (behind an API) that:  
     * Encapsulates all compensation rules.  
     * Returns a structured decision for each claim.

4. **AI Decision-Assist for Agents**  
   * AI used not to fully automate, but to **assist**:  
     * Generate a draft response.  
     * Highlight key facts.  
     * Recommend an action, while the agent remains in control.

5. **Automation of Compensation Validation**  
   * Minimise manual calculations by:  
     * Automatically computing delay.  
     * Automatically checking EU applicability.  
     * Automatically selecting the correct rule set.

6. **Orchestration Flows Using MuleSoft Anypoint Platform**  
   * Use Mule flows to:  
     * Call multiple backend services.  
     * Transform and enrich data.  
     * Handle errors (e.g., missing booking record, flight not found).

7. **LLM-Based Summarisation of Passenger Claim Details**  
   * Automatically summarise long complaint texts into:  
     * A few bullet points.  
     * A short paragraph for quick agent review.

8. **Predictive Analytics (Optional)**  
   * Analyse mock historical data to:  
     * Predict claim volumes.  
     * Identify common routes or flights with higher complaints.  
   * This is optional and depends on team skills and time.

# **8\. Expected Outcomes**

By the end of the hackathon, each team should aim to deliver:  
 

1. **Working Demo of End-to-End Claim Processing**  
   * Demonstrates:  
     * Claim submission via frontend.  
     * MuleSoft orchestrating backend calls.  
     * Application of compensation rules.  
     * AI-assisted output (e.g., decision or recommendation).  
          
2. **Integration Flows**  
   * MuleSoft flows that call:  
     * CRM (or simulated) APIs.  
     * Booking / Flight scheduling services (real or mocked).  
     * Compensation eligibility engine.  
     * AI services.  
          
3. **API Specifications**  
   * Clear documentation (e.g., RAML/OpenAPI/Markdown) describing:  
     * Endpoints.  
     * Request/response formats.  
     * Sample payloads.  
          
4. **Compensation Eligibility Engine**  
   * A rule-based service (or logic inside a process) that:  
     * Implements the EU and Non‑EU rules described above.  
     * Returns clear, structured decisions.  
          
5. **AI Recommendation Module**  
   * Demonstrated use of an AI model to:  
     * Detect intent and/or  
     * Summarise complaints and/or  
     * Propose recommended actions or responses.  
          
6. **Dashboard / Reporting (Optional but Valuable)**  
   * Basic visualisation of:  
     * Number of claims.  
     * Types of issues (delay/cancellation).  
     * Compensation amounts.  
   * Can be a simple web page or a basic BI tool integration.  
        
7. **Documentation of Architecture and APIs**  
   * High-level architecture diagram.  
   * Description of data flows.  
   * Assumptions and limitations.  
   * Instructions on how to run the demo (if relevant).

   
