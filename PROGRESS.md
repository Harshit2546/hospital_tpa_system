# Project Progress & Active State

## Current Status: Core OS Built, Multimodal Perception, Server-Side RBAC, Pre-Auth Docket Stitcher & DPDP Audit Engine Integrated, Tested (58/58) & Containerized · Synced to GitHub

### 1. What Was Completed in This Session
- **Full-Stack Architecture Selection**: Unified Next.js 15 (App Router, React 19, TypeScript, Prisma, Tailwind CSS, Vitest) chosen over Spring Boot + React for 9-person desk scale, shared in-memory rule engine, and DPDP India hosting simplicity.
- **Deterministic Rules & Gap Engine**:
  - 4-tier scope inheritance resolver (`src/engine/rules.ts`): P1 (Payer+Procedure) > P2 (Payer) > P3 (Procedure) > P4 (Global) with NOT_REQUIRED overrides.
  - Deterministic gap engine (`src/engine/gaps.ts`): checks cardinality (`minCount`), recency windows (`maxAgeHours`, e.g. Dengue 24h platelet cutoff), and flags `PATIENT_MISMATCH`.
  - 58/58 unit tests passing in Vitest (`npm test`) in <880ms across 11 test suites.
- **Security, Concurrency & Guardrail Engines**:
  - Zero-LLM server dispatch gatekeeper + SHA-256 `RuleSnapshot` freezing (`src/engine/dispatch.ts`).
  - 15-minute soft lease with 60s heartbeat paired with optimistic version fencing tokens (`UPDATE ... WHERE version=?` -> HTTP 409) (`src/lib/concurrency.ts`).
  - Single-use 24h doctor link token validation + 5-attempt PIN brute-force lockout (`src/lib/doctor-link.ts`).
  - Dual-clock telemetry for hospital delay vs payer latency with Green/Amber/Red urgency tiers (`src/lib/sla-clock.ts`).
  - Ingestion security: magic-byte inspection (%PDF-, \x89PNG, \xFF\xD8\xFF), 15MB size limit, SHA-256 duplicate deduplication (`src/lib/file-pipeline.ts`).
  - Next.js 15 Server Action for document upload ingestion (`src/app/actions/documents.ts`).
  - Dynamic binary clinical PDF route handler generating authentic `%PDF-1.4` streams (`src/app/api/documents/[id]/view/route.ts`).
  - Full-stack Docker containerization (`Dockerfile`, `docker-compose.yml`, `docker-entrypoint.sh`, `.dockerignore`) orchestrating PostgreSQL 16 and Next.js 15.
  - PostgreSQL repository layer (`src/lib/db/claims.ts`) & database connectivity check (`src/app/actions/db-status.ts`) with silent live mode and explicit offline warning banner in `Navbar.tsx`.
  - Unified Storage Adapter (`src/lib/storage/index.ts`) supporting zero-credential local Docker volumes (`docdata`) and production AWS S3 (`ap-south-1`).
  - Elimination of state drift via co-located Docker volumes (`pgdata` + `docdata`) sharing simultaneous create/destroy lifecycles.
- **Universal Multimodal Perception & AI Extraction**:
  - Universal OpenAI protocol client (`src/lib/ai/client.ts`) compatible with local vLLM, Ollama, LiteLLM, or cloud vision endpoints (Gemini, OpenAI, Groq) via standard `AI_BASE_URL`, `AI_API_KEY`, and `AI_MODEL`.
  - Hybrid clinical vision extractor (`src/engine/extraction/vision-extractor.ts`) executing multimodal analysis with automatic deterministic keyword fallback and composite confidence scoring.
  - Real-time document ingestion integration in `src/app/actions/documents.ts`.
  - Comprehensive unit test suite (`src/engine/extraction/__tests__/vision-extractor.test.ts`).
