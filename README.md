# LeadCaller AI — Voice-Powered Real Estate Lead Qualification

AI voice agent that calls real estate leads within 60 seconds, qualifies them with smart questions, and delivers only serious buyers to brokers.

## Architecture

```
User (Broker) → React Web App → Node.js Backend → Bolna Voice Agent → Phone Call to Lead
                                       ↓                    ↓
                                   Supabase DB        Webhook callback
                                       ↑                    ↓
                                 Dashboard ← Qualified lead data + transcript
```

## Tech Stack

- **Frontend**: React 19 + Vite + Tailwind CSS + Recharts
- **Backend**: Node.js + Express
- **Database**: Supabase (PostgreSQL)
- **Voice Agent**: Bolna AI
- **Auth**: JWT (bcrypt + jsonwebtoken)

## Pages

| Page | Description |
|------|-------------|
| `/login` | Login/Signup with split-screen branding |
| `/` | Dashboard — stats, funnel chart, recent leads & calls |
| `/listings` | Property listings manager — CRUD, toggle active, amenities |
| `/leads` | Lead pipeline — Kanban board + list view, search, filter, AI call trigger |
| `/calls` | Call logs — transcripts, summaries, recordings, qualification data |
| `/agent-config` | Per-listing agent customization — name, tone, language, questions |
| `/analytics` | Charts — lead trends, sources, sentiment, peak hours, listing performance |

## Setup

### 1. Supabase
- Create a Supabase project at [supabase.com](https://supabase.com)
- Go to SQL Editor → paste contents of `supabase-schema.sql` → Run
- Copy your project URL and service role key

### 2. Bolna
- Create a Bolna account at [bolna.dev](https://bolna.dev)
- Create an agent with the following system prompt (customize as needed):

```
You are a professional real estate assistant. You call leads who have enquired
about property listings. Your job is to qualify them by asking about their
budget, timeline, location preference, loan status, and interest in a site visit.
Score them 0-100 based on readiness to buy.
```

- Set up a webhook URL pointing to: `https://your-backend-url/api/calls/webhook`
- Copy your API key and agent ID

### 3. Backend
```bash
cd backend
cp .env.example .env
# Fill in your Supabase URL, service key, Bolna API key, agent ID, JWT secret
npm install
node server.js
```

### 4. Frontend
```bash
cd frontend
npm install
npm run dev
```

### 5. Environment Variables

```env
# backend/.env
SUPABASE_URL=https://xxx.supabase.co
SUPABASE_SERVICE_KEY=eyJ...
BOLNA_API_KEY=your-bolna-api-key
BOLNA_AGENT_ID=your-agent-id
BOLNA_BASE_URL=https://api.bolna.dev/v1
PORT=5000
FRONTEND_URL=http://localhost:5173
JWT_SECRET=change-this-to-a-random-string
```

## How It Works

### Flow
1. Broker signs up → adds property listings
2. Leads come in (manual entry or API integration from 99acres/MagicBricks)
3. Broker clicks "Call with AI Agent" on any lead
4. Backend sends lead + listing context to Bolna agent
5. Bolna agent calls the lead's phone number
6. Agent conducts a 2-3 minute qualification conversation
7. After call ends, Bolna sends webhook with transcript + extracted data
8. Backend parses qualification score, budget, timeline, loan status
9. Lead status auto-updates to Hot/Warm/Cold based on score
10. Broker sees qualified leads on dashboard — only talks to serious buyers

### Qualification Scoring
- **80-100 (HOT)**: Ready to buy within 1 month, loan approved, wants site visit
- **50-79 (WARM)**: Interested but 2-3 months out, loan in process
- **20-49 (COLD)**: Just browsing, no financing, budget mismatch
- **0-19 (JUNK)**: Not interested, wrong number

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/signup` | Register broker |
| POST | `/api/auth/login` | Login |
| GET | `/api/auth/me` | Get profile |
| GET/POST/PUT/DELETE | `/api/listings` | CRUD listings |
| GET/POST/PUT/DELETE | `/api/leads` | CRUD leads |
| GET | `/api/leads/stats` | Dashboard stats |
| PUT | `/api/leads/:id/status` | Update lead status |
| POST | `/api/calls/initiate` | Trigger AI call to lead |
| POST | `/api/calls/webhook` | Bolna webhook receiver |
| GET | `/api/calls` | List calls |
| GET/PUT | `/api/agent-config/:listing_id` | Agent configuration |
| GET | `/api/analytics/overview` | Analytics data |

## Deployment

### Backend (Railway / Render)
```bash
# Set environment variables in dashboard
# Deploy from GitHub
```

### Frontend (Vercel)
```bash
cd frontend
npm run build
# Deploy dist/ folder or connect GitHub repo
# Set VITE_API_URL=https://your-backend-url.com
```

## License
MIT
