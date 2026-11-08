import { describe, it, expect } from "vitest";
import { recordAuditLog, getClaimAuditTrail, getAllAuditLogs } from "../logger";

describe("Phase 5: Append-Only Audit Logging & DPDP Act 2023 Compliance", () => {
  it("creates an immutable audit record with cryptographic UUID and ISO timestamp", async () => {
    const entry = await recordAuditLog({
      actorId: "usr-exec-001",
      actorName: "Pooja Kulkarni",
      actorRole: "EXECUTIVE",
      action: "UPLOAD_DOC",
      entityType: "ClaimDoc",
      entityId: "doc-usg-99",
      claimId: "clm-audit-test-1",
      ip: "10.0.1.25",
      after: { fileName: "ultrasound_gallbladder.pdf", sha256: "abc1234567" },
      reason: "Slotted ultrasound report into checklist",
    });

    expect(entry.id).toMatch(/^aud-[a-f0-9-]+$/);
    expect(entry.at).toBeDefined();
    expect(new Date(entry.at).getTime()).toBeGreaterThan(0);
    expect(entry.actorName).toBe("Pooja Kulkarni");
    expect(entry.actorRole).toBe("EXECUTIVE");
    expect(entry.action).toBe("UPLOAD_DOC");
  });

  it("filters chronological audit trail by claim ID", async () => {
    const claimA = "clm-unique-alpha";
    const claimB = "clm-unique-beta";

    await recordAuditLog({
      actorName: "Pooja Kulkarni",
      actorRole: "EXECUTIVE",
      action: "VIEW_DOC",
      entityType: "ClaimDoc",
      entityId: "doc-1",
      claimId: claimA,
      reason: "Viewed patient ID card",
    });

    await recordAuditLog({
      actorName: "Ramesh Iyer",
      actorRole: "DESK_HEAD",
      action: "DISPATCH",
      entityType: "Claim",
      entityId: claimA,
      claimId: claimA,
      reason: "Pre-auth approved and dispatched",
    });

    const logsA = await getClaimAuditTrail(claimA);
    expect(logsA.length).toBeGreaterThanOrEqual(2);
    expect(logsA.some((l) => l.action === "DISPATCH")).toBe(true);
    expect(logsA.some((l) => l.action === "VIEW_DOC")).toBe(true);
  });

  it("captures DPDP Act mandatory audit dimensions including IP, entity, and diffs", async () => {
    const entry = await recordAuditLog({
      actorId: "usr-head-001",
      actorName: "Ramesh Iyer",
      actorRole: "DESK_HEAD",
      action: "OVERRIDE",
      entityType: "GapItem",
      entityId: "gap-policy-copy",
      claimId: "clm-audit-test-2",
      ip: "192.168.1.15",
      userAgent: "Hospital-Browser/Chrome",
      reason: "Emergency cholecystitis admission. Policy verified via national portal.",
      after: { overridden: true, ruleId: "r-pol" },
    });

    expect(entry.ip).toBe("192.168.1.15");
    expect(entry.userAgent).toBe("Hospital-Browser/Chrome");
    expect(entry.reason).toContain("Emergency cholecystitis");
    expect(entry.after?.overridden).toBe(true);
  });

  it("preserves chronological ordering in global audit retrieval", async () => {
    const allLogs = await getAllAuditLogs(10);
    expect(Array.isArray(allLogs)).toBe(true);
    expect(allLogs.length).toBeGreaterThan(0);

    // Verify latest entry is at the top
    const firstTime = new Date(allLogs[0].at).getTime();
    const lastTime = new Date(allLogs[allLogs.length - 1].at).getTime();
    expect(firstTime).toBeGreaterThanOrEqual(lastTime);
  });
});
