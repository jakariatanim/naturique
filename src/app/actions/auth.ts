"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import {
  createAdminSession,
  destroyAdminSession,
  getCurrentAdmin,
  hashPassword,
  revokeOtherAdminSessions,
  verifyPassword,
} from "@/lib/auth";
import {
  checkRateLimit,
  clearRateLimit,
  isHoneypotTriggered,
  logSecurityEvent,
  recordFailedAttempt,
  sha256Hex,
  verifyTurnstileToken,
} from "@/lib/security";
import {
  buildTotpUri,
  consumeRecoveryCode,
  generateRecoveryCodes,
  generateTotpSecret,
  hashRecoveryCode,
  verifyTotpCode,
} from "@/lib/totp";

export interface AuthResult {
  error?: string;
  requiresMfa?: boolean;
  mfaToken?: string;
  mfaEmail?: string;
}

const ADMIN_MAX_ATTEMPTS = 5;
const ADMIN_LOCK_MINUTES = 15;
const MFA_CHALLENGE_TTL_MINUTES = 5;

export async function loginAction(
  _prevState: AuthResult,
  formData: FormData
): Promise<AuthResult> {
  if (isHoneypotTriggered(formData.get("website_url_confirm"))) {
    return { error: "অনুরোধটি যাচাই করা যায়নি" };
  }

  const tsToken = String(formData.get("turnstileToken") || "");
  const tsRes = await verifyTurnstileToken(tsToken);
  if (!tsRes.ok) {
    return {
      error: tsRes.error || "হিউম্যান ভেরিফিকেশন সম্পন্ন হয়নি। আবার চেষ্টা করুন।",
    };
  }

  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");

  if (!email || !password) {
    return { error: "ইমেইল এবং পাসওয়ার্ড দিন" };
  }

  const rateKey = `admin_login:${email}`;
  const rate = await checkRateLimit(rateKey, ADMIN_MAX_ATTEMPTS, ADMIN_LOCK_MINUTES);
  if (!rate.allowed) {
    await logSecurityEvent("admin_login_blocked", email, "Brute-force lockout active");
    return {
      error: `অতিরিক্ত ভুল চেষ্টার কারণে অ্যাকাউন্টটি ${rate.remainingMinutes} মিনিটের জন্য সাময়িকভাবে লক করা হয়েছে`,
    };
  }

  const db = getDb();
  let user = await db
    .prepare(
      "SELECT id, email, name, is_active, password_hash, salt, totp_enabled, totp_secret FROM admin_users WHERE email = ?"
    )
    .get<{
      id: number;
      email: string;
      name: string;
      is_active: number;
      password_hash: string;
      salt: string;
      totp_enabled: number;
      totp_secret: string;
    }>(email);

  // Optional environment-variable admin login (ADMIN_USERNAME + ADMIN_PASSWORD)
  const envUser = process.env.ADMIN_USERNAME?.trim().toLowerCase() || "";
  const envPass = process.env.ADMIN_PASSWORD || "";
  const envUserMatch =
    Boolean(envUser && envPass) &&
    email.length === envUser.length &&
    crypto.timingSafeEqual(Buffer.from(email), Buffer.from(envUser));
  const envPassMatch =
    envUserMatch &&
    password.length === envPass.length &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(envPass));

  if (envPassMatch && !user) {
    const salt = crypto.randomBytes(16).toString("hex");
    const passwordHash = hashPassword(password, salt);
    const ins = await db
      .prepare(
        "INSERT INTO admin_users (email, name, password_hash, salt) VALUES (?, ?, ?, ?)"
      )
      .run(envUser, "Admin", passwordHash, salt);
    user = {
      id: Number(ins.lastInsertRowid),
      email: envUser,
      name: "Admin",
      is_active: 1,
      password_hash: passwordHash,
      salt,
      totp_enabled: 0,
      totp_secret: "",
    };
  }

  const passwordValid =
    envPassMatch ||
    Boolean(user && verifyPassword(password, user.salt, user.password_hash));

  if (!user || !passwordValid) {
    const fail = await recordFailedAttempt(rateKey, ADMIN_MAX_ATTEMPTS, ADMIN_LOCK_MINUTES);
    await logSecurityEvent(
      fail.locked ? "admin_login_locked" : "admin_login_failed",
      email,
      fail.locked
        ? `Locked for ${ADMIN_LOCK_MINUTES} min after ${fail.count} attempts`
        : `Failed attempt ${fail.count}/${ADMIN_MAX_ATTEMPTS}`
    );
    if (fail.locked) {
      return {
        error: `৫ বার ভুল পাসওয়ার্ড দেওয়ার কারণে ${ADMIN_LOCK_MINUTES} মিনিটের জন্য লগইন লক করা হয়েছে`,
      };
    }
    return {
      error: `ইমেইল বা পাসওয়ার্ড সঠিক নয় (আরও ${fail.remainingAttempts}টি চেষ্টা বাকি)`,
    };
  }

  if (Number(user.is_active ?? 1) !== 1) {
    await logSecurityEvent("admin_login_disabled", email, "Disabled staff account attempted login");
    return {
      error: "এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে। মালিকের (Owner) সাথে যোগাযোগ করুন।",
    };
  }

  await clearRateLimit(rateKey);

  // If 2FA (TOTP) is enabled, issue a short-lived challenge token instead of a full session
  if (Number(user.totp_enabled) === 1 && user.totp_secret) {
    const rawMfaToken = crypto.randomBytes(24).toString("hex");
    const mfaTokenHash = sha256Hex(rawMfaToken);
    const expiresAt = new Date(
      Date.now() + MFA_CHALLENGE_TTL_MINUTES * 60 * 1000
    ).toISOString();

    await db.prepare("DELETE FROM admin_mfa_challenges WHERE user_id = ?").run(user.id);
    await db
      .prepare(
        "INSERT INTO admin_mfa_challenges (token_hash, user_id, attempts, expires_at) VALUES (?, ?, 0, ?)"
      )
      .run(mfaTokenHash, user.id, expiresAt);

    return {
      requiresMfa: true,
      mfaToken: rawMfaToken,
      mfaEmail: user.email,
    };
  }

  await createAdminSession(user.id);
  await logSecurityEvent("admin_login_success", user.email, "Signed in with password");
  redirect("/admin");
}

