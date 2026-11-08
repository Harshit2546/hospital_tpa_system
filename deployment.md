# Cashless Claims OS — Deployment & Reviewer Evaluation Guide

> Autonomous Document Checklist & Cashless Claims Management Operating System for Company A (180-Bed Hospital, Nashik, India).

---

## 1. Quickstart: 1-Command Docker Deployment (Recommended)

The system is fully containerized with automated database schema push and clinical data seeding on startup. **Zero external cloud keys or cloud databases are required for evaluation.**

### Prerequisites
- Docker Engine 24+ and Docker Compose v2.

### Step 1: Clone & Launch
```bash
git clone https://github.com/Harshit2546/hospital_tpa_system.git
cd hospital_tpa_system
docker compose up --build
```

### Step 2: Open in Browser
Once the container logs show `Ready in ...ms`, navigate to:
**[http://localhost:3000](http://localhost:3000)**

> **Zero State Drift**: PostgreSQL data (`pgdata`) and uploaded document binaries (`docdata`) are co-located in shared Docker volumes. Stopping containers (`docker compose down`) preserves data. To completely wipe state and re-seed from scratch, run `docker compose down -v`.

---

## 2. Bare-Metal Local Execution (Alternative)

If evaluating natively on macOS / Linux / Windows without Docker:

### Prerequisites
- Node.js 18.18+ or 20+
- npm 9+
- (Optional) Local PostgreSQL instance

### Step 1: Install Dependencies
```bash
npm install
```

### Step 2: Configure Environment
Copy the example environment file:
```bash
cp .env.example .env.local
```
*(If no PostgreSQL URL is provided, the system operates seamlessly with in-memory clinical fallback data and displays a non-intrusive offline status banner).*

### Step 3: Run the Development Server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

## 3. Environment Variables Reference

| Variable | Description | Default | Required for Review |
| :--- | :--- | :--- | :--- |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://tpa_admin:tpa_secure_pass_2026@localhost:5432/tpa_claims_db` | No (in-memory fallback active) |
| `STORAGE_DRIVER` | Document storage adapter: `local` or `s3` | `local` | No (`local` creates zero cloud friction) |
| `LOCAL_STORAGE_DIR` | Local filesystem path for stored PDFs | `./storage/documents` | No |
| `SESSION_PASSWORD` | Cryptographic secret for iron-session (AES-256-GCM) | `complex_hospital_tpa_secret_passphrase_at_least_32_chars_2026` | No |
| `AI_BASE_URL` | OpenAI-compatible endpoint for local/cloud LLM | `https://generativelanguage.googleapis.com/v1beta/openai/` | No (deterministic fallback active) |
| `AI_API_KEY` | Bearer token / API key for vision perception | *(Empty)* | No |
| `AI_MODEL` | Target vision model name | `gemini-2.5-flash` | No |
| `AWS_REGION` | AWS S3 Region for production archival | `ap-south-1` (Mumbai) | No (Production only) |
| `AWS_BUCKET_NAME` | S3 bucket name for production storage | *(Empty)* | No (Production only) |

---

## 4. Reviewer Personas & Demo Credentials

Switch between operational roles directly from the role badge in the top navigation bar or authenticate with these demo personas:

| Role | Persona Name | Email / Identifier | Purpose |
| :--- | :--- | :--- | :--- |
| **Insurance Desk Executive** | Pooja Kulkarni | `pooja.executive@hospital.com` | Day-to-day document slotting, dropzone uploads, and gap resolution. |
| **Insurance Desk Head** | Ramesh Iyer | `ramesh.head@hospital.com` | Payer escalation, SLA tracking, and audit log inspection. |
| **Treating Surgeon** | Dr. A. K. Singh | PIN: `4491` | High-security, single-use mobile pre-auth authorization. |

---

## 5. Key Reviewer Walkthrough Journeys

### Journey A: Benchmark Claim 1 — Laparoscopic Cholecystectomy (Star Health)
- **URL**: [http://localhost:3000/claims/clm-001/docs](http://localhost:3000/claims/clm-001/docs)
- **Clinical Scenario**: Planned cholecystectomy for acute cholecystitis.
- **Workflow to Test**:
  1. Inspect the **Unsorted Documents Tray** on the left.
  2. Click any document name (e.g., `usg_abdomen_pelvis.pdf`) to open the **In-App PDF Previewer** modal and review OCR provenance.
  3. Drag `usg_abdomen_pelvis.pdf` and drop it onto the **Ultrasound Abdomen & Pelvis** slot.
  4. Notice the **Deterministic Gap Indicator** immediately changes from Amber to Green.
  5. Drag government ID to the ID proof slot and confirm pre-auth fields.
  6. Click **Confirm & Lock Dispatch** — witness the Zero-LLM Gatekeeper freeze the `RuleSnapshot` with SHA-256 verification.
  7. Click **Download Pre-Auth Docket (PDF)** to open and inspect the compiled multi-page submission package with clinical cover sheet and digital seal.
  8. Switch to the **DPDP Audit Trail** tab to observe the immutable chronological ledger of all uploads, views, and dispatches.

### Journey B: Benchmark Claim 2 — Dengue Fever Recency Cutoff (HDFC ERGO)
- **URL**: [http://localhost:3000/claims/clm-002/docs](http://localhost:3000/claims/clm-002/docs)
- **Clinical Scenario**: Medical admission for dengue with severe thrombocytopenia.
- **Workflow to Test**:
  1. Inspect the Platelet Count report dated 28 hours ago.
  2. Notice the gap engine triggers `RECENCY_EXCEEDED` (HDFC ERGO requires a platelet count $<24$ hours old before approving admission).
  3. Upload a fresh repeat lab report using the **Drag-and-Drop Upload Dropzone**.
  4. Slot the fresh report to satisfy the 24-hour recency requirement.

### Journey C: Benchmark Claim 3 — Total Knee Replacement & Doctor Sign-Off
- **URL**: [http://localhost:3000/claims/clm-003/docs](http://localhost:3000/claims/clm-003/docs)
- **Clinical Scenario**: Orthopedic surgery requiring implant barcode sticker and treating surgeon sign-off.
- **Workflow to Test**:
  1. Slot the implant sticker and surgical notes.
  2. Notice the requirement for treating doctor authorization.
  3. Access the **Mobile Doctor Link**: [http://localhost:3000/doctor/sign/tok-dr-singh-9921](http://localhost:3000/doctor/sign/tok-dr-singh-9921).
  4. Enter doctor PIN `4491`.
  5. Digitally authorize the clinical summary. The pre-auth bundle unlocks immediately.

### Journey D: Scope Inheritance Rules Matrix
- **URL**: [http://localhost:3000/admin/rules](http://localhost:3000/admin/rules)
- **Workflow to Test**:
  1. Review the 4-tier inheritance hierarchy: P1 (Payer + Procedure) > P2 (Payer) > P3 (Procedure) > P4 (Global).
  2. Test the **WYSIWYG Checklist Simulator** on the right side: change Payer and Procedure dropdowns to observe dynamic requirement recalculations in real time.

---

## 6. Test Suite & Verification

### Run Automated Unit Tests (Vitest)
Execute all 58 deterministic unit tests (rules engine, gap detection, SLA dual-clock, doctor link security, file pipeline magic-bytes, storage adapter, multimodal vision extractor, server-side RBAC session management, pre-auth docket stitcher, and DPDP audit logging):
```bash
npm test
```
*Expected Result*: **11 test suites passed, 58 tests passed in <1s**.

### Run Automated End-to-End Browser Tests (Playwright)
Execute the full browser journey suite in headless Chromium (tests automatic Next.js server boot, in-app PDF preview modal, Desk Head gap override with clinical justification, pre-auth docket PDF download, DPDP audit trail, doctor mobile PIN verification, and scope inheritance simulation):
```bash
npm run test:e2e
```
*Expected Result*: **5 test suites passed, 7/7 tests passed in ~11s**.

### Verify Production Build
```bash
npm run build
```
*Expected Result*: Zero TypeScript errors, zero lint warnings, all routes successfully statically optimized or server-rendered.

---

## 7. Compliance & Production Readiness

- **DPDP Act 2023 Compliance**: In production, all document storage targets AWS Mumbai (`ap-south-1`). Document access uses signed URLs with 15-minute expirations.
- **Audit Immutability**: All dispatches generate a frozen, SHA-256 digested `RuleSnapshot` preserving exact checklist requirements at the moment of submission.
- **Zero-LLM Gatekeeper**: Generative AI models are strictly restricted to perception (transcription and keyword spotting). Pre-auth dispatch gating is 100% deterministic TypeScript (HTTP 422 on missing documents).
