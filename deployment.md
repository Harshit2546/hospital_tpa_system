# Cashless Claims OS — Deployment & Reviewer Evaluation Guide

> **Project**: Autonomous Document Checklist & Cashless Claims Management OS for Company A (180-Bed Hospital, Nashik, India)  
> **GitHub Repository**: [https://github.com/Harshit2546/hospital_tpa_system](https://github.com/Harshit2546/hospital_tpa_system)

---

## 1. How to Run Locally (Step by Step)

The system is engineered for zero-friction evaluation. **No external cloud credentials, API keys, or external databases are required to run and evaluate the full application locally.**

### Option A: 1-Command Docker Compose Startup (Recommended)

#### Prerequisites
- Docker Engine 24+ and Docker Compose v2

#### Step 1: Clone the Repository
```bash
git clone https://github.com/Harshit2546/hospital_tpa_system.git
cd hospital_tpa_system
```

#### Step 2: Build & Launch Containers
```bash
docker compose up --build
```
*(This automatically starts PostgreSQL 16 Alpine, pushes the Prisma relational schema, seeds the 3 benchmark clinical claims, mounts the co-located `pgdata` and `docdata` volumes, and starts the Next.js 15 server).*

#### Step 3: Open the Application
Navigate to **[http://localhost:3000](http://localhost:3000)** in your browser.

> **Resetting State**: Stopping containers with `docker compose down` preserves database and document volume state. To wipe all state and re-seed from scratch, run `docker compose down -v`.

---

### Option B: Bare-Metal Local Execution (Without Docker)

#### Prerequisites
- Node.js 18.18+ or 20+ and npm 9+
- *(Optional)* Local PostgreSQL 16 instance (if omitted, the application automatically runs in resilient In-Memory Clinical Fallback Mode).

#### Step 1: Install Dependencies
```bash
git clone https://github.com/Harshit2546/hospital_tpa_system.git
cd hospital_tpa_system
npm install
```

#### Step 2: Configure Environment File
```bash
cp .env.example .env.local
```

#### Step 3: Start the Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 2. How It Is Deployed & Environment Variables (Names Only)

### Deployment Architecture
- **Containerized Runtime**: Multi-stage `Dockerfile` (Node 20 Alpine) orchestrated via `docker-compose.yml` alongside `postgres:16-alpine`.
- **Startup Orchestration**: `docker-entrypoint.sh` executes `npx prisma db push --skip-generate`, verifies storage volume mount permissions, and boots the Next.js server.
- **DPDP Act 2023 Data Residency**: In production cloud deployments, the application container, PostgreSQL database (Amazon RDS), and binary document store (Amazon S3) are pinned strictly to the **AWS Mumbai Region (`ap-south-1`)** so patient Protected Health Information (PHI) never leaves Indian jurisdiction.
- **Co-Located Volume Lifecycle**: Database records (`pgdata`) and uploaded PDFs (`docdata`) share the same lifecycle to eliminate state drift between document metadata and physical files.

### Environment Variables Required (Names Only — Values Omitted)

Per security best practices, **only variable names and their architectural roles** are listed below (never secret values):

| Environment Variable Name | Architectural Scope | Purpose | Required for Local Review? |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | Database (Prisma ORM) | PostgreSQL connection URI for relational persistence | Optional (auto-falls back to in-memory store) |
| `SESSION_PASSWORD` | Auth & RBAC (`iron-session`) | Secret passphrase used to seal HTTP-only AES-256-GCM session cookies | Optional (dev fallback active locally) |
| `SESSION_SECRET` | Auth & RBAC (Alias) | Optional alias for session encryption key | Optional |
| `STORAGE_DRIVER` | Object Storage Adapter | Selects binary storage backend (`local` filesystem vs `s3` cloud) | Optional (defaults to local volume) |
| `LOCAL_STORAGE_DIR` | Object Storage Adapter | Directory path for local Docker volume PDF storage | Optional |
| `AWS_REGION` | Cloud Storage (DPDP India) | Target AWS region for S3 clinical document archival | Production S3 only |
| `AWS_S3_BUCKET` | Cloud Storage (DPDP India) | Target S3 bucket identifier for encrypted medical PDFs | Production S3 only |
| `AWS_ACCESS_KEY_ID` | Cloud Storage IAM | IAM access key identifier for S3 object operations | Production S3 only |
| `AWS_SECRET_ACCESS_KEY` | Cloud Storage IAM | IAM secret key for S3 object operations | Production S3 only |
| `AI_BASE_URL` | Multimodal Perception | OpenAI-compatible `/v1/chat/completions` base URL (supports Ollama, vLLM, Gemini, OpenAI) | Optional (deterministic fallback active) |
| `AI_API_KEY` | Multimodal Perception | Bearer credential for external vision/LLM inference provider | Optional (deterministic fallback active) |
| `AI_MODEL` | Multimodal Perception | Target multimodal model identifier for OCR & clinical field extraction | Optional |

---

## 3. Demo Login Details for the Reviewer

The application features an instant **Server-Side RBAC Persona Switcher** in the top navigation bar (top-right corner) that seals an encrypted `iron-session` cookie (`AES-256-GCM`), plus a dedicated **Doctor Mobile PIN Portal**:

| Role / Persona | Name | How to Authenticate / Switch | Capabilities & Access Level |
| :--- | :--- | :--- | :--- |
| **Insurance Desk Executive** *(Default)* | **Pooja Kulkarni** | Click **`Desk Exec`** in the top-right Navbar | Upload PDFs, drag-and-drop documents into checklist slots, verify OCR fields, draft TPA query replies. **Blocked (`HTTP 403`)** from final pre-auth dispatch or gap overrides. |
| **Insurance Desk Head** *(Final Approver)* | **Ramesh Iyer** | Click **`Desk Head`** in the top-right Navbar | Full executive capabilities **plus** exclusive authority to sign & dispatch pre-auth packages (`HTTP 200`), authorize emergency clinical gap overrides (requires $\ge 10$-char rationale), and freeze SHA-256 `RuleSnapshot` hashes. |
| **Treating Surgeon** *(Mobile Sign-Off)* | **Dr. Rajesh Deshmukh** *(MS, General Surgery)* | Open **[http://localhost:3000/doctor/sign/demo-token](http://localhost:3000/doctor/sign/demo-token)** and enter 4-Digit PIN: **`4829`** | Single-use 24-hour mobile portal to review provisional diagnosis and digitally sign clinical notes. Enforces a 5-attempt brute-force lockout (`HTTP 429`). |

---

## 4. Reviewer Walkthrough Checklist (5-Minute Evaluation)

1. **Claims Operations Hub (`/claims`)**:
   - View the 3 seeded benchmark claims, financial denial-prevention telemetry (**₹1,36,000** at-risk value protected), dual SLA clocks (Hospital Delay vs. Payer Latency), and DPDP India (`ap-south-1`) residency badge.
2. **Journey A — Laparoscopic Cholecystectomy (`/claims/claim-1/docs`)**:
   - Click `usg_abdomen_pelvis.pdf` in the **Unsorted Tray** to open the **In-App Clinical PDF Previewer** with OCR snippet provenance.
   - Drag `usg_abdomen_pelvis.pdf` into the **Ultrasound Abdomen** slot (or test the **Zero-LLM Gatekeeper** by switching to **Desk Head** in the Navbar and clicking **Desk Head Sign & Dispatch** to trigger the **Gap Override Modal**).
   - Once dispatched, click **Download Pre-Auth Docket (PDF)** to inspect the stitched multi-page PDF package with Hospital Cover Sheet and SHA-256 digital seal.
   - Click the **DPDP Audit Trail** tab to inspect the append-only statutory ledger.
3. **Journey B — Dengue Fever 24-Hour Recency Cutoff (`/claims/claim-2/docs`)**:
   - Observe the deterministic `STALE` gap flag on the 30-hour-old Platelet Count report (`maxAgeHours: 24`).
4. **Scope Inheritance Rules Matrix (`/admin/rules`)**:
   - Test the live **WYSIWYG Checklist Simulator** across `P1 (Payer + Procedure) > P2 (Payer) > P3 (Procedure) > P4 (Global)`.
5. **TPA Query Inbox (`/queries`)**:
   - Inspect the urgency-sorted query ticket and AI-assisted reply drafter.
6. **Doctor Mobile Sign-Off (`/doctor/sign/demo-token`)**:
   - Enter PIN **`4829`** to digitally sign the surgical justification note.

---

## 5. Automated Verification Commands

```bash
# 1. Run 58 Deterministic Unit Tests (Vitest, <1 second)
npm test

# 2. Run 7 End-to-End Browser Tests (Playwright Chromium)
npm run test:e2e

# 3. Verify Production Build & Type Safety
npm run build
```