export async function verifyAdminMfaAction(
  mfaToken: string,
  codeInput: string
): Promise<{ ok: boolean; error?: string }> {
  const cleanCode = String(codeInput || "").trim();
  if (!mfaToken || cleanCode.length < 6) {
    return { ok: false, error: "৬ ডিজিটের অথেনটিকেটর কোড অথবা রিকভারি কোড দিন" };
  }

  const db = getDb();
  const tokenHash = sha256Hex(mfaToken);
  const challenge = await db
    .prepare(
      "SELECT token_hash, user_id, attempts, expires_at FROM admin_mfa_challenges WHERE token_hash = ?"
    )
    .get<{ token_hash: string; user_id: number; attempts: number; expires_at: string }>(tokenHash);

  if (!challenge || new Date(challenge.expires_at).getTime() <= Date.now()) {
    return {
      ok: false,
      error: "২-ফ্যাক্টর সেশনের মেয়াদ শেষ হয়েছে। অনুগ্রহ করে আবার লগইন করুন।",
    };
  }

  if (Number(challenge.attempts) >= 5) {
    await db.prepare("DELETE FROM admin_mfa_challenges WHERE token_hash = ?").run(tokenHash);
    return {
      ok: false,
      error: "অতিরিক্ত ভুল কোডের কারণে সেশন বাতিল হয়েছে। আবার লগইন করুন।",
    };
  }

  const user = await db
    .prepare(
      "SELECT id, email, is_active, totp_secret, totp_recovery_codes FROM admin_users WHERE id = ?"
    )
    .get<{ id: number; email: string; is_active: number; totp_secret: string; totp_recovery_codes: string }>(challenge.user_id);

  if (!user) {
    return { ok: false, error: "অ্যাডমিন অ্যাকাউন্ট পাওয়া যায়নি" };
  }
  if (Number(user.is_active ?? 1) !== 1) {
    await db.prepare("DELETE FROM admin_mfa_challenges WHERE token_hash = ?").run(tokenHash);
    return { ok: false, error: "এই অ্যাকাউন্টটি নিষ্ক্রিয় করা হয়েছে।" };
  }

  const isTotpValid = verifyTotpCode(user.totp_secret, cleanCode);
  let usedRecovery = false;
  if (!isTotpValid) {
    const recovery = consumeRecoveryCode(user.totp_recovery_codes, cleanCode);
    if (!recovery.matched) {
      await db
        .prepare(
          "UPDATE admin_mfa_challenges SET attempts = attempts + 1 WHERE token_hash = ?"
        )
        .run(tokenHash);
      await logSecurityEvent("admin_mfa_failed", user.email, "Invalid TOTP or recovery code");
      return { ok: false, error: "কোডটি সঠিক নয়। আবার চেষ্টা করুন।" };
    }
    usedRecovery = true;
    await db
      .prepare(
        "UPDATE admin_users SET totp_recovery_codes = ? WHERE id = ?"
      )
      .run(recovery.remainingJson, user.id);
  }

  await db.prepare("DELETE FROM admin_mfa_challenges WHERE token_hash = ?").run(tokenHash);
  await createAdminSession(user.id);
  await logSecurityEvent(
    "admin_mfa_success",
    user.email,
    usedRecovery ? "Signed in using single-use recovery code" : "Signed in with TOTP"
  );
  redirect("/admin");
}

