# Voyager — Running the App

## Quick start (no credentials needed)

```bash
# Backend
cd backend
npm install
node src/server.js        # listens on :5000

# Frontend (new terminal)
cd frontend
npm install
npm run dev               # dev server on :5173, proxies /api → :5000
```

Open http://localhost:5173. Every feature works in pure-fallback mode — no real services needed.

**Default test account:** `test@voyager.com` / `Voyager123!` (Gold tier)
You can also sign up with any email/password.

---

## What works in pure-fallback mode

| Feature | Fallback behaviour |
|---|---|
| Auth (signup / login / me) | In-memory user store (bcrypt + real JWT) |
| Claims | In-memory case store; mock MuleSoft booking/flight data; mock Agentforce compensation analysis |
| Baggage (eligibility / register / status / claim) | In-memory store; server-generated 6-digit PIN; status advances on time; wrong PIN → 400 |
| Complaints | In-memory case store; mock Agentforce severity/response |
| Chat | Keyword-based assistant replies (no Agentforce call) |
| Booking | In-memory booking store |
| Payments | Mock Stripe `client_secret`; PaymentModal shows a "Demo mode" confirm button |
| Currency rates | Static mock rate table (always available) |
| Currency transfer / QR | QuickChart QR-code URL (no backend secret needed) |

---

## Enabling real integrations

Copy and fill in the values from `backend/.env.example`, then restart the backend.

| Env var(s) | What it enables |
|---|---|
| `SF_INSTANCE_URL` + `SF_TOKEN` (or `SF_CLIENT_ID` / `SF_CLIENT_SECRET` / `SF_USERNAME`) | Real Salesforce user persistence — auth, /me |
| `MULESOFT_BASE_URL` | Real MuleSoft calls for claims / baggage / booking |
| `AGENTFORCE_URL` + `AGENTFORCE_TOKEN` | Real Agentforce chat agent |
| `STRIPE_SECRET_KEY` (backend) + `VITE_STRIPE_PUBLISHABLE_KEY` (frontend) | Real Stripe payment intents |
| `JWT_SECRET` | Secure JWT signing (use a long random string in production) |
| `PORT` | Override the backend port (default 5000) |

When an env var is present the real service path runs; when it throws a connection error the backend automatically falls back and logs `[FALLBACK]`.

---

## Production build

```bash
cd frontend
npm run build     # outputs to frontend/dist/
```

Serve `frontend/dist` from any static host. Set `VITE_API_URL=https://your-backend-domain/api` in `frontend/.env` before building so the frontend points to the deployed backend instead of the Vite proxy.