- **Phase 3: Server-Side RBAC & Encrypted Session Management**:
  - Encrypted HTTP-only cookies via `iron-session` v8 with AES-256-GCM encryption (`src/lib/auth/session.ts`).
  - Server-side RBAC guard (`src/lib/auth/rbac.ts`): centralized `requireAuth` checking role permissions and approval capabilities.
  - Persona switching Server Action (`src/app/actions/auth.ts`): seamlessly switches between Pooja Kulkarni (Executive) and Ramesh Iyer (Desk Head), cryptographically re-sealing cookies.
  - Desk Head Exclusive Server Actions (`src/app/actions/claims.ts`): `dispatchClaimAction` and `overrideGapAction` enforce `canApprove === true` and optimistic version fencing (HTTP 409).
  - RBAC protected document upload action (`src/app/actions/documents.ts`).
  - Interactive Desk Head Gap Override Modal in `src/app/claims/[id]/docs/page.tsx` prompting for clinical rationale ($\ge 10$ chars) and displaying frozen SHA-256 hash.
  - Unit test suite in `src/lib/auth/__tests__/rbac.test.ts` verifying tamper-proofing, role hierarchy, gap overrides, and version conflicts.
- **Phase 4: Consolidated Pre-Auth PDF Docket Stitcher & TPA Dispatch**:
  - Automated PDF assembly engine (`src/engine/stitching/docket-stitcher.ts`) compiling Page 1 cover sheet with hospital letterhead, patient particulars, digital seal, and sequential in-order page merging using `pdf-lib`.
  - Dedicated binary delivery endpoint (`src/app/api/claims/[id]/docket/route.ts`) streaming authentic pre-auth packages directly to operators and reviewers.
  - Wired into `dispatchClaimAction` (`src/app/actions/claims.ts`) to automatically stitch the docket upon Desk Head approval and initiate the IRDAI 60-min statutory countdown clock.
  - UI integration: Added "Download Pre-Auth Docket (PDF)" button in the claim workspace (`src/app/claims/[id]/docs/page.tsx`).
  - Comprehensive unit test suite (`src/engine/stitching/__tests__/docket-stitcher.test.ts`) verifying page compilation, cover sheet metadata, and SHA-256 checksums.
  - Architecture Decision Record: `docs/adr/0010-consolidated-preauth-pdf-docket-stitcher.md`.
- **Phase 5: Append-Only Audit Logging & DPDP Act 2023 Compliance**:
  - Immutable audit logging engine (`src/lib/audit/logger.ts`) mirroring the relational `model AuditLog` schema.
  - Captures operator identity, role, timestamp in IST, action verbs (`VIEW_DOC`, `UPLOAD_DOC`, `SLOT_DOC`, `OVERRIDE`, `DISPATCH`, `DOWNLOAD_DOCKET`), IP address, and before/after diffs.
  - Interceptors wired into `uploadDocumentAction`, `dispatchClaimAction`, `overrideGapAction`, `/api/documents/[id]/view`, and `/api/claims/[id]/docket`.
  - Interactive "DPDP Audit Trail" tab added to the claim detail workspace (`src/app/claims/[id]/docs/page.tsx`) rendering a chronological, color-coded regulatory ledger.
  - Comprehensive unit test suite (`src/lib/audit/__tests__/audit-logger.test.ts`) verifying tamper-proofing, claim filtering, and DPDP required dimensions.
  - Architecture Decision Record: `docs/adr/0011-append-only-audit-logging-and-dpdp-compliance.md`.
- **High-Density Clinical UI Screens**:
  - Installed skills: `ui-ux-designer`, `tailwind-design-system`, `react-modernization`.
  - Root layout, design tokens, Inter typography, Sonner micro-toasts (`src/app/globals.css`, `layout.tsx`).
  - Operations Navbar with live IST clock, database connectivity indicator, and server-synced Executive/Desk Head role toggle (`src/components/Navbar.tsx`).
  - Screen 1: Claims Operations Hub with financial telemetry cards (₹1,36,000 prevented) (`src/app/claims/page.tsx`).
  - Screen 2 & 3: Interactive Slotting Station with `@dnd-kit` drag-and-drop & pre-auth field verification (`src/components/SlottingStation.tsx`, `src/app/claims/[id]/docs/page.tsx`).
  - Feature: Visible Document Upload Dropzone & File Picker with real-time security validation and instant state addition.
  - Feature: Interactive Clickable File Titles & Clinical PDF Preview Modal (`DocumentPreviewModal`) with native iframe rendering, OCR provenance inspection, and new-tab launch controls.
  - Screen 5: Urgency-sorted TPA Query Inbox with AI summary & auto-reply drafter (`src/app/queries/page.tsx`).
  - Screen 6: Scope Inheritance Rules Matrix with live WYSIWYG checklist simulator (`src/app/admin/rules/page.tsx`).
  - Screen 7: Doctor Mobile Approval portal with light PIN check (`src/app/doctor/sign/[token]/page.tsx`).
  - Feature: "Attention Needed" quick-filter to collapse confirmed files and focus on unconfirmed ones after bulk-confirm.
