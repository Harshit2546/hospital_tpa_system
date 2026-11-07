# Repository Rules & Engineering Conventions

## Core Working Principle
- **Zero-Code-Without-Explanation**: Never write or edit code in any file without first explaining the exact purpose, line-by-line breakdown, and architectural justification to the user.

## Mandatory Architectural Guardrails
1. **Zero-LLM Gatekeeper**: Completeness = resolved mandatory rules minus confirmed documents. Deterministic TypeScript code decides dispatch readiness (HTTP 422 if gaps exist). AI only suggests; humans confirm; nothing is sent to a TPA automatically.
2. **DPDP Act 2023 Compliance**: Data residency strictly in India (`ap-south-1` Mumbai). No plaintext patient identifiers in public endpoints. Append-only audit logs.
3. **Server-Owned Time**: SLA deadlines are stored in UTC on the server and displayed in IST. The browser only renders `(due - now)`.
4. **Optimistic Concurrency & Leases**: 15-minute lease with 60s heartbeat for UX presence + atomic version increment fencing (`UPDATE ... WHERE id=? AND version=?`) returning HTTP 409 on stale collision.
5. **Zero-External-CDN Document Viewing**: Medical records and PDFs must be rendered using local Blob URLs or internal route handlers (`/api/documents/[id]/view`) with native browser iframe embedding. Never leak patient buffers or medical scans to third-party viewer SaaS or external CDNs.
6. **Docker-First Service Execution**: All backend services (PostgreSQL 16) and the application runner are containerized via `docker-compose.yml`. Single command `docker compose up --build` handles database healthcheck, schema push, seed execution, and port 3000 binding.
7. **Database Health Observability**: When PostgreSQL is live, the UI remains clean, professional, and undisturbed (no badges). When PostgreSQL is down or unreachable, an immediate persistent warning banner must be rendered with an action to retry connection.
8. **Unified Storage Adapter & Drift Elimination**: Document storage uses `src/lib/storage/index.ts`. In Docker and local evaluation, `STORAGE_DRIVER=local` mounts `docdata:/app/uploads/documents` co-located with `pgdata`, requiring zero AWS credentials and ensuring 100% synchronized volume lifecycles without database-file drift.

## Build, Test & Lint Commands
- Run unit tests: `npm test` (Vitest, target: 100% passing)
- Run dev server: `npm run dev` (Port 3000 / 3001)
- Run full Docker stack: `docker compose up --build`
- Run background Postgres database only: `docker compose up -d postgres`
- Verify production build: `npm run build`
- Generate Prisma client: `npx prisma generate`

## Design & UI Tokens
- Governed by installed skills in `.agent/skills/`: `ui-ux-designer`, `tailwind-design-system`.
- Tabular numerals (`.tabular-nums`) for currency (`₹`), timers, and claim codes.
- High density: 36px–40px table rows. Restrained slate palette, reserving saturated color strictly for SLA urgency (Green >30m, Amber <30m, Red overdue).
