export type ClockKind =
  | "GAP_CLEARING"
  | "HEAD_REVIEW"
  | "PRE_AUTH_DECISION"
  | "DISCHARGE_DECISION"
  | "QUERY_REPLY";

export type ClockOwner = "HOSPITAL" | "PAYER";
export type UrgencyTier = "GREEN" | "AMBER" | "RED";

export interface SlaClockState {
  kind: ClockKind;
  owner: ClockOwner;
  startedAt: Date;
  dueAt?: Date | null;
  stoppedAt?: Date | null;
  isRunning: boolean;
  isOverdue: boolean;
  minutesRemaining: number;
  urgency: UrgencyTier;
  displayFormatted: string;
}

/**
 * Calculates countdown telemetry for an SLA clock.
 *
 * Rules:
 * 1. If clock has stoppedAt, isRunning = false.
 * 2. If no dueAt exists, it is an open-ended tracking clock (e.g. GAP_CLEARING), so urgency = GREEN.
 * 3. If dueAt exists:
 *    - diffMs > 30 mins: GREEN
 *    - 0 <= diffMs <= 30 mins: AMBER
 *    - diffMs < 0: RED (Overdue)
 */
export function computeSlaClockTelemetry(
  clock: {
    kind: ClockKind;
    owner: ClockOwner;
    startedAt: Date;
    dueAt?: Date | null;
    stoppedAt?: Date | null;
  },
  referenceDate = new Date()
): SlaClockState {
  const { kind, owner, startedAt, dueAt, stoppedAt } = clock;

  // 1. Stopped clock check
  if (stoppedAt) {
    const elapsedMinutes = Math.round(
      (stoppedAt.getTime() - startedAt.getTime()) / (1000 * 60)
    );
    return {
      kind,
      owner,
      startedAt,
      dueAt,
      stoppedAt,
      isRunning: false,
      isOverdue: false,
      minutesRemaining: 0,
      urgency: "GREEN",
      displayFormatted: `Completed in ${elapsedMinutes}m`,
    };
  }

  // 2. Open-ended hospital tracking clock (no target deadline)
  if (!dueAt) {
    const elapsedMinutes = Math.max(
      0,
      Math.floor((referenceDate.getTime() - startedAt.getTime()) / (1000 * 60))
    );
    return {
      kind,
      owner,
      startedAt,
      dueAt: null,
      stoppedAt: null,
      isRunning: true,
      isOverdue: false,
      minutesRemaining: 0,
      urgency: "GREEN",
      displayFormatted: `${elapsedMinutes}m elapsed`,
    };
  }

  // 3. Deadline-driven clock
  const diffMs = dueAt.getTime() - referenceDate.getTime();
  const minutesRemaining = Math.round(diffMs / (1000 * 60));
  const isOverdue = diffMs < 0;

  let urgency: UrgencyTier = "GREEN";
  if (isOverdue) {
    urgency = "RED";
  } else if (minutesRemaining <= 30) {
    urgency = "AMBER";
  } else {
    urgency = "GREEN";
  }

  const displayFormatted = isOverdue
    ? `${Math.abs(minutesRemaining)}m overdue`
    : `${minutesRemaining}m left`;

  return {
    kind,
    owner,
    startedAt,
    dueAt,
    stoppedAt: null,
    isRunning: true,
    isOverdue,
    minutesRemaining,
    urgency,
    displayFormatted,
  };
}
