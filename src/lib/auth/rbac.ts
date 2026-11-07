import { getSession, UserRole, UserSessionData } from "./session";

export class RbacError extends Error {
  statusCode: number;

  constructor(message: string, statusCode = 403) {
    super(message);
    this.name = "RbacError";
    this.statusCode = statusCode;
  }
}

export interface AuthGuardOptions {
  allowedRoles?: UserRole[];
  requireApprovalCapability?: boolean;
}

/**
 * Server-side RBAC guard for Server Actions and API handlers.
 * Verifies session authenticity and enforces strict role and capability permissions.
 */
export async function requireAuth(options?: AuthGuardOptions): Promise<UserSessionData> {
  const session = await getSession();

  if (!session.isLoggedIn) {
    throw new RbacError("Authentication required. Please sign in.", 401);
  }

  if (options?.allowedRoles && !options.allowedRoles.includes(session.role)) {
    throw new RbacError(
      `Access Denied: Role '${session.role}' is not authorized to execute this operation.`,
      403
    );
  }

  if (options?.requireApprovalCapability && !session.canApprove) {
    throw new RbacError(
      "Authority Violation: Only the Insurance Desk Head (Ramesh Iyer) holds final approval and override delegation.",
      403
    );
  }

  return {
    userId: session.userId,
    name: session.name,
    email: session.email,
    role: session.role,
    canApprove: session.canApprove,
    shiftStartedAt: session.shiftStartedAt,
    isLoggedIn: session.isLoggedIn,
  };
}

/**
 * Quick assertion requiring Desk Head role and approval power.
 */
export async function requireDeskHead(): Promise<UserSessionData> {
  return requireAuth({
    allowedRoles: ["DESK_HEAD"],
    requireApprovalCapability: true,
  });
}
