# 12. Two-Tier Testing Strategy: Deterministic Unit (Vitest) & Browser E2E (Playwright)

Date: 2026-11-09  
Status: Accepted

## Context
Hospital insurance operations require absolute software reliability. A single software bug in document gating can trigger:
1. **Financial Penalties**: Cashless denial or severe deductions due to missing mandatory scans or outdated lab reports ($>24$h recency cutoff).
2. **Statutory Non-Compliance**: Breaches of India's DPDP Act 2023 or IRDAI 60-minute cashless turnaround mandates.
3. **Unauthorized Dispatches**: Desk executives bypassing desk head sign-off delegation or clinical override justifications.

To ensure both algorithmic correctness and real-world browser execution without sacrificing developer velocity, we required an explicit, isolated two-tier testing architecture.

## Decision
We established a strict **Two-Tier Testing Strategy**:

### Tier 1: Deterministic Engine & Security Unit Tests (Vitest)
- **Runner**: `vitest run` (`npm test`) configured in `vitest.config.ts`.
- **Scope**: Strictly isolated to `src/**/__tests__/**/*.test.ts`. Excludes browser tests.
- **Performance**: 58/58 tests execute in **$<800ms** across 11 test suites.
- **Coverage**:
  - Scope inheritance rules resolver (P1 > P2 > P3 > P4) and `NOT_REQUIRED` overrides (`src/engine/__tests__/rules-and-gaps.test.ts`).
  - Lexical keyword extraction, composite confidence scoring, and 15-minute lease expiry (`src/engine/__tests__/confidence-and-concurrency.test.ts`).
  - Zero-LLM gatekeeper dispatch evaluation, HTTP 422 gap blocks, and SHA-256 `RuleSnapshot` freezing (`src/engine/__tests__/dispatch.test.ts`).
  - Doctor mobile token HMAC-SHA256 hashing, 24-hour expiration, and 5-attempt brute-force lockout (`src/lib/__tests__/doctor-link.test.ts`).
  - Dual-clock telemetry: hospital turnaround vs. payer latency (`src/lib/__tests__/sla-clock.test.ts`).
  - File pipeline security: magic-byte validation (`%PDF-`, PNG, JPEG), 15MB size limits, and duplicate SHA-256 rejection (`src/lib/__tests__/file-pipeline.test.ts`).
  - Storage adapter abstraction: local volume mounts and AWS S3 Mumbai (`src/lib/storage/__tests__/storage.test.ts`).
  - Universal multimodal vision extractor with fail-safe deterministic keyword fallback (`src/engine/extraction/__tests__/vision-extractor.test.ts`).
  - Server-side RBAC guards and AES-256-GCM encrypted `iron-session` cookies (`src/lib/auth/__tests__/rbac.test.ts`).
  - Consolidated pre-auth PDF docket stitching with WinAnsi sanitization (`src/engine/stitching/__tests__/docket-stitcher.test.ts`).
  - Append-only immutable DPDP Act 2023 audit ledger (`src/lib/audit/__tests__/audit-logger.test.ts`).

### Tier 2: Real Browser End-to-End Automation (Playwright)
- **Runner**: `playwright test` (`npm run test:e2e`) configured in `playwright.config.ts`.
- **Scope**: Strictly isolated to `tests/e2e/**/*.spec.ts`.
- **Runtime**: Automatically orchestrates local Next.js server via `webServer` (`npm run dev`) and executes tests sequentially in headless Chromium.
- **Performance**: 7/7 comprehensive user journeys pass in **$<12s**.
- **Coverage**:
  - `claims-hub.spec.ts`: Screen 1 layout, financial telemetry (₹1,36,000 prevented), DPDP statutory status badge, and status filter tabs.
  - `journey-a-cholecystectomy.spec.ts`: In-app clinical PDF preview modal with OCR provenance, Executive HTTP 403 block, Navbar persona switch to Desk Head (Ramesh Iyer), Zero-LLM gatekeeper HTTP 422 block, Desk Head emergency gap override with clinical justification, `RuleSnapshot` SHA-256 freeze, pre-auth docket PDF download (`%PDF-1.4`), and DPDP audit trail inspection.
  - `journey-b-dengue-recency.spec.ts`: Dengue admission enforcing strict $<24$h recency cutoff on platelet count reports (`maxAgeHours: 24`).
  - `journey-c-doctor-mobile.spec.ts`: Treating physician portal with single-use token, 4-digit PIN authentication, brute-force security lockouts, and digital diagnosis sign-off.
  - `admin-and-query.spec.ts`: 4-tier scope inheritance matrix simulator and TPA query inbox SLA countdown with auto-reply drafter.

## Consequences

### Positive
- **Complete Test Pyramid**: Algorithmic core is protected by sub-second unit tests; critical hospital journeys and compliance boundaries are verified in real headless browsers.
- **Zero Cross-Contamination**: Vitest ignores `tests/e2e/`, and Playwright runs with a dedicated config and web server.
- **Regression Immunity**: Any accidental change to session cookies, role permissions, PDF encoding, or gap calculations immediately breaks one of the test tiers.

### Negative / Trade-offs
- Playwright requires local port binding and the Chromium browser binary download (~190MB), requiring network access during initial development installation.
