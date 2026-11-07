# Autonomous Document Checklist & Cashless Claims OS

> **Client Scenario**: Company A — 180-bed multispeciality hospital, Nashik (520 staff, 9-person insurance desk).  
> **Core Premise**: Eliminating financial leakage in cashless claims caused by missing documents and missed deadlines. Deterministic rules gate the AI; AI only suggests, humans confirm, and nothing is sent to a TPA automatically.

[![Tests](https://img.shields.io/badge/Vitest-36%2F36%20Passed-brightgreen)](file:///Users/harshit/TPA)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.5-black)](https://nextjs.org/)
[![Compliance](https://img.shields.io/badge/DPDP%20Act%202023-Compliant%20(India%20Hosting)-emerald)](file:///Users/harshit/TPA)

---

## 1. Problem Statement & Measurable Financial Impact

Hospitals process hundreds of cashless claims monthly across 20+ TPAs and insurers. Missing a single document or deadline leads to severe financial leakage:
* **Avoidable Deductions (Missing Docs)**: ₹66.3 Cr billed $\times$ 0.8% leakage = **₹53.04 Lakhs/year**.
* **Query Chasing**: 2,340 queries/year $\times$ 1.5h wasted chasing doctors/TPAs = **₹10.53 Lakhs/year**.
* **Total Measurable Leakage**: **₹63.57 Lakhs annually**.
* **Discharge Approval Wait**: Average 4.5 hours after clinical clearance (Target: under 2.5 hours).

---

## 2. Core Architecture & Engineering Principles

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                              │
│   Next.js 15 (App Router, React 19) + Tailwind CSS + shadcn/ui         │
│   • Desktop Executive: @dnd-kit (Slotting), Pre-Auth Provenance        │
│   • Doctor Mobile: Mobile-first responsive view, 44px+ touch targets   │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │
┌───────────────────────────────────▼────────────────────────────────────┐
│                       APPLICATION & CORE LOGIC                         │
│   Next.js Server Actions & Route Handlers + Zod 3 + TypeScript         │
│   • Deterministic Rules & Gap Engine (Pure TS, zero-LLM dependencies) │
│   • Concurrency: Lease manager + version fencing (HTTP 409)            │
│   • SLA Clocks: Server-side UTC timestamps, client-side IST render     │
└──────────────┬────────────────────┬────────────────────┬───────────────┘
               │                    │                    │
┌──────────────▼─────┐ ┌────────────▼─────┐ ┌────────────▼──────────────┐
│  DATABASE & AUDIT  │ │  STORAGE PIPELINE│ │      AI / OCR PIPELINE    │
│  PostgreSQL        │ │  AWS S3 (Mumbai) │ │  Gemini 2.5 Flash         │
│  (Neon / Supabase  │ │  • Signed URLs   │ │  • Native JSON Schema     │
│   ap-south-1)      │ │  • magic-bytes   │ │  • Visual anchor checks   │
│  Prisma ORM        │ │  • sha256 dedup  │ │  • Lexical scoring engine │
│  Append-only audit │ │  sharp + pdf-lib │ │  • Synthetic benchmark set│
└────────────────────┘ └──────────────────┘ └───────────────────────────┘
```

### Key Engineering Guardrails:
1. **Zero-LLM Gatekeeper**: Completeness = resolved mandatory rules minus confirmed documents. AI only classifies candidate slots; deterministic TypeScript code decides whether a claim can be dispatched (HTTP 422 if gaps remain).
2. **Deterministic Scope Inheritance**: Rules inherit across 4 priority tiers:
   $$\text{Priority 1 (Payer + Procedure)} > \text{Priority 2 (Payer)} > \text{Priority 3 (Procedure)} > \text{Priority 4 (Global)}$$
3. **Immutable Rule Snapshots**: At dispatch, a cryptographic SHA-256 digest (`rulesHash`) and frozen JSON snapshot (`RuleSnapshot`) are saved so future rule edits never rewrite audit history.
4. **Concurrency Leases & Fencing Tokens**: 15-minute soft lease (`lockedById`, `lockExpiresAt`) with a 60s heartbeat prevents overlapping work; atomic version increments (`UPDATE ... WHERE version = ?`) return HTTP 409 on stale saves.
5. **DPDP Act 2023 Compliance**: India data residency (`ap-south-1` Mumbai), append-only audit trail logging reads and writes, and single-use doctor verification links with a 5-attempt brute-force lockout.

---

## 3. Project Structure

```
.
├── prisma/
│   ├── schema.prisma                  # Full relational schema (Claims, Rules, Snapshots, Audit)
│   └── seed.ts                        # Benchmark seed data (CLM-3381, CLM-3382, CLM-3385)
├── src/
│   ├── app/
│   │   ├── claims/page.tsx            # Screen 1: Claims Operations Hub & Financial Telemetry
│   │   ├── claims/[id]/docs/page.tsx  # Screen 2 & 3: Slotting Station & Pre-Auth Extraction
│   │   ├── queries/page.tsx           # Screen 5: Urgency-sorted TPA Query Inbox & Auto-Drafter
│   │   ├── admin/rules/page.tsx       # Screen 6: Admin Rules Matrix & Live Scope Simulator
│   │   ├── doctor/sign/[token]/page.tsx # Screen 7: Doctor Mobile Verification & Clinical Sign-off
│   │   ├── globals.css                # Clinical-grade design tokens (Tailwind CSS)
│   │   └── layout.tsx                 # Root layout with operations navbar and Sonner toaster
│   ├── components/
│   │   ├── Navbar.tsx                 # Live IST clock, role toggle (Exec vs Desk Head)
│   │   ├── SlottingStation.tsx        # Tactile physical-desk drag-and-drop using @dnd-kit
│   │   └── ui/sonner.tsx              # Toast notification wrapper
│   ├── engine/
│   │   ├── rules.ts                   # 4-tier scope inheritance resolver
│   │   ├── gaps.ts                    # Deterministic gap computation & recency evaluator
│   │   ├── confidence.ts              # Hybrid confidence formula (0.6*model + 0.4*lexical)
│   │   ├── dispatch.ts                # Zero-LLM server gatekeeper & RuleSnapshot engine
│   │   └── __tests__/                 # Vitest test suites
│   └── lib/
│       ├── concurrency.ts             # 15-minute lease and optimistic version fencing
│       ├── doctor-link.ts             # Single-use doctor token validation & PIN lockout
│       ├── sla-clock.ts               # SLA countdown telemetry & Green/Amber/Red urgency
│       ├── file-pipeline.ts           # Magic-byte inspection & SHA-256 duplicate deduplication
│       └── mock-data.ts               # Synthetic clinical datasets
└── vitest.config.ts
```

---

## 4. Running the Project Locally

### Prerequisites
* Node.js $\ge 18$
* npm $\ge 9$

### Installation & Setup

```bash
# 1. Clone the repository
git clone https://github.com/<your-username>/cashless-claims-os.git
cd cashless-claims-os

# 2. Install dependencies
npm install

# 3. Generate Prisma client
npx prisma generate

# 4. Start the development server
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 5. Running the Automated Test Suite

The test suite runs with **Vitest** in under 400ms:

```bash
npm test
```

### Test Coverage Highlights (36/36 Passing):
* `src/engine/__tests__/rules-and-gaps.test.ts`: Inheritance resolution, `NOT_REQUIRED` override removal, recency windows (`maxAgeHours`), and patient mismatches.
* `src/engine/__tests__/confidence-and-concurrency.test.ts`: Lexical keyword matches, confidence boundary checks ($0.74$ vs $0.76$ vs $0.85$), and 15-minute lease expiry.
* `src/engine/__tests__/dispatch.test.ts`: Role authorization (403 for non-approvers), mandatory gap gatekeeper (422), Desk Head override hatch, and SHA-256 hash generation.
* `src/lib/__tests__/doctor-link.test.ts`: 24-hour expiration, single-use enforcement, and 5-attempt brute-force lockout.
* `src/lib/__tests__/sla-clock.test.ts`: Dual-clock telemetry, hospital delay vs payer latency, and urgency bands.
* `src/lib/__tests__/file-pipeline.test.ts`: Magic-byte spoofing rejection (415), size limit cap (413), duplicate SHA-256 rejection (409), and encrypted PDF detection.

---

## 6. Seeded Clinical Benchmark Scenarios

| Claim ID | Patient & Payer | Procedure | Seeded Condition | System Effect |
| :--- | :--- | :--- | :--- | :--- |
| **`CLM-3381`** | Rajendra Pawar<br>*(Company B TPA)* | Laparoscopic Cholecystectomy (₹75k) | Open query for missing ultrasound; file waiting in **Unsorted Tray**. | Amber countdown active (2h 18m left). Dragging file to slot clears gap and enables reply drafter. |
| **`CLM-3382`** | Sunita Deshmukh<br>*(Company C Insurer)* | Total knee replacement (₹1.85L) | All 4 documents confirmed (ID, Doctor Notes, Implant Sticker, Policy Copy). | **0 Gaps**. Dispatched to insurer with active IRDAI 60-min statutory countdown clock. |
| **`CLM-3385`** | Imran Shaikh<br>*(Company D TPA)* | Dengue fever with low platelets (₹45k) | Rule requires platelet count within 24 hours; only a 46h-old report exists. | Flagged as **1 Stale Gap**. Active 15m desk lock held by Pooja Sharma. Fresh report ready to drag. |
