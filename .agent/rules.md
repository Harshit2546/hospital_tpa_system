# Repository Rules & Engineering Conventions

## Core Working Principle
- **Zero-Code-Without-Explanation**: Never write or edit code in any file without first explaining the exact purpose, line-by-line breakdown, and architectural justification to the user.

## Mandatory Architectural Guardrails
1. **Zero-LLM Gatekeeper**: Completeness = resolved mandatory rules minus confirmed documents. Deterministic TypeScript code decides dispatch readiness (HTTP 422 if gaps exist). AI only suggests; humans confirm; nothing is sent to a TPA automatically.
2. **DPDP Act 2023 Compliance**: Data residency strictly in India (`ap-south-1` Mumbai). No plaintext patient identifiers in public endpoints. Append-only audit logs.
3. **Server-Owned Time**: SLA deadlines are stored in UTC on the server and displayed in IST. The browser only renders `(due - now)`.
4. **Optimistic Concurrency & Leases**: 15-minute lease with 60s heartbeat for UX presence + atomic version increment fencing (`UPDATE ... WHERE id=? AND version=?`) returning HTTP 409 on stale collision.
5. **Zero-External-CDN Document Viewing**: Medical records and PDFs must be rendered using local Blob URLs or internal route handlers (`/api/documents/[id]/view`) with native browser iframe embedding. Never leak patient buffers or medical scans to third-party viewer SaaS or external CDNs.

## Build, Test & Lint Commands
- Run unit tests: `npm test` (Vitest, target: 100% passing)
- Run dev server: `npm run dev` (Port 3000 / 3001)
- Verify production build: `npm run build`
- Generate Prisma client: `npx prisma generate`

## Design & UI Tokens
- Governed by installed skills in `.agent/skills/`: `ui-ux-designer`, `tailwind-design-system`.
- Tabular numerals (`.tabular-nums`) for currency (`₹`), timers, and claim codes.
- High density: 36px–40px table rows. Restrained slate palette, reserving saturated color strictly for SLA urgency (Green >30m, Amber <30m, Red overdue).
