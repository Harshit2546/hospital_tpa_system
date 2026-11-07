# Project Progress & Active State

## Current Status: Functional Core & UI Complete · Testing & Enhancements Active

### What Was Completed
1. **Deterministic Rules & Gap Engine**:
   - 4-tier scope inheritance resolver (`src/engine/rules.ts`)
   - Gap computation checking `minCount`, `maxAgeHours` recency, and `patientMismatch` (`src/engine/gaps.ts`)
   - 36/36 unit tests passing in Vitest (`npm test`) in <400ms.
2. **Security & Guardrail Engines**:
   - Zero-LLM server dispatch gatekeeper + SHA-256 `RuleSnapshot` freezing (`src/engine/dispatch.ts`)
   - Single-use 24h doctor link token validation + 5-attempt PIN lockout (`src/lib/doctor-link.ts`)
   - Dual-clock telemetry for hospital delay vs payer latency (`src/lib/sla-clock.ts`)
   - Ingestion security: magic-byte inspection, 15MB size limit, SHA-256 deduplication (`src/lib/file-pipeline.ts`)
3. **UI / UX Architecture**:
   - Design tokens, Inter system typography, Sonner micro-toasts (`src/app/globals.css`, `layout.tsx`)
   - Operations Navbar with live IST clock and Executive/Desk Head role toggle (`src/components/Navbar.tsx`)
   - Screen 1: Claims Operations Hub with financial telemetry cards (`src/app/claims/page.tsx`)
   - Screen 2 & 3: Interactive Slotting Station with `@dnd-kit` drag-and-drop & pre-auth field verification (`src/components/SlottingStation.tsx`, `src/app/claims/[id]/docs/page.tsx`)
   - Screen 5: Urgency-sorted TPA Query Inbox with AI summary & auto-reply drafter (`src/app/queries/page.tsx`)
   - Screen 6: Scope Inheritance Rules Matrix with live WYSIWYG checklist simulator (`src/app/admin/rules/page.tsx`)
   - Screen 7: Doctor Mobile Approval portal with light PIN check (`src/app/doctor/sign/[token]/page.tsx`)
   - Feature: "Attention Needed" quick-filter to collapse confirmed files and focus on unconfirmed ones.
4. **Git Repository & Documentation**:
   - 16 clean atomic commits on branch `main`.
   - Comprehensive `README.md` with system design diagrams and test verification.

---

### Dead-Ends & Failures Encountered (And How They Were Solved)
1. **Google Fonts Build Failure in Sandbox**:
   - *Attempt*: `next/font/google` tried to fetch `Inter` from `fonts.googleapis.com` during `next build`.
   - *Failure*: Sandbox blocked outbound external font downloads, causing `getaddrinfo ENOTFOUND`.
   - *Fix*: Replaced `next/font/google` with local system font stack in `globals.css` (`font-sans antialiased`). Build succeeded with zero external network dependency.
2. **Zsh Glob Collision with Next.js Dynamic Routes**:
   - *Attempt*: `git add src/app/claims/[id]/docs/page.tsx`.
   - *Failure*: Zsh treated `[id]` as a globbing pattern and aborted.
   - *Fix*: Quoted dynamic route file paths: `git add "src/app/claims/[id]/docs/page.tsx"`.
3. **Prisma Seed Property Mismatch**:
   - *Attempt*: Seed script referenced `createdById` and `claimNumber`.
   - *Failure*: Schema defined `updatedById` and `claimNo`.
   - *Fix*: Aligned `prisma/seed.ts` with `prisma/schema.prisma` and excluded `prisma/` from Next.js web client tsconfig compiler.
4. **Confidence Calculation Boundary in Vitest**:
   - *Attempt*: Testing $0.75 - 0.84$ tier with 1 keyword match yielded $0.88$ (bulk-confirmable).
   - *Failure*: Asserted $<0.85$ on $0.88$.
   - *Fix*: Tuned test fixture to 2/3 keyword matches ($0.67$) at $0.82$ model confidence yielding exact $0.76$ review boundary.

---

### Open Loops & Immediate Next Tasks
- [ ] **Document Upload Dropzone**: Add a visible file picker & drag-and-drop upload zone above the Unsorted Tray in `SlottingStation.tsx` to accept real local files (`.pdf`, `.png`, `.jpg`) through the `file-pipeline.ts` security checks.
- [ ] **Playwright E2E Test Suite**: Implement end-to-end browser tests verifying login $\rightarrow$ slotting drag $\rightarrow$ gap clearing $\rightarrow$ dispatch.
- [ ] **Remote Push**: Connect repository to remote GitHub URL (`git remote add origin <URL> && git push -u origin main`).