export async function logoutAction(): Promise<void> {
  const admin = await getCurrentAdmin();
  if (admin) {
    await logSecurityEvent("admin_logout", admin.email, "Admin signed out");
  }
  await destroyAdminSession();
  redirect("/admin/login");
}

export async function changeAdminPasswordAction(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const currentPassword = String(formData.get("currentPassword") || "");
  const newPassword = String(formData.get("newPassword") || "");
  const confirmPassword = String(formData.get("confirmPassword") || "");

  if (!currentPassword || !newPassword || !confirmPassword) {
    return { ok: false, error: "সবগুলো পাসওয়ার্ড ঘর পূরণ করুন" };
  }
  if (newPassword.length < 8) {
    return { ok: false, error: "নতুন পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে" };
  }
  if (newPassword !== confirmPassword) {
    return { ok: false, error: "নতুন পাসওয়ার্ড ও কনফার্ম পাসওয়ার্ড মেলেনি" };
  }
  if (currentPassword === newPassword) {
    return { ok: false, error: "নতুন পাসওয়ার্ড অবশ্যই বর্তমান পাসওয়ার্ড থেকে আলাদা হতে হবে" };
  }

  const db = getDb();
  const row = await db
    .prepare("SELECT password_hash, salt FROM admin_users WHERE id = ?")
    .get<{ password_hash: string; salt: string }>(admin.id);

  if (!row || !verifyPassword(currentPassword, row.salt, row.password_hash)) {
    await logSecurityEvent("admin_password_change_failed", admin.email, "Wrong current password");
    return { ok: false, error: "বর্তমান পাসওয়ার্ডটি সঠিক নয়" };
  }

  const newSalt = crypto.randomBytes(16).toString("hex");
  const newHash = hashPassword(newPassword, newSalt);
  await db
    .prepare(
      "UPDATE admin_users SET password_hash = ?, salt = ? WHERE id = ?"
    )
    .run(newHash, newSalt, admin.id);

  await revokeOtherAdminSessions(admin.id);
  await logSecurityEvent("admin_password_changed", admin.email, "Password updated & other sessions revoked");
  revalidatePath("/admin");
  return { ok: true };
}

export async function beginTotpSetupAction(): Promise<{
  ok: boolean;
  error?: string;
  secret?: string;
  otpauthUri?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const secret = generateTotpSecret();
  const otpauthUri = buildTotpUri(secret, admin.email, "Naturique Admin");
  return { ok: true, secret, otpauthUri };
}

export async function confirmTotpSetupAction(
  secret: string,
  code: string
): Promise<{ ok: boolean; error?: string; recoveryCodes?: string[] }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  if (!secret || !verifyTotpCode(secret, code)) {
    return {
      ok: false,
      error: "অথেনটিকেটর অ্যাপের ৬ ডিজিটের কোডটি সঠিক নয়। আবার যাচাই করুন।",
    };
  }

  const recoveryCodes = generateRecoveryCodes(8);
  const hashedCodes = recoveryCodes.map(hashRecoveryCode);

  const db = getDb();
  await db
    .prepare(
      "UPDATE admin_users SET totp_secret = ?, totp_enabled = 1, totp_recovery_codes = ? WHERE id = ?"
    )
    .run(secret, JSON.stringify(hashedCodes), admin.id);

  await revokeOtherAdminSessions(admin.id);
  await logSecurityEvent("admin_2fa_enabled", admin.email, "TOTP 2FA activated");
  revalidatePath("/admin");
  return { ok: true, recoveryCodes };
}

export async function disableTotpAction(
  currentPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  const row = await db
    .prepare("SELECT password_hash, salt FROM admin_users WHERE id = ?")
    .get<{ password_hash: string; salt: string }>(admin.id);

  if (!row || !verifyPassword(currentPassword, row.salt, row.password_hash)) {
    return { ok: false, error: "২-ফ্যাক্টর বন্ধ করতে সঠিক বর্তমান পাসওয়ার্ড দিন" };
  }

  await db
    .prepare(
      "UPDATE admin_users SET totp_secret = '', totp_enabled = 0, totp_recovery_codes = '' WHERE id = ?"
    )
    .run(admin.id);

  await logSecurityEvent("admin_2fa_disabled", admin.email, "TOTP 2FA disabled");
  revalidatePath("/admin");
  return { ok: true };
}
