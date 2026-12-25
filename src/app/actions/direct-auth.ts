"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { hashPassword, verifyPassword } from "@/lib/auth";
import {
  createCustomerSession,
  upsertCustomerBySocial,
  type CustomerUser,
} from "@/lib/customer-auth";
import {
  dbGetCustomerAddresses,
  dbGetCustomerOrders,
  getDb,
  type CustomerAddressRecord,
  type OrderRecord,
} from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import {
  checkRateLimit,
  clearRateLimit,
  isHoneypotTriggered,
  logSecurityEvent,
  recordFailedAttempt,
  sanitizeText,
  verifyTurnstileToken,
} from "@/lib/security";

export interface DirectAuthResult {
  ok: boolean;
  error?: string;
  customer?: CustomerUser;
  addresses?: CustomerAddressRecord[];
  orders?: OrderRecord[];
}

function isEmail(val: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
}

export async function registerCustomerPasswordAction(input: {
  name: string;
  identifier: string; // email or BD phone
  password: string;
  honeypot?: string;
  turnstileToken?: string;
}): Promise<DirectAuthResult> {
  if (isHoneypotTriggered(input.honeypot)) {
    return { ok: false, error: "অনুরোধটি গ্রহণ করা যায়নি" };
  }

  const tsRes = await verifyTurnstileToken(input.turnstileToken);
  if (!tsRes.ok) {
    return {
      ok: false,
      error: tsRes.error || "হিউম্যান ভেরিফিকেশন সম্পন্ন হয়নি। আবার চেষ্টা করুন।",
    };
  }

  const name = sanitizeText(input.name, 80);
  const rawId = sanitizeText(input.identifier, 120).toLowerCase();
  const password = String(input.password || "");

  if (name.length < 2) {
    return { ok: false, error: "আপনার পূর্ণ নাম লিখুন" };
  }
  if (password.length < 6) {
    return { ok: false, error: "পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে" };
  }

  const emailMode = isEmail(rawId);
  const phone = emailMode ? null : normalizeBdPhone(rawId);
  const email = emailMode ? rawId : null;

  if (!emailMode && (!phone || !/^01[3-9]\d{8}$/.test(phone))) {
    return { ok: false, error: "সঠিক ইমেইল অথবা ১১ ডিজিটের মোবাইল নম্বর দিন" };
  }

  const db = getDb();
  const existing = email
    ? await db.prepare("SELECT id FROM customers WHERE email = ?").get(email)
    : await db.prepare("SELECT id FROM customers WHERE phone = ?").get(phone);

  if (existing) {
    return {
      ok: false,
      error: "এই ইমেইল বা মোবাইল নম্বর দিয়ে আগেই অ্যাকাউন্ট খোলা আছে। অনুগ্রহ করে লগইন করুন।",
    };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, salt);

  const result = await db
    .prepare(
      "INSERT INTO customers (phone, email, name, password_hash, salt, auth_provider) VALUES (?, ?, ?, ?, ?, 'password')"
    )
    .run(phone, email, name, passwordHash, salt);

  const customerId = Number(result.lastInsertRowid);
  const customer: CustomerUser = {
    id: customerId,
    phone: phone || "",
    email: email || "",
    name,
    avatar_url: "",
    auth_provider: "password",
  };

  await createCustomerSession(customerId);
  await logSecurityEvent("customer_register", email || phone || "", "Password account created");
  revalidatePath("/profile");
  revalidatePath("/checkout");

  return { ok: true, customer, addresses: [], orders: [] };
}

export async function loginCustomerPasswordAction(input: {
  identifier: string;
  password: string;
  honeypot?: string;
  turnstileToken?: string;
}): Promise<DirectAuthResult> {
  if (isHoneypotTriggered(input.honeypot)) {
    return { ok: false, error: "অনুরোধটি গ্রহণ করা যায়নি" };
  }

  const tsRes = await verifyTurnstileToken(input.turnstileToken);
  if (!tsRes.ok) {
    return {
      ok: false,
      error: tsRes.error || "হিউম্যান ভেরিফিকেশন সম্পন্ন হয়নি। আবার চেষ্টা করুন।",
    };
  }

  const rawId = sanitizeText(input.identifier, 120).toLowerCase();
  const password = String(input.password || "");
  if (!rawId || !password) {
    return { ok: false, error: "ইমেইল/মোবাইল এবং পাসওয়ার্ড দিন" };
  }

  const emailMode = isEmail(rawId);
  const lookup = emailMode ? rawId : normalizeBdPhone(rawId);
  const rateKey = `cust_pwd:${lookup}`;
  const limit = await checkRateLimit(rateKey, 5, 15);
  if (!limit.allowed) {
    return {
      ok: false,
      error: `অনেকবার ভুল চেষ্টার কারণে অ্যাকাউন্টটি ${limit.remainingMinutes} মিনিটের জন্য লক করা হয়েছে`,
    };
  }

  const db = getDb();
  const row = await (emailMode
    ? db
        .prepare(
          "SELECT id, phone, email, name, avatar_url, auth_provider, password_hash, salt FROM customers WHERE email = ?"
        )
        .get<{
          id: number;
          phone: string | null;
          email: string | null;
          name: string;
          avatar_url: string;
          auth_provider: string;
          password_hash: string;
          salt: string;
        }>(lookup)
    : db
        .prepare(
          "SELECT id, phone, email, name, avatar_url, auth_provider, password_hash, salt FROM customers WHERE phone = ?"
        )
        .get<{
          id: number;
          phone: string | null;
          email: string | null;
          name: string;
          avatar_url: string;
          auth_provider: string;
          password_hash: string;
          salt: string;
        }>(lookup));

  if (
    !row ||
    !row.password_hash ||
    !row.salt ||
    !verifyPassword(password, row.salt, row.password_hash)
  ) {
    await recordFailedAttempt(rateKey, 5, 15);
    return { ok: false, error: "ইমেইল/মোবাইল অথবা পাসওয়ার্ড সঠিক নয়" };
  }

  await clearRateLimit(rateKey);
  await createCustomerSession(Number(row.id));
  await logSecurityEvent("customer_login", lookup, "Password login success");

  const customer: CustomerUser = {
    id: Number(row.id),
    phone: String(row.phone || ""),
    email: String(row.email || ""),
    name: String(row.name || ""),
    avatar_url: String(row.avatar_url || ""),
    auth_provider:
      row.auth_provider === "google" ||
      row.auth_provider === "facebook" ||
      row.auth_provider === "otp"
        ? row.auth_provider
        : "password",
  };

  revalidatePath("/profile");
  revalidatePath("/checkout");
  return {
    ok: true,
    customer,
    addresses: await dbGetCustomerAddresses(customer.id),
    orders: await dbGetCustomerOrders(customer.id),
  };
}

