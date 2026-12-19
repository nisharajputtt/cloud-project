# CloudZen — Simplifying Intelligent Cloud Decisions

Built for **Cloud Hackathon 2026 — Problem 2 (CloudZen)**.

CloudZen helps startups and academic teams evaluate cloud architectures against the official fictional **ABES Cloud rate card** (INR), recommend suitable **service models** (`IaaS`, `PaaS`, `SaaS`) and **deployment models** (`Public`, `Private`, `Hybrid`, `Community`), compare **all five infrastructure options** monthly, simulate a realistic **24-hour auto-scaling workload with a 1-hour scale-up delay**, save/compare scenarios persistently, and export crisp vector **PDF reports**.

---

## Key Features

- **Overview Dashboard** — Live KPIs computed directly from backend API calculations: lowest monthly cost, recommended service & deployment models, peak demand & instances, saved scenario count, 5-option cost comparison bar chart, and 24-hour workload vs target capacity chart.
- **Cloud Advisor** — Rule-based decision engine accepting workload name, app type, users, average/peak RPS, storage GB, outbound transfer GB, monthly budget, sensitivity, traffic pattern, control need, engineering team size, and multi-org sharing flag. Includes 4 clickable presets (**College ERP**, **Food Delivery**, **E-commerce**, **LMS**), weighted score bars, pros/limitations, budget check, and full transparent rule trace.
- **Cost Calculator** — Compares **On-demand IaaS**, **Reserved IaaS** (40% discount, 720 billed hours/month), **PaaS**, **SaaS** (₹120/user/month), and **On-premise** (`₹2,40,000 / 36 mo + ₹3,000/mo ops` per VM Large-equivalent server) with stacked breakdown chart, cheapest badge, variance vs cheapest, input validation, and full assumptions.
- **24-Hour Auto-scaling Simulator** — Causal hourly simulation implementing:
  - Formula: `max(minInstances, ceil(RPS / (instanceCapacity × targetUtilization)))`
  - Default **70% target utilization**, **minimum 1 instance**, **1-hour scale-up delay** (newly added instances serve traffic only from the following hour)
  - Strict validation blocking `minInstances > maxInstances`
  - Editable 24-hour RPS curve, presets, spike buttons, Required vs Active Instances + CPU% Recharts chart, hourly event log, SLA breach tracking, hard overload warnings, over-provisioning waste, and daily + 30-day projected compute cost.
- **Saved Scenarios & Comparison** — Save, list, restore, delete, and side-by-side compare 2–4 scenarios (bar chart + metrics table). Persisted in **MongoDB** when `MONGODB_URI` is set, or atomic JSON file storage (`server/data/scenarios.json`) for zero-config local development. Survives browser refreshes and backend restarts.
- **PDF Scenario Report Export** — Client-side vector PDF generation via `jsPDF` containing project title, scenario details, recommendations, decision rationale, 5-option monthly cost table + chart, detailed line-item breakdowns, 24-hour auto-scaling summary + chart with SLA breach dots, assumptions, and fictional pricing disclaimer.
- **Official ABES Cloud Rate Card** — Single centralized backend configuration (`server/src/config/rateCard.js`) served via `GET /api/rate-card`. No pricing duplication across frontend components.

---

## Architecture

```
User (Browser)
     │
     ▼
React + Vite Frontend (client/)
  ├── Pages: Overview, Cloud Advisor, Cost Calculator,
  │          Auto-scaling, Saved Scenarios, Rate Card
  ├── Services: api.js (VITE_API_URL)
  └── PDF Engine: pdfExport.js (jsPDF vector charts)
     │  HTTP / JSON (CORS enabled)
     ▼
Node.js + Express API (server/)
  ├── Routes: /health, /api/*
  ├── Controllers: apiController.js, scenarioController.js
  ├── Business Logic:
  │     ├── config/rateCard.js   (Single source of truth)
  │     ├── config/presets.js    (Workload curves)
  │     ├── services/costEngine.js
  │     ├── services/advisorEngine.js
  │     ├── services/autoscaleEngine.js
  │     └── utils/validation.js
  └── Persistence Layer (services/scenarioStore.js + config/db.js)
        ├── Production: MongoDB Atlas (MONGODB_URI)
        └── Local fallback: Atomic JSON file (server/data/scenarios.json)
```

---

## Technology Stack

