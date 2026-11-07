# ADR 0002: Deterministic Gap Engine & RuleSnapshot Immutability

## Status
Accepted

## Context
In insurance cashless claim processing, a missing document directly causes payment rejection or avoidable financial deductions. Generative AI and LLMs are probabilistic by nature and prone to hallucinations or non-deterministic reasoning. We needed to decide where the boundary lies between AI assistance and dispatch authorization, and how to defend historical claims against rule changes during future insurance audits.

## Decision
1. **Zero-LLM Gatekeeper**: Claim completeness is strictly computed by deterministic TypeScript code:
   $$\text{Completeness} = \text{Resolved Mandatory Rules} - \text{Confirmed Documents}$$
   The AI only suggests candidate classifications. Deterministic code enforces whether a claim can be dispatched. Any attempt to dispatch with missing mandatory gaps returns **HTTP 422 Unprocessable Entity**.
2. **Immutable RuleSnapshot Freezing**: At the moment of dispatch, the system freezes `resolvedJson`, `gapsJson`, and a cryptographic SHA-256 digest (`rulesHash`) into the `RuleSnapshot` table.

## Rationale
- **Legal & Audit Defense**: If an administrator updates checklist rules 6 months after a claim was sent, evaluating the historical claim against live rules would falsely show gaps that did not exist at dispatch time. Storing frozen snapshots guarantees defensibility during audits.
- **Tamper-Proof Integrity**: The SHA-256 hash ensures that any manual database alteration to `resolvedJson` can be mathematically detected.
- **Desk Head Override Hatch**: Real hospital desks encounter clinical emergencies where a document is unavailable. The Desk Head can authorize dispatch with mandatory gaps only by submitting an audited written reason (`GapOverride`).

## Consequences
- No claim can ever be automatically sent to an insurer based on an unconfirmed AI assumption.
- Database records immutable snapshots per dispatch.
