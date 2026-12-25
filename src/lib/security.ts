import crypto from "node:crypto";
import { getDb } from "@/lib/db";

export const HONEYPOT_FIELD_NAME = "website_url_confirm";
export const MAX_IMAGE_UPLOAD_BYTES = 1024 * 1024; // 1 MB (D1-safe data URL)

/**
 * Allows only relative internal paths (rejects protocol-relative //, backslashes, or schemes).
 */
export function isSafeInternalPath(raw: string, fallback = "/"): string {
  const trimmed = raw.trim();
  if (
    trimmed.startsWith("/") &&
    !trimmed.startsWith("//") &&
    !trimmed.includes("\\") &&
    !/[\x00-\x1F\x7F]/.test(trimmed)
  ) {
    return trimmed;
  }
  return fallback;
}

/**
 * Allows safe relative paths, http(s) URLs, or base64 raster image data URLs (JPG/PNG/WEBP).
 * Rejects javascript:, data:text/html, data:image/svg+xml, etc.
 */
export function isSafeImageUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (/[\x00-\x1F\x7F]/.test(trimmed)) return false;
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.includes("\\")) {
    return true;
  }
  if (/^https?:\/\//i.test(trimmed)) {
    return true;
  }
  if (/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) {
    return true;
  }
  return false;
}

/**
 * Allows only http(s) external URLs or empty string.
 */
export function isSafeExternalUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed) && !/[\x00-\x1F\x7F]/.test(trimmed)) {
    return trimmed;
  }
  return "";
}

/**
 * Converts a validated image Buffer into a D1/Workers-safe data URL.
 */
export function bufferToDataUrl(buffer: Buffer, mime: string): string {
  return `data:${mime};base64,${buffer.toString("base64")}`;
}

/**
 * Returns true if the hidden honeypot field was filled out by a bot.
 */
export function isHoneypotTriggered(value: unknown): boolean {
  return String(value ?? "").trim().length > 0;
}

/**
 * Strips ASCII control characters (except newlines/tabs when allowed) and trims length.
 */
export function sanitizeText(value: unknown, maxLength = 500, allowNewlines = false): string {
  const raw = String(value ?? "");
  const cleaned = allowNewlines
    ? raw.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "")
    : raw.replace(/[\x00-\x1F\x7F]/g, " ");
  return cleaned.trim().slice(0, maxLength);
}

/**
 * Validates actual image magic bytes instead of trusting file.type alone.
 * Supports JPEG, PNG, and WEBP.
 */
export function detectImageFormat(
  buffer: Buffer
): { ext: ".jpg" | ".png" | ".webp"; mime: "image/jpeg" | "image/png" | "image/webp" } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: ".png", mime: "image/png" };
  }

  // WEBP: RIFF....WEBP
  const riff = buffer.subarray(0, 4).toString("ascii");
  const webp = buffer.subarray(8, 12).toString("ascii");
  if (riff === "RIFF" && webp === "WEBP") {
    return { ext: ".webp", mime: "image/webp" };
  }

  return null;
}

