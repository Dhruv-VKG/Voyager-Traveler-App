# Voyager Travel App

A unified travel-operations application integrating Salesforce, Agentforce, and MuleSoft.

## Project Structure
- `frontend/`: React (Vite) application.
- `backend/`: Node.js (Express) proxy server.

## Getting Started

### Backend
1. Navigate to `backend/`.
2. Install dependencies: `npm install`.
3. Create a `.env` file based on `.env.example` and provide your integration keys.
4. Start the server: `npm run dev`.
   - Server runs on port 5000 by default.
   - Health check: `GET http://localhost:5000/health`.

### Frontend
1. Navigate to `frontend/`.
2. Install dependencies: `npm install`.
3. Start the development server: `npm run dev`.
   - App runs on the port provided by Vite (usually 5173).

## Design System
The app follows a strict glassmorphism design system using the following tokens:
- Primary: Cobalt (`#1A6BFF`)
- Background: Navy (`#0A0F1E`)
- Accents: Amber, Icy, Slate.
- Fonts: Space Grotesk (Headings), Inter (Body).

## SEED / Demo Instructions

### Test User Credentials
Use these credentials to test the application:
- Email: `test@voyager.com`
- Password: `Voyager123!`
- Membership Tier: Gold

*Note: First-time signup will create this user in Salesforce.*

### Demo Data
- **Flight Tracker**: 5 mock flights showing various statuses (On Time, Boarding, Delayed, Cancelled)
- **Currency Rates**: 5 MUR-based currency pairs (USD, EUR, GBP, ZAR, INR)
- All other data (claims, bookings, baggage, complaints) interacts with Salesforce via the backend APIs

### Integration Status
- **Mock-by-design**: Flight board and currency rates (isolated in `frontend/src/data/flights.js` and `rates.js`)
- **Live/Proxied**: 
  - Authentication (Salesforce-backed)
  - Stripe payments (Booking tab)
  - Claims processing (MuleSoft + Agentforce + Salesforce)
  - Baggage transport (MuleSoft + Luggage_Delivery__c)
  - Complaints (Salesforce Cases)
  - Chat (Agentforce-powered)

### Running the Full Demo Flow
1. Start both frontend and backend servers
2. Sign up with test credentials or use existing ones
3. Login to reach the dashboard (`/app`)
4. Explore tabs:
   - **Booking**: Create a booking with Stripe test card `4242 4242 4242 4242`
   - **Claims**: Submit a delay or cancellation claim
   - **Baggage**: After submitting a qualifying claim, baggage transport eligibility unlocks
   - **Currency**: View live rates and use converter (mock)
   - **Complaints**: File a complaint about service issues
5. Test end-to-end: Signup → Login → Booking → Claim → Baggage transport → Complaint

### Environment Variables
Copy `.env.example` to `.env` in the backend directory and fill in:
- `PORT`: Server port (default: 5000)
- `JWT_SECRET`: Secret for JWT token signing
- `SF_INSTANCE_URL`: Salesforce instance URL
- `SF_CLIENT_ID`: Salesforce OAuth client ID
- `SF_CLIENT_SECRET`: Salesforce OAuth client secret
- `SF_USERNAME`: Salesforce username (for auth flow)
- `SF_TOKEN`: Salesforce access token (or use username/password flow)
- `STRIPE_SECRET_KEY`: Stripe secret key (use test key for demo)
- `AGENTFORCE_URL`: Agentforce endpoint URL
- `AGENTFORCE_TOKEN`: Agentforce authentication token
- `MULESOFT_BASE_URL`: MuleSoft Experience API base URL

### Notes
- Stripe test card `4242 4242 4242 4242` always succeeds in test mode
- QR transfer functionality is simulated (no real funds movement)
- Membership tiers (Platinum/Gold/Silver) are separate from travel class (Economy/Business/First)
- All password hashing is done with bcryptjs - never stored or transmitted in plain text