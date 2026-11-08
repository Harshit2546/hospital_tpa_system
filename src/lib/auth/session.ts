import { getIronSession } from "iron-session";
import { cookies } from "next/headers";

export type UserRole = "EXECUTIVE" | "DESK_HEAD" | "DOCTOR";

export interface UserSessionData {
  userId: string;
  name: string;
  email: string;
  role: UserRole;
  canApprove: boolean;
  shiftStartedAt: string;
  isLoggedIn: boolean;
}

export const PRESET_PERSONAS: Record<"EXECUTIVE" | "DESK_HEAD", UserSessionData> = {
  EXECUTIVE: {
    userId: "usr-exec-001",
    name: "Pooja Kulkarni",
    email: "pooja.executive@hospital.com",
    role: "EXECUTIVE",
    canApprove: false,
    shiftStartedAt: new Date().toISOString(),
    isLoggedIn: true,
  },
  DESK_HEAD: {
    userId: "usr-head-001",
    name: "Ramesh Iyer",
    email: "ramesh.head@hospital.com",
    role: "DESK_HEAD",
    canApprove: true,
    shiftStartedAt: new Date().toISOString(),
    isLoggedIn: true,
  },
};

export const defaultSession: UserSessionData = PRESET_PERSONAS.EXECUTIVE;

export const sessionOptions = {
  password:
    process.env.SESSION_PASSWORD ||
    process.env.SESSION_SECRET ||
    "complex_hospital_tpa_secret_passphrase_at_least_32_chars_2026",
  cookieName: "tpa_session",
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    httpOnly: true,
    sameSite: "lax" as const,
    maxAge: 60 * 60 * 8, // 8-hour hospital shift
  },
};

/**
 * Retrieves the decrypted iron-session from HTTP-only cookies.
 * Falls back to default Executive persona if no active cookie exists.
 */
export async function getSession() {
  const cookieStore = await cookies();
  const session = await getIronSession<UserSessionData>(cookieStore, sessionOptions);

  if (!session.isLoggedIn) {
    session.userId = defaultSession.userId;
    session.name = defaultSession.name;
    session.email = defaultSession.email;
    session.role = defaultSession.role;
    session.canApprove = defaultSession.canApprove;
    session.shiftStartedAt = defaultSession.shiftStartedAt;
    session.isLoggedIn = true;
  }

  return session;
}
