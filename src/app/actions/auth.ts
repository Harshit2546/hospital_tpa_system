"use server";

import { getSession, PRESET_PERSONAS, UserSessionData } from "@/lib/auth/session";
import { revalidatePath } from "next/cache";

export interface SessionActionResult {
  success: boolean;
  user: UserSessionData;
}

/**
 * Returns the current authenticated user session from HTTP-only cookie.
 */
export async function getCurrentSessionAction(): Promise<SessionActionResult> {
  const session = await getSession();
  return {
    success: true,
    user: {
      userId: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
      canApprove: session.canApprove,
      shiftStartedAt: session.shiftStartedAt,
      isLoggedIn: session.isLoggedIn,
    },
  };
}

/**
 * Switches the active hospital reviewer persona (Executive vs. Desk Head).
 * Encrypts and saves the new persona into the HTTP-only cookie.
 */
export async function switchRoleAction(
  targetRole: "EXECUTIVE" | "DESK_HEAD"
): Promise<SessionActionResult> {
  const session = await getSession();
  const targetPersona = PRESET_PERSONAS[targetRole];

  session.userId = targetPersona.userId;
  session.name = targetPersona.name;
  session.email = targetPersona.email;
  session.role = targetPersona.role;
  session.canApprove = targetPersona.canApprove;
  session.shiftStartedAt = new Date().toISOString();
  session.isLoggedIn = true;

  // Re-seal cookie with AES-256-GCM and send Set-Cookie header
  await session.save();

  revalidatePath("/");
  revalidatePath("/claims");

  return {
    success: true,
    user: {
      userId: session.userId,
      name: session.name,
      email: session.email,
      role: session.role,
      canApprove: session.canApprove,
      shiftStartedAt: session.shiftStartedAt,
      isLoggedIn: session.isLoggedIn,
    },
  };
}
