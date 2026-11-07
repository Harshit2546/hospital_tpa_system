import { describe, it, expect } from "vitest";
import { computeSlaClockTelemetry } from "../sla-clock";

describe("SLA Dual-Clock & Telemetry Engine (TDD Section 7 & 10)", () => {
  const baseTime = new Date("2026-11-06T10:00:00Z");

  it("reports a stopped clock as isRunning = false with elapsed duration", () => {
    const startedAt = new Date("2026-11-06T09:00:00Z");
    const stoppedAt = new Date("2026-11-06T09:42:00Z");

    const result = computeSlaClockTelemetry(
      {
        kind: "HEAD_REVIEW",
        owner: "HOSPITAL",
        startedAt,
        stoppedAt,
      },
      baseTime
    );

    expect(result.isRunning).toBe(false);
    expect(result.isOverdue).toBe(false);
    expect(result.displayFormatted).toBe("Completed in 42m");
  });

  it("tracks elapsed time for open-ended hospital clocks without deadline", () => {
    const startedAt = new Date("2026-11-06T09:15:00Z");

    const result = computeSlaClockTelemetry(
      {
        kind: "GAP_CLEARING",
        owner: "HOSPITAL",
        startedAt,
      },
      baseTime
    );

    expect(result.isRunning).toBe(true);
    expect(result.isOverdue).toBe(false);
    expect(result.displayFormatted).toBe("45m elapsed");
  });

  it("classifies clocks with > 30 mins remaining as GREEN", () => {
    const startedAt = new Date("2026-11-06T09:30:00Z");
    const dueAt = new Date("2026-11-06T10:50:00Z");

    const result = computeSlaClockTelemetry(
      {
        kind: "PRE_AUTH_DECISION",
        owner: "PAYER",
        startedAt,
        dueAt,
      },
      baseTime
    );

    expect(result.isRunning).toBe(true);
    expect(result.isOverdue).toBe(false);
    expect(result.urgency).toBe("GREEN");
    expect(result.minutesRemaining).toBe(50);
    expect(result.displayFormatted).toBe("50m left");
  });

  it("classifies clocks with 0 to 30 mins remaining as AMBER", () => {
    const startedAt = new Date("2026-11-06T09:00:00Z");
    const dueAt = new Date("2026-11-06T10:18:00Z");

    const result = computeSlaClockTelemetry(
      {
        kind: "QUERY_REPLY",
        owner: "HOSPITAL",
        startedAt,
        dueAt,
      },
      baseTime
    );

    expect(result.isRunning).toBe(true);
    expect(result.isOverdue).toBe(false);
    expect(result.urgency).toBe("AMBER");
    expect(result.minutesRemaining).toBe(18);
    expect(result.displayFormatted).toBe("18m left");
  });

  it("classifies overdue clocks as RED with overdue minutes count", () => {
    const startedAt = new Date("2026-11-06T08:00:00Z");
    const dueAt = new Date("2026-11-06T09:40:00Z");

    const result = computeSlaClockTelemetry(
      {
        kind: "DISCHARGE_DECISION",
        owner: "PAYER",
        startedAt,
        dueAt,
      },
      baseTime
    );

    expect(result.isRunning).toBe(true);
    expect(result.isOverdue).toBe(true);
    expect(result.urgency).toBe("RED");
    expect(result.minutesRemaining).toBe(-20);
    expect(result.displayFormatted).toBe("20m overdue");
  });
});
