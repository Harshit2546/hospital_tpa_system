import { describe, it, expect } from "vitest";
import {
  hashToken,
  calculateDoctorLinkExpiry,
  generateDoctorRawToken,
  validateDoctorVerificationAttempt,
} from "../doctor-link";

describe("Doctor Verification Link Engine (TDD Section 5.5, 9 & 10)", () => {
  const correctPin = "4321";
  const correctPinHash = hashToken(correctPin);

  it("generates a 64-char hex random token and matching SHA-256 hash", () => {
    const { rawToken, tokenHash } = generateDoctorRawToken();
    expect(rawToken).toHaveLength(64);
    expect(tokenHash).toHaveLength(64);
    expect(tokenHash).toBe(hashToken(rawToken));
  });

  it("calculates expiry timestamp exactly 24 hours into the future", () => {
    const createdAt = new Date("2026-11-06T10:00:00Z");
    const expiresAt = calculateDoctorLinkExpiry(createdAt);
    const diffHours = (expiresAt.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
    expect(diffHours).toBe(24);
  });

  it("allows access (200) when PIN is correct and link is within 24 hours", () => {
    const now = new Date("2026-11-06T12:00:00Z");
    const expiresAt = new Date("2026-11-07T10:00:00Z");

    const result = validateDoctorVerificationAttempt({
      tokenHashInDb: "dummy_hash",
      verifyHashInDb: correctPinHash,
      expiresAt,
      usedAt: null,
      failedAttempts: 0,
      maxAttempts: 5,
      state: "PENDING",
      enteredVerifyCode: correctPin,
      referenceDate: now,
    });

    expect(result.valid).toBe(true);
    expect(result.statusCode).toBe(200);
  });

  it("rejects access with HTTP 410 when 24 hours have elapsed", () => {
    const now = new Date("2026-11-07T11:00:00Z");
    const expiresAt = new Date("2026-11-07T10:00:00Z");

    const result = validateDoctorVerificationAttempt({
      tokenHashInDb: "dummy_hash",
      verifyHashInDb: correctPinHash,
      expiresAt,
      usedAt: null,
      failedAttempts: 0,
      maxAttempts: 5,
      state: "PENDING",
      enteredVerifyCode: correctPin,
      referenceDate: now,
    });

    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(410);
    expect(result.error).toContain("expired");
    expect(result.newState).toBe("EXPIRED");
  });

  it("rejects access with HTTP 410 if the link has already been used", () => {
    const now = new Date("2026-11-06T12:00:00Z");
    const expiresAt = new Date("2026-11-07T10:00:00Z");

    const result = validateDoctorVerificationAttempt({
      tokenHashInDb: "dummy_hash",
      verifyHashInDb: correctPinHash,
      expiresAt,
      usedAt: new Date("2026-11-06T11:00:00Z"),
      failedAttempts: 0,
      maxAttempts: 5,
      state: "APPROVED",
      enteredVerifyCode: correctPin,
      referenceDate: now,
    });

    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(410);
    expect(result.error).toContain("already been used");
  });

  it("locks out the link and sets state to REVOKED when max attempts are reached", () => {
    const now = new Date("2026-11-06T12:00:00Z");
    const expiresAt = new Date("2026-11-07T10:00:00Z");

    const result = validateDoctorVerificationAttempt({
      tokenHashInDb: "dummy_hash",
      verifyHashInDb: correctPinHash,
      expiresAt,
      usedAt: null,
      failedAttempts: 4,
      maxAttempts: 5,
      state: "PENDING",
      enteredVerifyCode: "9999",
      referenceDate: now,
    });

    expect(result.valid).toBe(false);
    expect(result.statusCode).toBe(401);
    expect(result.isLockedOut).toBe(true);
    expect(result.newState).toBe("REVOKED");
  });
});