- **Multi-Tier Memory & Documentation**:
  - Rules & Conventions: `.agent/rules.md` and `CLAUDE.md`.
  - Active Progress Tracker: `PROGRESS.md`.
  - Reviewer & Deployment Guide: `deployment.md`.
  - Architecture Decision Records: `docs/adr/0001` through `0011`.
  - Production `README.md` with system diagrams, benchmark cases, and test evidence.

---

### 2. Discarded Approaches & Dead-Ends (And Why)
1. **Spring Boot (Java) + React**:
   - *Discarded because*: Requires running JVM memory overhead (512MB-1GB idle) for a 9-person desk (22 claims/day), forces dual DTO/entity synchronization, and lacks unified in-memory rule sharing between server and browser admin previews.
2. **SQLite Database**:
   - *Discarded because*: Serverless filesystems on cloud hosts (Vercel) are ephemeral and read-only. Writes would be lost. Replaced by PostgreSQL (Mumbai region for DPDP Act 2023).
3. **External Google Fonts CDN in Next.js Build**:
   - *Discarded because*: `next/font/google` failed with `getaddrinfo ENOTFOUND` in isolated/offline build environments. Replaced with zero-dependency system font stack in `globals.css`.
4. **Three-Factor Confidence Token Probabilities**:
   - *Discarded because*: Commercial vision APIs do not consistently expose raw token log-probabilities. Replaced with an honest two-factor formula: $(0.6 \times \text{model\_conf}) + (0.4 \times \text{lexical\_keyword\_score})$.
5. **Vendor-Specific AI Client SDKs (Bespoke Adapters)**:
   - *Discarded because*: Vendor-specific SDKs (e.g., Bedrock, Vertex AI, Anthropic) cause dependency bloat and vendor lock-in. Replaced with the universal OpenAI Chat Completions protocol (`/v1/chat/completions`) supported across both local engines (Ollama, vLLM, LiteLLM) and cloud vision endpoints.
6. **Client-Side Role Storage (`localStorage` / React State)**:
   - *Discarded because*: Trivial to tamper with via DevTools, risking unauthorized pre-auth dispatches. Replaced with server-sealed AES-256-GCM cookies (`iron-session` v8) and server-side RBAC enforcement.
7. **Loose Multi-File Payer Dispatches**:
   - *Discarded because*: Submitting unmerged files to Indian TPAs leads to missing clinical attachments and frequent informational queries. Replaced with consolidated single-docket assembly via `pdf-lib`.
8. **Unlogged Clinical Data Access**:
   - *Discarded because*: Violates statutory obligations under India's DPDP Act 2023 Section 8. Replaced with an append-only, tamper-evident audit ledger capturing every PHI view, upload, override, and dispatch.

---

### 3. Open Loops & Immediate Next Tasks
- [x] **Phase 4: Consolidated Pre-Auth PDF Docket Stitcher & TPA Dispatch**: Built `docket-stitcher.ts`, `/api/claims/[id]/docket` route, and one-click download UI control.
- [x] **Phase 5: Append-Only Audit Logging & DPDP Act 2023 Compliance**: Built immutable `AuditLog` recorder (`src/lib/audit/logger.ts`), intercepted all user mutations/views, and surfaced an interactive "DPDP Audit Trail" drawer in the claim view.
- [ ] **Final Submission Polish**:
  - Harmonize `SESSION_PASSWORD` / `SESSION_SECRET` fallback in `src/lib/auth/session.ts`.
  - Rewrite root `README.md` with updated architecture diagrams, Docker 1-command startup, and 58/58 test evidence.
  - Tag git release `v1.0.0` and sync to remote.