- **Frontend:** React 18, Vite 6, Recharts 2.15, Lucide React, jsPDF
- **Backend:** Node.js 18+ (tested on Node 25), Express 4, CORS, dotenv, MongoDB driver
- **Styling:** Custom responsive CSS matching CloudZen light dashboard theme (DM Sans + Manrope)
- **Currency:** INR (`₹`) formatted with `en-IN` locale

---

## Folder Structure

```
cloudzen/
├── package.json                  # Root scripts (concurrently dev, build, start)
├── .gitignore
├── README.md
├── client/
│   ├── .env.example              # VITE_API_URL configuration
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── main.jsx
│       ├── App.jsx
│       ├── styles.css
│       ├── components/
│       │   ├── Sidebar.jsx
│       │   └── UiPrimitives.jsx
│       ├── pages/
│       │   ├── OverviewPage.jsx
│       │   ├── AdvisorPage.jsx
│       │   ├── CostCalculatorPage.jsx
│       │   ├── AutoscalePage.jsx
│       │   ├── ScenariosPage.jsx
│       │   └── RateCardPage.jsx
│       ├── services/
│       │   └── api.js
│       └── utils/
│           ├── format.js
│           └── pdfExport.js
└── server/
    ├── .env.example              # PORT, CORS_ORIGINS, MONGODB_URI
    ├── package.json
    ├── data/                     # Auto-created local JSON store (scenarios.json)
    └── src/
        ├── index.js
        ├── config/
        │   ├── db.js
        │   ├── presets.js
        │   └── rateCard.js
        ├── controllers/
        │   ├── apiController.js
        │   └── scenarioController.js
        ├── routes/
        │   └── apiRoutes.js
        ├── services/
        │   ├── advisorEngine.js
        │   ├── autoscaleEngine.js
        │   ├── costEngine.js
        │   └── scenarioStore.js
        └── utils/
            └── validation.js
```

---

## Setup & Running Locally

### Prerequisites
- Node.js 18+ and npm

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Optional environment files
Copy the examples if you want custom ports, origins, or MongoDB:
```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```
Without `.env`, the backend runs on `http://localhost:5000` with persistent JSON file storage (`server/data/scenarios.json`) and the frontend runs on `http://localhost:5173`.

### 3. Run development servers
```bash
npm run dev
```
Or run separately:
```bash
npm run dev:server   # Backend API at http://localhost:5000
npm run dev:client   # Frontend UI  at http://localhost:5173
```

### 4. Production build
```bash
npm run build        # Outputs static build to client/dist
npm start            # Starts Express server (production)
```

---

## Environment Variables

### Server (`server/.env`)
| Variable | Required | Default | Description |
|---|---|---|---|
| `PORT` | No | `5000` | HTTP port for Express API |
| `CORS_ORIGINS` | No | Open in dev | Comma-separated allowed frontend origins (e.g. `https://cloudzen.vercel.app`) |
| `MONGODB_URI` | Prod recommended | Empty | MongoDB Atlas connection string. Falls back to JSON file when omitted |
| `MONGODB_DB_NAME` | No | `cloudzen` | Database name inside MongoDB |

### Client (`client/.env`)
| Variable | Required | Default | Description |
|---|---|---|---|
| `VITE_API_URL` | Yes in prod | `http://localhost:5000` | Base URL of deployed backend (without trailing `/api`) |

---

