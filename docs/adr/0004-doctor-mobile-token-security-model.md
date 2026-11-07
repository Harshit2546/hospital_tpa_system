# ADR 0004: Doctor Mobile Verification — Tokenized Link & Security Gate

## Status
Accepted

## Context
When an AI model encounters cursive, illegible handwritten clinical notes (confidence < 0.75), treating physicians must verify the extracted diagnosis before pre-authorization submission. However, doctors are in operating theaters and wards on mobile devices (4G/5G) and will not remember complex credentials or log into hospital intranet desktop systems.

We needed a secure, mobile-first sign-off mechanism that complies with the DPDP Act 2023.

## Decision
We implemented a **single-use tokenized link with light PIN authentication**:
1. **Raw Token Never Stored**: The doctor receives `/doctor/sign/[rawToken]`. The database stores only the SHA-256 digest (`tokenHash`).
2. **24-Hour Expiration & Single-Use**: Links expire in 24 hours and cannot be reused once signed (`usedAt != null`).
3. **Zero-PHI Pre-Auth Gate**: No patient name, notes, or diagnosis are rendered until the physician enters the last 4 digits of their registered mobile phone number.
4. **Brute-Force Lockout**: 5 failed PIN attempts permanently revokes the link (`state = REVOKED`, HTTP 403).
5. **Scope-Limited Access**: The token grants access exclusively to the single document and clinical note in that specific claim.

## Rationale
- Respects physician time: mobile viewport, $\ge 48$px touch targets, <3 clicks to confirm or request changes.
- Eliminates PHI data leakage if a doctor forwards an SMS/WhatsApp link to an unauthorized party.

## Consequences
- Fast mobile verification turnaround.
- Requires doctors to know their registered phone last-4 digits for verification.
