import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { sha256Hex } from "@/lib/security";

export const CUSTOMER_SESSION_COOKIE = "naturique_customer_session";
const CUSTOMER_SESSION_TTL_DAYS = 30;

export interface CustomerUser {
  id: number;
  phone: string | null;
  email: string | null;
  name: string;
  avatar_url: string;
  auth_provider: "otp" | "google" | "facebook" | "password";
}

function mapCustomerRow(row: Record<string, unknown>): CustomerUser {
  const provider = String(row.auth_provider || "otp");
  return {
    id: Number(row.id),
    phone: row.phone ? String(row.phone) : null,
    email: row.email ? String(row.email) : null,
    name: String(row.name || ""),
    avatar_url: String(row.avatar_url || ""),
    auth_provider:
      provider === "google" || provider === "facebook" ? provider : "otp",
  };
}

export async function createCustomerSession(customerId: number): Promise<void> {
  const db = getDb();
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = sha256Hex(rawToken);
  const expiresAt = new Date(
    Date.now() + CUSTOMER_SESSION_TTL_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();

  db.prepare(
    "INSERT INTO customer_sessions (token_hash, customer_id, expires_at) VALUES (?, ?, ?)"
  ).run(tokenHash, customerId, expiresAt);

  const cookieStore = await cookies();
  cookieStore.set(CUSTOMER_SESSION_COOKIE, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expiresAt),
  });
}

export async function getCurrentCustomer(): Promise<CustomerUser | null> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  if (!rawToken) return null;

  const db = getDb();
  const tokenHash = sha256Hex(rawToken);
  const row = db
    .prepare(`
      SELECT c.id, c.phone, c.email, c.name, c.avatar_url, c.auth_provider, s.expires_at
      FROM customer_sessions s
      JOIN customers c ON c.id = s.customer_id
      WHERE s.token_hash = ?
    `)
    .get(tokenHash) as unknown as Record<string, unknown> | undefined;

  if (!row) return null;
  if (new Date(String(row.expires_at)).getTime() <= Date.now()) {
    db.prepare("DELETE FROM customer_sessions WHERE token_hash = ?").run(tokenHash);
    return null;
  }

  return mapCustomerRow(row);
}

export async function destroyCustomerSession(): Promise<void> {
  const cookieStore = await cookies();
  const rawToken = cookieStore.get(CUSTOMER_SESSION_COOKIE)?.value;
  if (rawToken) {
    const db = getDb();
    db.prepare("DELETE FROM customer_sessions WHERE token_hash = ?").run(
      sha256Hex(rawToken)
    );
  }
  cookieStore.delete(CUSTOMER_SESSION_COOKIE);
}

export function upsertCustomerByPhone(phone: string): CustomerUser {
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM customers WHERE phone = ?")
    .get(phone) as unknown as Record<string, unknown> | undefined;

  if (existing) {
    db.prepare("UPDATE customers SET updated_at = datetime('now') WHERE id = ?").run(
      Number(existing.id)
    );
    return mapCustomerRow(existing);
  }

  const res = db
    .prepare(
      "INSERT INTO customers (phone, name, auth_provider) VALUES (?, '', 'otp')"
    )
    .run(phone);
  const created = db
    .prepare("SELECT * FROM customers WHERE id = ?")
    .get(Number(res.lastInsertRowid)) as unknown as Record<string, unknown>;
  return mapCustomerRow(created);
}

export function upsertCustomerBySocial(input: {
  provider: "google" | "facebook";
  email: string;
  name: string;
  avatarUrl?: string;
  providerSub?: string;
}): CustomerUser {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const existing = db
    .prepare("SELECT * FROM customers WHERE email = ?")
    .get(email) as unknown as Record<string, unknown> | undefined;

  if (existing) {
    db.prepare(`
      UPDATE customers
      SET name = COALESCE(NULLIF(?, ''), name),
          avatar_url = COALESCE(NULLIF(?, ''), avatar_url),
          auth_provider = ?,
          provider_sub = COALESCE(NULLIF(?, ''), provider_sub),
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      input.name.trim(),
      (input.avatarUrl || "").trim(),
      input.provider,
      (input.providerSub || "").trim(),
      Number(existing.id)
    );
    const updated = db
      .prepare("SELECT * FROM customers WHERE id = ?")
      .get(Number(existing.id)) as unknown as Record<string, unknown>;
    return mapCustomerRow(updated);
  }

  const res = db
    .prepare(`
      INSERT INTO customers (email, name, avatar_url, auth_provider, provider_sub)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(
      email,
      input.name.trim(),
      (input.avatarUrl || "").trim(),
      input.provider,
      (input.providerSub || "").trim()
    );
  const created = db
    .prepare("SELECT * FROM customers WHERE id = ?")
    .get(Number(res.lastInsertRowid)) as unknown as Record<string, unknown>;
  return mapCustomerRow(created);
}
