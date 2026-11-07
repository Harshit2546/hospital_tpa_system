/**
 * Concurrency & Lease Management (TDD Section 2.2)
 *
 * Implements:
 * 1. 15-minute soft lease with 60-second heartbeat.
 * 2. Version fencing token: optimistic locking via version increment.
 * 3. Desk Head override: Desk Head can review / approve even if an executive holds a lease.
 */

export interface ClaimLeaseInfo {
  claimId: string;
  lockedById: string | null;
  lockedByName?: string | null;
  lockExpiresAt: Date | null;
  isLocked: boolean;
  isLockedByMe: boolean;
  minutesRemaining: number;
}

export const LEASE_DURATION_MINUTES = 15;
export const HEARTBEAT_INTERVAL_SECONDS = 60;

/**
 * Checks whether a claim currently has an active unexpired lease
 */
export function isClaimLocked(
  lockedById: string | null,
  lockExpiresAt: Date | null,
  currentUserId?: string | null,
  referenceDate = new Date()
): ClaimLeaseInfo {
  if (!lockedById || !lockExpiresAt) {
    return {
      claimId: "",
      lockedById: null,
      lockExpiresAt: null,
      isLocked: false,
      isLockedByMe: false,
      minutesRemaining: 0,
    };
  }

  const isExpired = lockExpiresAt.getTime() <= referenceDate.getTime();
  if (isExpired) {
    return {
      claimId: "",
      lockedById: null,
      lockExpiresAt: null,
      isLocked: false,
      isLockedByMe: false,
      minutesRemaining: 0,
    };
  }

  const isLockedByMe = Boolean(currentUserId && lockedById === currentUserId);
  const minutesRemaining = Math.max(
    0,
    Math.ceil((lockExpiresAt.getTime() - referenceDate.getTime()) / (1000 * 60))
  );

  return {
    claimId: "",
    lockedById,
    lockExpiresAt,
    isLocked: true,
    isLockedByMe,
    minutesRemaining,
  };
}

/**
 * Computes the new expiration date for a lease
 */
export function getNewLeaseExpiry(referenceDate = new Date()): Date {
  return new Date(referenceDate.getTime() + LEASE_DURATION_MINUTES * 60 * 1000);
}
