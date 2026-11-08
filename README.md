# Autonomous Document Checklist & Cashless Claims OS

> **Hospital Client Scenario**: Company A — 180-bed multispeciality hospital, Nashik, Maharashtra (520 staff, 9-person insurance operations desk).  
> **Core Premise**: Eliminating financial leakage in cashless hospital claims caused by missing documents, missed payer deadlines, and communication friction. Deterministic rules gate the AI; AI only suggests, humans confirm, and nothing is dispatched to a TPA automatically.

[![Tests](https://img.shields.io/badge/Vitest-58%2F58%20Passed-brightgreen)](https://github.com/Harshit2546/hospital_tpa_system)
[![E2E Tests](https://img.shields.io/badge/Playwright-7%2F7%20Passed-brightgreen)](https://github.com/Harshit2546/hospital_tpa_system)
[![Docker](https://img.shields.io/badge/Docker-1--Command%20Compose-blue)](https://github.com/Harshit2546/hospital_tpa_system)
[![TypeScript](https://img.shields.io/badge/TypeScript-Strict-blue)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/Next.js-15.5-black)](https://nextjs.org/)
[![DPDP Act 2023](https://img.shields.io/badge/DPDP%20Act%202023-Compliant%20(India%20Hosting)-emerald)](https://github.com/Harshit2546/hospital_tpa_system)

---

## 1. Problem Statement & Measurable Financial Impact

Hospitals process hundreds of cashless claims monthly across 20+ TPAs and private insurers. Missing a single mandatory document or exceeding a response window leads to severe deductions and working capital lockup:
* **Avoidable Deductions (Missing Docs)**: ₹66.3 Cr billed $\times$ 0.8% leakage = **₹53.04 Lakhs/year**.
* **Query Chasing Waste**: 2,340 queries/year $\times$ 1.5h wasted chasing doctors/TPAs = **₹10.53 Lakhs/year**.
* **Total Measurable Leakage**: **₹63.57 Lakhs annually**.
* **Discharge Approval Turnaround**: Reduced from an average 4.5 hours to **under 2.5 hours**.

---

## 2. 1-Command Reviewer Quickstart (Docker)

The system is fully containerized with automated PostgreSQL schema migrations and clinical data seeding on startup. **Zero external cloud keys or cloud databases are required for evaluation.**

```bash
# 1. Clone repository
git clone https://github.com/Harshit2546/hospital_tpa_system.git
cd hospital_tpa_system

# 2. Launch full stack (PostgreSQL 16 + Next.js 15)
docker compose up --build
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser once container logs report `Ready in ...ms`.

> **Zero State Drift**: PostgreSQL data (`pgdata`) and uploaded document binaries (`docdata`) are co-located in shared Docker volumes. Stopping containers (`docker compose down`) preserves data. To completely wipe state and re-seed from scratch, run `docker compose down -v`.

---

## 3. Core System Architecture

```
┌────────────────────────────────────────────────────────────────────────┐
│                        PRESENTATION LAYER                              │
│   Next.js 15 (App Router, React 19) + Tailwind CSS + Lucide Icons      │
│   • Desk Executive & Head: Tactile Slotting Station (@dnd-kit)         │
│   • In-App PDF Previewer Modal: Authentic %PDF-1.4 internal streaming  │
│   • Doctor Mobile: PIN-authenticated 44px+ touch authorization portal  │
│   • DPDP Audit Trail: Chronological immutable compliance ledger        │
└───────────────────────────────────┬────────────────────────────────────┘
                                    │ Encrypted HTTP-only Cookies (iron-session)
                                    ▼
┌────────────────────────────────────────────────────────────────────────┐
│                    APPLICATION & CORE LOGIC LAYER                      │
│   Next.js Server Actions & Route Handlers + TypeScript Strict          │
│   • Deterministic Rules Resolver: 4-tier scope inheritance (P1 > P4)   │
│   • Zero-LLM Gatekeeper: Evaluates gaps, 24h recency, patient mismatch │
│   • Server-Side RBAC Guard: requireAuth() enforces approval delegation │
│   • Concurrency Engine: 15-min soft lease + version fencing (HTTP 409) │
│   • Dual-Clock Telemetry: Hospital turnaround vs. Payer delay          │
└──────────────┬────────────────────┬────────────────────┬───────────────┘
               │                    │                    │
┌──────────────▼─────┐ ┌────────────▼─────┐ ┌────────────▼──────────────┐
│  DATABASE & AUDIT  │ │ STORAGE ADAPTER  │ │ MULTIMODAL PERCEPTION     │
│  PostgreSQL 16     │ │ Local Volume & S3│ │ OpenAI Protocol Client    │
│  Prisma ORM        │ │ • magic-byte chk │ │ • Local vLLM / Ollama     │
│  DPDP Audit Ledger │ │ • sha256 dedup   │ │ • Cloud Vision (Gemini)   │
│  RuleSnapshot Seal │ │ • PDF docket     │ │ • Lexical keyword fallback│
└────────────────────┘ └──────────────────┘ └───────────────────────────┘
```

---

## 4. Completed Backend Production Phases

| Phase | Description | Architecture Record |
| :--- | :--- | :---: |
| **Phase 1: Unified Storage Adapter & Volume Sync** | Abstracted `StorageProvider` interface (`src/lib/storage/index.ts`) supporting local volume mounts (`docdata`) and AWS S3 Mumbai (`ap-south-1`). Co-located Docker volumes eliminate database-storage drift without cloud credentials. | [ADR 0007](docs/adr/0007-storage-adapter-and-docker-volume-synchronization.md) |
| **Phase 2: Universal Multimodal Vision AI** | Universal OpenAI Chat Completions protocol client (`src/lib/ai/client.ts`) compatible with local offline vLLMs (Ollama, vLLM, LiteLLM) and cloud vision endpoints. Features fail-safe deterministic clinical keyword fallback and composite confidence scoring. | [ADR 0008](docs/adr/0008-universal-openai-protocol-for-multimodal-perception.md) |
| **Phase 3: Server-Side RBAC & Session Management** | AES-256-GCM encrypted HTTP-only session cookies via `iron-session` v8. Server-side `requireAuth` guard on Server Actions. Desk Head exclusive authorization for pre-auth dispatch and interactive Gap Override Modal. | [ADR 0009](docs/adr/0009-server-side-rbac-and-encrypted-session-management.md) |
| **Phase 4: Consolidated Pre-Auth PDF Docket Stitcher** | `pdf-lib` assembly engine (`src/engine/stitching/docket-stitcher.ts`) compiling Page 1 clinical cover sheet with hospital letterhead, patient particulars, digital seal, and sequential in-order document merging. Delivered via `/api/claims/[id]/docket`. | [ADR 0010](docs/adr/0010-consolidated-preauth-pdf-docket-stitcher.md) |
| **Phase 5: Append-Only Audit Logging & DPDP Act Compliance** | Tamper-proof audit logging engine (`src/lib/audit/logger.ts`) capturing actor identity, role, timestamp in IST, action verbs (`VIEW_DOC`, `UPLOAD_DOC`, `OVERRIDE`, `DISPATCH`, `DOWNLOAD_DOCKET`), IP address, and before/after diffs with interactive UI timeline tab. | [ADR 0011](docs/adr/0011-append-only-audit-logging-and-dpdp-compliance.md) |
| **Phase 6: Playwright End-to-End Browser QA Suite** | Automated headless Chromium integration suite (`tests/e2e/`) verifying tactile slotting, in-app PDF preview, Zero-LLM gatekeeper HTTP 422 gap blocks, Desk Head emergency overrides with SHA-256 seal, PDF docket streaming, and doctor PIN sign-off. | [ADR 0012](docs/adr/0012-two-tier-testing-strategy-vitest-and-playwright.md) |

---

## 5. Reviewer Personas & Demo Credentials

Switch between operational roles directly from the role badge in the top navigation bar or authenticate with these demo personas:

| Role | Persona Name | Email / Identifier | Purpose |
| :--- | :--- | :--- | :--- |
| **Insurance Desk Executive** | Pooja Kulkarni | `pooja.executive@hospital.com` | Day-to-day document slotting, dropzone uploads, and field confirmation. Pre-auth dispatch is restricted. |
| **Insurance Desk Head** | Ramesh Iyer | `ramesh.head@hospital.com` | Holds exclusive legal sign-off delegation: gap overrides and final pre-auth dispatch. |
| **Treating Surgeon** | Dr. A. K. Singh | PIN: `4491` | Single-use mobile pre-auth authorization portal. |

---

## 6. Key Reviewer Walkthrough Journeys

### Journey A: Benchmark Claim 1 — Laparoscopic Cholecystectomy (Star Health)
- **URL**: [http://localhost:3000/claims/clm-001/docs](http://localhost:3000/claims/clm-001/docs)
- **Clinical Scenario**: Planned cholecystectomy for acute cholecystitis.
- **Workflow to Test**:
  1. Inspect the **Unsorted Documents Tray** on the left.
  2. Click any document name (e.g., `usg_abdomen_pelvis.pdf`) to open the **In-App PDF Previewer** modal and review OCR provenance.
  3. Drag `usg_abdomen_pelvis.pdf` and drop it onto the **Ultrasound Abdomen & Pelvis** slot.
  4. Notice the **Deterministic Gap Indicator** immediately changes from Amber to Green.
  5. Drag government ID to the ID proof slot and confirm pre-auth fields.
  6. Switch active persona in Navbar to **Desk Head (Ramesh Iyer)** and click **Desk Head Sign & Dispatch**.
  7. Witness the Zero-LLM Gatekeeper freeze the `RuleSnapshot` with SHA-256 verification and initiate the IRDAI 60-min SLA timer.
  8. Click **Download Pre-Auth Docket (PDF)** to open and inspect the compiled multi-page submission package with clinical cover sheet and digital seal.
  9. Click the **DPDP Audit Trail** tab to observe the immutable chronological ledger of all uploads, views, and dispatches.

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
  2. Access the **Mobile Doctor Link**: [http://localhost:3000/doctor/sign/tok-dr-singh-9921](http://localhost:3000/doctor/sign/tok-dr-singh-9921).
  3. Enter doctor PIN `4491`.
  4. Digitally authorize the clinical summary. The pre-auth bundle unlocks immediately.

### Journey D: Scope Inheritance Rules Matrix
- **URL**: [http://localhost:3000/admin/rules](http://localhost:3000/admin/rules)
- **Workflow to Test**:
  1. Review the 4-tier inheritance hierarchy: P1 (Payer + Procedure) > P2 (Payer) > P3 (Procedure) > P4 (Global).
  2. Test the **WYSIWYG Checklist Simulator** on the right side: change Payer and Procedure dropdowns to observe dynamic requirement recalculations in real time.

---

## 7. Running the Automated Test Suites

The codebase is protected by a strict two-tier testing architecture (Unit + E2E):

### Tier 1: Deterministic Engine & Security Unit Tests (Vitest)
Executes all 58 deterministic unit tests in under 800ms:
```bash
npm test
```

#### Unit Test Highlights (58/58 Passing across 11 Suites):
* `src/engine/__tests__/rules-and-gaps.test.ts`: Inheritance resolution, `NOT_REQUIRED` override removal, recency windows (`maxAgeHours`), and patient mismatches.
* `src/engine/__tests__/confidence-and-concurrency.test.ts`: Lexical keyword matches, confidence boundary checks ($0.74$ vs $0.76$ vs $0.85$), and 15-minute lease expiry.
* `src/engine/__tests__/dispatch.test.ts`: Role authorization (403 for non-approvers), mandatory gap gatekeeper (422), Desk Head override hatch, and SHA-256 hash generation.
* `src/lib/__tests__/doctor-link.test.ts`: 24-hour expiration, single-use enforcement, and 5-attempt brute-force lockout.
* `src/lib/__tests__/sla-clock.test.ts`: Dual-clock telemetry, hospital delay vs payer latency, and urgency bands.
* `src/lib/__tests__/file-pipeline.test.ts`: Magic-byte spoofing rejection (415), size limit cap (413), duplicate SHA-256 rejection (409), and encrypted PDF detection.
* `src/lib/storage/__tests__/storage.test.ts`: Unified Storage Adapter put/get operations, metadata sidecar preservation, and safe key sanitization.
* `src/engine/extraction/__tests__/vision-extractor.test.ts`: Universal multimodal vision extraction, ultrasound classification, Aadhaar verification, and offline fallback.
* `src/lib/auth/__tests__/rbac.test.ts`: AES-256-GCM cookie sealing, Executive HTTP 403 block, Desk Head override privileges, and optimistic concurrency version fencing.
* `src/engine/stitching/__tests__/docket-stitcher.test.ts`: Pre-auth PDF docket compilation, cover sheet generation, page count accuracy, and SHA-256 checksums.
* `src/lib/audit/__tests__/audit-logger.test.ts`: Immutable audit entry creation, claim trail filtering, and DPDP Act compliance dimensions.

### Tier 2: Real Browser End-to-End Automation (Playwright)
Executes 7 complete browser journeys in headless Chromium in ~11s:
```bash
npm run test:e2e
```

#### E2E Test Highlights (7/7 Passing across 5 Specs):
* `tests/e2e/claims-hub.spec.ts`: Operational hub rendering, financial telemetry (₹1,36,000 prevented), DPDP India hosting badge, and status filter tabs.
* `tests/e2e/journey-a-cholecystectomy.spec.ts`: In-app clinical PDF preview modal with OCR provenance, Executive HTTP 403 block, Navbar persona switch to Desk Head (Ramesh Iyer), Zero-LLM gatekeeper HTTP 422 block, Desk Head emergency gap override with clinical justification, `RuleSnapshot` SHA-256 freeze, pre-auth docket PDF download (`%PDF-1.4`), and DPDP audit trail inspection.
* `tests/e2e/journey-b-dengue-recency.spec.ts`: Dengue admission enforcing strict $<24$h recency cutoff on platelet count reports (`maxAgeHours: 24`).
* `tests/e2e/journey-c-doctor-mobile.spec.ts`: Treating physician portal with single-use token, 4-digit PIN authentication, brute-force security lockouts, and digital diagnosis sign-off.
* `tests/e2e/admin-and-query.spec.ts`: 4-tier scope inheritance matrix simulator and TPA query inbox SLA countdown with auto-reply drafter.

---

## 8. Index of Architecture Decision Records (ADRs)

| ADR | Title | Decision Summary |
| :--- | :--- | :--- |
| **[ADR 0001](docs/adr/0001-stack-selection-nextjs-vs-springboot.md)** | Stack Selection: Unified Next.js 15 vs. Spring Boot | Selected Next.js 15 (App Router, TypeScript, Prisma) for shared in-memory rule engine and low memory overhead for a 9-person desk. |
| **[ADR 0002](docs/adr/0002-deterministic-gap-engine-and-rulesnapshot-immutability.md)** | Deterministic Gap Engine & RuleSnapshot Immutability | Pure TypeScript Zero-LLM Gatekeeper with SHA-256 frozen snapshots at dispatch. |
| **[ADR 0003](docs/adr/0003-concurrency-lease-and-version-fencing.md)** | Concurrency Lease & Version Fencing | 15-minute soft lease with 60s heartbeat + atomic version fencing returning HTTP 409 on collision. |
| **[ADR 0004](docs/adr/0004-doctor-mobile-token-security-model.md)** | Doctor Mobile Token Security Model | Single-use 24h HMAC-SHA256 tokens with 5-attempt PIN brute-force lockout. |
| **[ADR 0005](docs/adr/0005-hybrid-confidence-scoring-formula.md)** | Hybrid Confidence Scoring Formula | Two-factor formula: $0.6 \times \text{model} + 0.4 \times \text{lexical}$ with strict tier thresholds. |
| **[ADR 0006](docs/adr/0006-in-app-pdf-preview-and-document-serving.md)** | In-App PDF Preview & Internal Streaming | Local Blob URLs and internal route streaming; zero external PDF viewer SaaS exposure. |
| **[ADR 0007](docs/adr/0007-storage-adapter-and-docker-volume-synchronization.md)** | Storage Adapter & Docker Volume Synchronization | Co-located `pgdata` and `docdata` Docker volumes eliminating state drift without AWS credentials. |
| **[ADR 0008](docs/adr/0008-universal-openai-protocol-for-multimodal-perception.md)** | Universal OpenAI Protocol for Multimodal Perception | Standardized on `/v1/chat/completions` for local vLLM, Ollama, and cloud vision with deterministic fallback. |
| **[ADR 0009](docs/adr/0009-server-side-rbac-and-encrypted-session-management.md)** | Server-Side RBAC & Encrypted Session Management | AES-256-GCM cookies (`iron-session`), `requireAuth` guard, and Desk Head exclusive pre-auth dispatch. |
| **[ADR 0010](docs/adr/0010-consolidated-preauth-pdf-docket-stitcher.md)** | Consolidated Pre-Auth PDF Docket Assembly Engine | `pdf-lib` automated docket merging with clinical cover sheet, hospital letterhead, and SHA-256 digital seal. |
| **[ADR 0011](docs/adr/0011-append-only-audit-logging-and-dpdp-compliance.md)** | Append-Only Audit Logging & DPDP Act Compliance Engine | Tamper-proof audit logging of all PHI access, uploads, overrides, and dispatches with interactive timeline tab. |
| **[ADR 0012](docs/adr/0012-two-tier-testing-strategy-vitest-and-playwright.md)** | Two-Tier Testing Strategy: Vitest & Playwright | Sub-second deterministic unit tests (58/58) combined with automated browser E2E user journeys (7/7). |

---

## 9. Verification Commands

```bash
# Run unit test suite (58 tests in <800ms)
npm test

# Run browser E2E test suite (7 tests in ~11s)
npm run test:e2e

# Verify production compilation & type safety
npm run build

# Start production server
npm start
```
