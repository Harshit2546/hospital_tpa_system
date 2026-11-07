import { describe, it, expect } from "vitest";
import {
  computeCompositeConfidence,
  computeLexicalKeywordScore,
} from "../confidence";
import { isClaimLocked, getNewLeaseExpiry } from "../../lib/concurrency";

describe("Confidence Scoring & Lexical Keywords (TDD Section 6.2 & 10)", () => {
  const keywords = ["usg", "calculi", "gallbladder"];

  it("computes lexical score based on keyword matches in OCR text", () => {
    const ocrText = "Clinical USG Abdomen showing multiple calculi in lumen";
    const score = computeLexicalKeywordScore(ocrText, keywords);
    expect(score).toBeGreaterThan(0.6);
  });

  it("returns 0 lexical score when no keywords match", () => {
    const ocrText = "Random unrelated text without any matching medical terms";
    const score = computeLexicalKeywordScore(ocrText, keywords);
    expect(score).toBe(0.0);
  });

  it("categorizes composite confidence >= 0.85 as BULK_CONFIRMABLE", () => {
    const ocrText = "USG Abdomen report showing calculi and gallbladder distension";
    const result = computeCompositeConfidence(0.92, ocrText, keywords);
    expect(result.compositeConfidence).toBeGreaterThanOrEqual(0.85);
    expect(result.tier).toBe("BULK_CONFIRMABLE");
  });

  it("categorizes composite confidence between 0.75 and 0.84 as NEEDS_REVIEW", () => {
    // 2 out of 3 keywords match ("usg" and "calculi") -> lexical = 0.67
    // composite = 0.6 * 0.82 + 0.4 * 0.67 = 0.76 (in the 0.75 - 0.84 review window)
    const ocrText = "USG Abdomen report showing calculi";
    const result = computeCompositeConfidence(0.82, ocrText, keywords);
    expect(result.compositeConfidence).toBeGreaterThanOrEqual(0.75);
    expect(result.compositeConfidence).toBeLessThan(0.85);
    expect(result.tier).toBe("NEEDS_REVIEW");
  });

  it("categorizes composite confidence < 0.75 as DOCTOR_OR_MANUAL", () => {
    const ocrText = "Handwritten notes with poor legibility";
    const result = computeCompositeConfidence(0.6, ocrText, keywords);
    expect(result.compositeConfidence).toBeLessThan(0.75);
    expect(result.tier).toBe("DOCTOR_OR_MANUAL");
  });
});

describe("Concurrency & 15-Minute Lease (TDD Section 2.2 & 10)", () => {
  const userId1 = "executive-user-1";
  const userId2 = "executive-user-2";

  it("recognizes an active unexpired lease and identifies the owner", () => {
    const now = new Date();
    const expiry = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes in future

    const statusForOwner = isClaimLocked(userId1, expiry, userId1, now);
    expect(statusForOwner.isLocked).toBe(true);
    expect(statusForOwner.isLockedByMe).toBe(true);
    expect(statusForOwner.minutesRemaining).toBe(10);

    const statusForOtherUser = isClaimLocked(userId1, expiry, userId2, now);
    expect(statusForOtherUser.isLocked).toBe(true);
    expect(statusForOtherUser.isLockedByMe).toBe(false);
  });

  it("treats an expired lease (>15 minutes) as unlocked and claimable", () => {
    const now = new Date();
    const pastExpiry = new Date(now.getTime() - 2 * 60 * 1000); // Expired 2 minutes ago

    const status = isClaimLocked(userId1, pastExpiry, userId2, now);
    expect(status.isLocked).toBe(false);
    expect(status.minutesRemaining).toBe(0);
  });

  it("calculates a new lease expiry exactly 15 minutes from now", () => {
    const now = new Date("2026-11-06T10:00:00Z");
    const expiry = getNewLeaseExpiry(now);
    const diffMinutes = (expiry.getTime() - now.getTime()) / (1000 * 60);
    expect(diffMinutes).toBe(15);
  });
});