## API Endpoint Documentation

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/health` | Root health check (`status`, `project`, `storage`, `timestamp`) |
| `GET` | `/api/health` | Same health payload under `/api` |
| `GET` | `/api/rate-card` | Official ABES Cloud pricing & rules |
| `GET` | `/api/presets` | Predefined workloads with 24-hour RPS arrays |
| `POST` | `/api/advisor/recommend` | Transparent rule-based service & deployment recommendation |
| `POST` | `/api/cost/estimate` | 5-option monthly cost comparison & breakdown |
| `POST` | `/api/autoscale/simulate` | 24-hour causal auto-scaling simulation |
| `GET` | `/api/scenarios` | List all saved scenarios |
| `GET` | `/api/scenarios/:id` | Retrieve a single scenario by ID |
| `POST` | `/api/scenarios` | Save a new scenario (persisted) |
| `PUT` | `/api/scenarios/:id` | Update an existing scenario |
| `DELETE` | `/api/scenarios/:id` | Delete a scenario by ID |

---

## Official ABES Cloud Rate Card & Assumptions

| Option | Price | Capacity / Rule |
|---|---|---|
| IaaS VM Small – 2 vCPU, 4 GB | ₹4/hour | 100 req/s |
| IaaS VM Medium – 4 vCPU, 8 GB | ₹8/hour | 200 req/s |
| IaaS VM Large – 8 vCPU, 16 GB | ₹16/hour | 400 req/s |
| Reserved IaaS – any size | 40% discount | Always charged 720 hours/month |
| PaaS app instance | ₹6/hour | 150 req/s |
| SaaS subscription | ₹120/user/month | Unlimited simulated infra capacity |
| On-premise server (VM Large eq.) | ₹2,40,000 / 36 mo + ₹3,000/mo ops | 400 req/s |
| Storage | ₹2/GB-month | Applied to IaaS, Reserved, PaaS, On-prem |
| Data transfer out | ₹5/GB | Applied to IaaS, Reserved, PaaS, On-prem |

### Calculation Methodology
- **Standard month:** `720 hours` (`30 days × 24 hours`).
- **Memory:** Bundled inside VM tier hourly rates (never double-charged).
- **SaaS:** Charges only `users × ₹120/month`; storage and outbound transfer are treated as included.
- **On-premise:** Sized for **peak RPS** since physical hardware cannot auto-scale. Monthly cost per server = `(₹2,40,000 / 36) + ₹3,000 = ₹9,666.67/month`.
- **Reserved IaaS:** `(vmHourlyRate × 0.60) × 720 × instances`.

### Auto-scaling Algorithm
1. Start hour `0` at `activeInstances = minInstances` (always `>= 1`).
2. Apply any instances scheduled to arrive at hour `h` (from the `scaleUpDelayHours = 1` queue) or scale-down target from hour `h - 1`.
3. Compute `uncappedRequired = max(minInstances, ceil(rps / (instanceCapacity × targetUtilization)))` and clamp by `maxInstances` for `requiredInstances`.
4. Evaluate CPU utilization `rps / (activeInstances × instanceCapacity) × 100`. Flag an **SLA breach** if `rps > activeInstances × instanceCapacity × targetUtilization` (and **hard overload** if `> 100%` raw capacity).
5. Track `overProvisioned = max(0, activeInstances - uncappedRequired)` and `hourlyCost = activeInstances × hourlyRate`.
6. **Causal controller:** Queue any needed scale-up to arrive at `h + 1` (1-hour delay); schedule any scale-down for `h + 1`.

---

## Free-Tier Deployment Guide

1. **Database — MongoDB Atlas (Free M0):**
   - Create an M0 cluster, add a database user, allow access from `0.0.0.0/0` (or Render IPs), and copy the connection URI.
2. **Backend — Render (Free Web Service):**
   - Root Directory: `server`
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Environment Variables: `MONGODB_URI`, `MONGODB_DB_NAME=cloudzen`, `CORS_ORIGINS=https://your-frontend.vercel.app`
   - Health Check Path: `/health`
3. **Frontend — Vercel (or Netlify):**
   - Root Directory: `client`
   - Framework Preset: `Vite`
   - Build Command: `npm run build`
   - Output Directory: `dist`
   - Environment Variable: `VITE_API_URL=https://your-backend.onrender.com`

---

## Screenshots

Add screenshots after running locally or deploying:
- `docs/overview.png` — Overview Dashboard
- `docs/advisor.png` — Cloud Advisor & Rule Trace
- `docs/calculator.png` — 5-Option Cost Calculator
- `docs/autoscale.png` — 24-Hour Auto-scaling Simulator
- `docs/scenarios.png` — Saved Scenario Comparison

---

## Known Limitations & Disclaimer

- **Fictional Pricing:** ABES Cloud is an academic teaching rate card for Cloud Hackathon 2026 Problem 2, not a commercial cloud quote.
- **Rule-based Advisor:** Recommendations use transparent deterministic scoring rather than live telemetry or machine learning.
- **Simulated Auto-scaling:** Traffic curves are hourly discrete simulations; real cloud platforms operate at second/minute granularity with load balancer warm-up, database bottlenecks, and multi-region failover.
- **Free-Tier Hosting:** Render free instances sleep after inactivity; first cold-start request may take ~30 seconds. Set `MONGODB_URI` in production because Render's local filesystem is ephemeral.
