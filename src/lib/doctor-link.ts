import crypto from "crypto";

export const DOCTOR_LINK_EXPIRY_HOURS = 24;

export interface DoctorLinkValidationInput {
  tokenHashInDb: string;
  verifyHashInDb: string;
  expiresAt: Date;
  usedAt: Date | null;
  failedAttempts: number;
  maxAttempts: number;
  state: "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "EXPIRED" | "REVOKED";
  enteredVerifyCode: string;
  referenceDate?: Date;
}

export interface DoctorLinkValidationResult {
  valid: boolean;
  statusCode: 200 | 400 | 401 | 403 | 410;
  error?: string;
  isLockedOut?: boolean;
  newState?: "PENDING" | "APPROVED" | "CHANGES_REQUESTED" | "EXPIRED" | "REVOKED";
}

/**
 * Computes a SHA-256 hash for raw tokens or PIN codes.
 */
export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken.trim()).digest("hex");
}

/**
 * Computes the exact expiration timestamp (now + 24 hours).
 */
export function calculateDoctorLinkExpiry(createdAt = new Date()): Date {
  return new Date(createdAt.getTime() + DOCTOR_LINK_EXPIRY_HOURS * 60 * 60 * 1000);
}

/**
 * Generates a cryptographically secure random token for doctor links.
 * 32 random bytes -> 64-char hex string.
 */
export function generateDoctorRawToken(): { rawToken: string; tokenHash: string } {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  return { rawToken, tokenHash };
}

/**
 * Validates a doctor's attempt to access or sign a claim note via mobile link.
 *
 * Rules:
 * 1. State check: Must be PENDING. If REVOKED, return HTTP 403.
 * 2. Single-use check: If usedAt is already populated, return HTTP 410 (Already used).
 * 3. 24h Expiry check: If expiresAt is in the past, return HTTP 410 (Expired).
 * 4. Lockout check: If failedAttempts >= maxAttempts, reject with HTTP 403 (Locked out).
 * 5. Verify code check: If entered code does not match verifyHash, increment failure count.
 *    If failure reaches maxAttempts, transition to REVOKED.
 */
export function validateDoctorVerificationAttempt(
  input: DoctorLinkValidationInput
): DoctorLinkValidationResult {
  const {
    verifyHashInDb,
    expiresAt,
    usedAt,
    failedAttempts,
    maxAttempts,
    state,
    enteredVerifyCode,
    referenceDate = new Date(),
  } = input;

  // 1. Check if already revoked
  if (state === "REVOKED") {
    return {
      valid: false,
      statusCode: 403,
      error: "This verification link has been revoked due to too many failed attempts.",
    };
  }

  // 2. Check if already used (single-use constraint)
  if (usedAt !== null || state === "APPROVED" || state === "CHANGES_REQUESTED") {
    return {
      valid: false,
      statusCode: 410,
      error: "This verification link has already been used.",
    };
  }

  // 3. Check 24-hour expiration (now > expiresAt)
  if (expiresAt.getTime() <= referenceDate.getTime() || state === "EXPIRED") {
    return {
      valid: false,
      statusCode: 410,
      error: "This verification link has expired (24-hour limit exceeded).",
      newState: "EXPIRED",
    };
  }

  // 4. Check lockout from prior attempts
  if (failedAttempts >= maxAttempts) {
    return {
      valid: false,
      statusCode: 403,
      error: "Maximum verification attempts exceeded. Link is locked.",
      isLockedOut: true,
      newState: "REVOKED",
    };
  }

  // 5. Verify PIN / phone last-4
  const enteredHash = hashToken(enteredVerifyCode);
  if (enteredHash !== verifyHashInDb) {
    const newFailCount = failedAttempts + 1;
    const isNowLockedOut = newFailCount >= maxAttempts;

    return {
      valid: false,
      statusCode: 401,
      error: isNowLockedOut
        ? "Invalid verification code. Maximum attempts exceeded; link locked."
        : `Invalid verification code. ${maxAttempts - newFailCount} attempt(s) remaining.`,
      isLockedOut: isNowLockedOut,
      newState: isNowLockedOut ? "REVOKED" : "PENDING",
    };
  }

  // Verification succeeded
  return {
    valid: true,
    statusCode: 200,
    newState: "PENDING",
  };
}
