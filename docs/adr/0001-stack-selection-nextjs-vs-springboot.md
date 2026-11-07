# ADR 0001: Technology Stack Selection — Next.js 15 Full-Stack TypeScript vs. Spring Boot + React

## Status
Accepted

## Context
Company A is a 180-bed multispeciality hospital in Nashik with a 9-person insurance desk processing ~650 cashless admissions monthly (~22 claims/day). We needed to choose an architectural stack balancing speed-to-delivery, high information density, strict India DPDP Act compliance, and zero-latency business rule evaluation.

The traditional enterprise B2B SaaS architecture often relies on Spring Boot (Java) backend + React (Vite) frontend. We evaluated whether to use Spring Boot + React or a unified Next.js 15 (App Router, TypeScript) stack.

## Decision
We selected **Next.js 15 (App Router, React 19, TypeScript, Prisma ORM, Tailwind CSS)** over Spring Boot + React.

## Rationale & Trade-Offs
1. **Scale & Operational Footprint**:
   - 22 claims/day for a 9-person desk represents low throughput with high domain complexity.
   - A Spring Boot JVM process requires 512MB–1GB+ RAM at idle and requires dedicated always-on container infrastructure (AWS ECS in Mumbai).
   - Next.js runs in lightweight serverless containers consuming <120MB with instant startup.
2. **Elimination of Model Synchronization Overhead**:
   - The claims domain spans 20+ relational entities (Claims, Documents, Rules, Snapshots, Overrides, AuditLogs).
   - In Spring Boot + React: Requires maintaining JPA entities, DTOs, Jackson serializers, and manual/generated TypeScript interfaces in React.
   - In Next.js + Prisma: A single source of truth (`schema.prisma`) generates TypeScript models consumed across server actions, Zod validation, and React components.
3. **Shared In-Memory Rule Engine**:
   - The deterministic 4-tier rules engine runs pure in-memory TypeScript.
   - The exact same engine runs server-side during dispatch validation and client-side in the Admin Rules Simulator (WYSIWYG preview) without API network latency.
4. **AI & Multimodal Tooling Velocity**:
   - Node.js possesses first-class, day-one TypeScript SDKs for Gemini (`@google/genai`) with native structured JSON schema enforcement (`zodResponseFormat`). Java Spring AI alternatives lag in rapid schema coercion and PDF coordinate manipulation.
5. **Infrastructure Simplicity**:
   - Next.js deploys as a single deployable artifact in the AWS Mumbai region (`ap-south-1`), eliminating CORS configuration, duplicate build pipelines, and Nginx reverse proxies.

## Consequences
- Single language (TypeScript) across the entire codebase.
- Instant hot-reloading and end-to-end type safety.
- Not suited if the hospital scales to a national clearinghouse switch handling 50,000+ requests/second (where Spring Boot / Go microservices would be preferred).