/**
 * Verifies a Google OAuth 2.0 id_token JWT server-side via Google's tokeninfo endpoint.
 */
export async function verifyDirectGoogleLoginAction(
  idToken: string
): Promise<DirectAuthResult> {
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  if (!clientId) {
    return {
      ok: false,
      error: "NEXT_PUBLIC_GOOGLE_CLIENT_ID কনফিগার করা হয়নি।",
    };
  }
  if (!idToken || idToken.length < 40) {
    return { ok: false, error: "Google টোকেন সঠিক নয়" };
  }

  try {
    const res = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`,
      { cache: "no-store" }
    );
    if (!res.ok) {
      return { ok: false, error: "Google টোকেন যাচাই করা যায়নি" };
    }
    const payload = (await res.json()) as {
      aud?: string;
      sub?: string;
      email?: string;
      email_verified?: string | boolean;
      name?: string;
      picture?: string;
    };

    if (payload.aud !== clientId) {
      return { ok: false, error: "Google Client ID মেলেনি" };
    }
    const emailVerified =
      payload.email_verified === true || payload.email_verified === "true";
    if (!payload.email || !emailVerified || !payload.sub) {
      return { ok: false, error: "আপনার Google ইমেইলটি ভেরিফায়েড নয়" };
    }

    const customer = await upsertCustomerBySocial({
      provider: "google",
      providerSub: payload.sub,
      email: payload.email.toLowerCase(),
      name: payload.name || payload.email.split("@")[0],
      avatarUrl: payload.picture || "",
    });
    await createCustomerSession(customer.id);
    await logSecurityEvent("customer_social_login", payload.email, "Direct Google OAuth 2.0");

    revalidatePath("/profile");
    revalidatePath("/checkout");
    return {
      ok: true,
      customer,
      addresses: await dbGetCustomerAddresses(customer.id),
      orders: await dbGetCustomerOrders(customer.id),
    };
  } catch {
    return { ok: false, error: "Google লগইন যাচাইয়ে সমস্যা হয়েছে" };
  }
}

/**
 * Verifies a Meta/Facebook JS SDK accessToken server-side via Graph API.
 */
export async function verifyDirectFacebookLoginAction(
  accessToken: string
): Promise<DirectAuthResult> {
  const appId = process.env.NEXT_PUBLIC_FACEBOOK_APP_ID?.trim();
  if (!appId) {
    return {
      ok: false,
      error: "NEXT_PUBLIC_FACEBOOK_APP_ID কনফিগার করা হয়নি।",
    };
  }
  if (!accessToken || accessToken.length < 20) {
    return { ok: false, error: "Facebook টোকেন সঠিক নয়" };
  }

  try {
    const res = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${encodeURIComponent(accessToken)}`,
      { cache: "no-store" }
    );
    if (!res.ok) {
      return { ok: false, error: "Facebook অ্যাকাউন্ট যাচাই করা যায়নি" };
    }
    const profile = (await res.json()) as {
      id?: string;
      name?: string;
      email?: string;
      picture?: { data?: { url?: string } };
    };

    if (!profile.id || !profile.name) {
      return { ok: false, error: "Facebook প্রোফাইল তথ্য পাওয়া যায়নি" };
    }

    const email = (profile.email || "").toLowerCase();
    const customer = await upsertCustomerBySocial({
      provider: "facebook",
      providerSub: profile.id,
      email: email || `${profile.id}@facebook.local`,
      name: profile.name,
      avatarUrl: profile.picture?.data?.url || "",
    });
    await createCustomerSession(customer.id);
    await logSecurityEvent("customer_social_login", email || profile.id, "Direct Facebook SDK");

    revalidatePath("/profile");
    revalidatePath("/checkout");
    return {
      ok: true,
      customer,
      addresses: await dbGetCustomerAddresses(customer.id),
      orders: await dbGetCustomerOrders(customer.id),
    };
  } catch {
    return { ok: false, error: "Facebook লগইন যাচাইয়ে সমস্যা হয়েছে" };
  }
}
