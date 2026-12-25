import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  normalizeAdminRole,
  type AdminRole,
} from "@/lib/permissions";

export const SESSION_COOKIE_NAME = "naturique_admin_session";
const SESSION_TTL_HOURS = 24 * 7;

export function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

export function verifyPassword(
  password: string,
  salt: string,
  storedHash: string
): boolean {
  const candidate = Buffer.from(hashPassword(password, salt), "hex");
  const expected = Buffer.from(storedHash, "hex");
  if (candidate.length !== expected.length) return false;
  return crypto.timingSafeEqual(candidate, expected);
}

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: AdminRole;
  is_active: boolean;
  avatar_url: string;
  bio: string;
  totp_enabled: boolean;
}

export async function createAdminSession(userId: number): Promise<void> {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_HOURS * 60 * 60 * 1000
  ).toISOString();

  await db
    .prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)"
    )
    .run(tokenHash, userId, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = hashToken(rawToken);
  const row = await db
    .prepare(`
      SELECT u.id, u.email, u.name, u.role, u.is_active, u.avatar_url, u.bio, u.totp_enabled, s.expires_at
      FROM sessions s
      JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = ?
    `)
    .get<
      Omit<AdminUser, "totp_enabled" | "is_active" | "role"> & {
        role: string;
        is_active: number;
        avatar_url: string;
        bio: string;
        totp_enabled: number;
        expires_at: string;
      }
    >(tokenHash);

  if (!row) return null;
  if (Number(row.is_active ?? 1) !== 1) {
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }
  if (new Date(row.expires_at).getTime() <= Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: normalizeAdminRole(row.role),
    is_active: Number(row.is_active ?? 1) === 1,
    avatar_url: String(row.avatar_url || ""),
    bio: String(row.bio || ""),
    totp_enabled: Number(row.totp_enabled) === 1,
  };
}

export async function revokeOtherAdminSessions(userId: number): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const db = getDb();
  if (rawToken) {
    await db
      .prepare("DELETE FROM sessions WHERE user_id = ? AND token_hash != ?")
      .run(userId, hashToken(rawToken));
  } else {
    await db.prepare("DELETE FROM sessions WHERE user_id = ?").run(userId);
  }
}

export async function destroyAdminSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (rawToken) {
    const db = getDb();
    await db
      .prepare("DELETE FROM sessions WHERE token_hash = ?")
      .run(hashToken(rawToken));
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
}