export function sha256Hex(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/**
 * SQLite-backed rate limiter so lockouts persist across reloads/restarts.
 */
export async function checkRateLimit(
  attemptKey: string,
  maxAttempts = 5,
  lockMinutes = 15
): Promise<{ allowed: boolean; remainingMinutes: number; count: number }> {
  const db = getDb();
  const row = await db
    .prepare(
      "SELECT count, locked_until FROM login_attempts WHERE attempt_key = ?"
    )
    .get<{ count: number; locked_until: string }>(attemptKey);

  if (!row) {
    return { allowed: true, remainingMinutes: 0, count: 0 };
  }

  if (row.locked_until) {
    const lockedUntilMs = new Date(row.locked_until).getTime();
    const now = Date.now();
    if (lockedUntilMs > now) {
      const remainingMinutes = Math.max(
        1,
        Math.ceil((lockedUntilMs - now) / (60 * 1000))
      );
      return {
        allowed: false,
        remainingMinutes,
        count: Number(row.count),
      };
    }
    await db
      .prepare("DELETE FROM login_attempts WHERE attempt_key = ?")
      .run(attemptKey);
    return { allowed: true, remainingMinutes: 0, count: 0 };
  }

  if (Number(row.count) >= maxAttempts) {
    const lockedUntil = new Date(Date.now() + lockMinutes * 60 * 1000).toISOString();
    await db
      .prepare(
        "UPDATE login_attempts SET locked_until = ?, updated_at = datetime('now') WHERE attempt_key = ?"
      )
      .run(lockedUntil, attemptKey);
    return {
      allowed: false,
      remainingMinutes: lockMinutes,
      count: Number(row.count),
    };
  }

  return { allowed: true, remainingMinutes: 0, count: Number(row.count) };
}

export async function recordFailedAttempt(
  attemptKey: string,
  maxAttempts = 5,
  lockMinutes = 15
): Promise<{ locked: boolean; count: number; remainingAttempts: number }> {
  const db = getDb();
  const row = await db
    .prepare("SELECT count FROM login_attempts WHERE attempt_key = ?")
    .get<{ count: number }>(attemptKey);

  const nextCount = row ? Number(row.count) + 1 : 1;
  const shouldLock = nextCount >= maxAttempts;
  const lockedUntil = shouldLock
    ? new Date(Date.now() + lockMinutes * 60 * 1000).toISOString()
    : "";

  if (row) {
    await db
      .prepare(
        "UPDATE login_attempts SET count = ?, locked_until = ?, updated_at = datetime('now') WHERE attempt_key = ?"
      )
      .run(nextCount, lockedUntil, attemptKey);
  } else {
    await db
      .prepare(
        "INSERT INTO login_attempts (attempt_key, count, locked_until, updated_at) VALUES (?, ?, ?, datetime('now'))"
      )
      .run(attemptKey, nextCount, lockedUntil);
  }

  return {
    locked: shouldLock,
    count: nextCount,
    remainingAttempts: Math.max(0, maxAttempts - nextCount),
  };
}

export async function clearRateLimit(attemptKey: string): Promise<void> {
  const db = getDb();
  await db
    .prepare("DELETE FROM login_attempts WHERE attempt_key = ?")
    .run(attemptKey);
}

/**
 * Writes an audit event to security_logs (never pass secrets/passwords into details!).
 */
export async function logSecurityEvent(
  eventType: string,
  actor: string,
  details: string
): Promise<void> {
  try {
    const db = getDb();
    await db
      .prepare(
        "INSERT INTO security_logs (event_type, actor, details) VALUES (?, ?, ?)"
      )
      .run(
        sanitizeText(eventType, 60),
        sanitizeText(actor, 120),
        sanitizeText(details, 300)
      );
  } catch {
    // Do not break user flow if audit logging fails
  }
}

/**
 * Cloudflare Turnstile server-side verification helper.
 * When TURNSTILE_SECRET_KEY is not configured (local dev), it safely returns ok: true.
 */
export async function verifyTurnstileToken(
  token: string | null | undefined,
  remoteIp?: string
): Promise<{ ok: boolean; error?: string }> {
  const secret = process.env.TURNSTILE_SECRET_KEY?.trim();
  if (!secret) {
    return { ok: true };
  }
  if (!token || token.trim().length < 10) {
    return {
      ok: false,
      error: "নিরাপত্তা যাচাই (Turnstile) সম্পন্ন হয়নি। অনুগ্রহ করে আবার চেষ্টা করুন।",
    };
  }
  try {
    const body = new URLSearchParams({ secret, response: token.trim() });
    if (remoteIp) body.set("remoteip", remoteIp);
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        body,
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
      }
    );
    const data = (await res.json()) as { success?: boolean };
    if (!data.success) {
      return {
        ok: false,
        error: "বট যাচাই ব্যর্থ হয়েছে। অনুগ্রহ করে পেজটি রিফ্রেশ করে আবার চেষ্টা করুন।",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      error: "নিরাপত্তা যাচাই সার্ভারে সংযোগ করা যায়নি। একটু পর আবার চেষ্টা করুন।",
    };
  }
}
