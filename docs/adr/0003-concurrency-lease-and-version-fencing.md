# ADR 0003: Multi-User Concurrency — 15-Minute Soft Lease & Version Fencing Token

## Status
Accepted

## Context
A hospital insurance desk has 9 executives working concurrently. Without coordination, two executives could open the same patient claim, perform conflicting file slotting, and overwrite each other's work (lost updates). We needed a concurrency model that provides both real-time user presence and guarantees ACID data consistency.

## Decision
We implemented a **hybrid two-tier concurrency model**:
1. **15-Minute Soft Lease (UX Coordination)**:
   - When an executive opens a claim, the server sets `lockedById` and `lockExpiresAt = now + 15 mins`.
   - A client heartbeat renews the lease every 60 seconds while the browser tab is active.
   - Other users see a lock badge with minutes remaining and are placed in read-only mode.
   - The Desk Head's review is never blocked by an executive's lease.
2. **Version Fencing Token (Correctness & Optimistic Locking)**:
   - Every write operation carries the integer version: `UPDATE Claim SET version = version + 1 WHERE id = ? AND version = ?`.
   - If a stale tab attempts to save after an expired lease or concurrent edit, the database returns **HTTP 409 Conflict**, preventing silent overwrites.

## Rationale
- Pure leases fail if a browser tab disconnects without unlocking (blocking other users).
- Pure optimistic locking lacks presence indicators, causing frustration when an executive spends 10 minutes slotting documents only to receive an error on submit.
- The hybrid model pairs visual presence (lease) with mathematical correctness (fencing token).

## Consequences
- Requires background 60s heartbeat in active client tabs.
- Stale tabs receive 409 and are prompted to reload latest state.
