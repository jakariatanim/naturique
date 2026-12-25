"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { getAuth0Config } from "@/lib/auth0-config";
import {
  createCustomerSession,
  destroyCustomerSession,
  getCurrentCustomer,
  upsertCustomerByPhone,
  upsertCustomerBySocial,
  type CustomerUser,
} from "@/lib/customer-auth";
import { CUSTOM_UNION_OPTION } from "@/lib/bd-locations";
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
  sha256Hex,
} from "@/lib/security";

const MAX_SAVED_ADDRESSES = 3;

export interface SendOtpResult {
  ok: boolean;
  error?: string;
  isSandbox?: boolean;
  devPreviewCode?: string;
  phone?: string;
}

export async function sendCustomerOtpAction(
  rawPhone: string,
  honeypot?: string
): Promise<SendOtpResult> {
  if (isHoneypotTriggered(honeypot)) {
    return { ok: false, error: "অনুরোধটি যাচাই করা যায়নি" };
  }

  const phone = normalizeBdPhone(rawPhone);
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return {
      ok: false,
      error: "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)",
    };
  }

  const rateKey = `otp_send:${phone}`;
  const rate = await checkRateLimit(rateKey, 5, 10);
  if (!rate.allowed) {
    return {
      ok: false,
      error: `অনেকবার ওটিপি অনুরোধ করা হয়েছে। ${rate.remainingMinutes} মিনিট পর আবার চেষ্টা করুন।`,
    };
  }

  const code = String(crypto.randomInt(100000, 999999));
  const codeHash = sha256Hex(`naturique_otp:${phone}:${code}`);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  const db = getDb();
  await db.prepare("DELETE FROM otp_codes WHERE phone = ?").run(phone);
  await db
    .prepare(
      "INSERT INTO otp_codes (phone, code_hash, attempts, expires_at) VALUES (?, ?, 0, ?)"
    )
    .run(phone, codeHash, expiresAt);

  await recordFailedAttempt(rateKey, 5, 10);

  const smsApiKey = process.env.SMS_PROVIDER_API_KEY?.trim();
  if (!smsApiKey) {
    if (process.env.NODE_ENV === "production") {
      return {
        ok: false,
        error: "SMS গেটওয়ে কনফিগার করা হয়নি। অনুগ্রহ করে পরে চেষ্টা করুন।",
      };
    }
    // Dev / Sandbox mode only: no live SMS gateway configured
    return {
      ok: true,
      phone,
      isSandbox: true,
      devPreviewCode: code,
    };
  }

  // Production hook: integrate live BD SMS gateway here using process.env.SMS_PROVIDER_API_KEY
  await logSecurityEvent("otp_sent", phone, "OTP generated for SMS delivery");
  return {
    ok: true,
    phone,
    isSandbox: false,
  };
}

export async function verifyCustomerOtpAction(
  rawPhone: string,
  rawCode: string
): Promise<{
  ok: boolean;
  error?: string;
  customer?: CustomerUser;
  addresses?: CustomerAddressRecord[];
  orders?: OrderRecord[];
}> {
  const phone = normalizeBdPhone(rawPhone);
  const code = String(rawCode || "").trim().replace(/\s+/g, "");

  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return { ok: false, error: "সঠিক মোবাইল নম্বর দিন" };
  }
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, error: "৬ ডিজিটের ওটিপি কোড লিখুন" };
  }

  const db = getDb();
  const row = await db
    .prepare(
      "SELECT id, code_hash, attempts, expires_at FROM otp_codes WHERE phone = ? ORDER BY id DESC LIMIT 1"
    )
    .get<{ id: number; code_hash: string; attempts: number; expires_at: string }>(phone);

  if (!row || new Date(row.expires_at).getTime() <= Date.now()) {
    return {
      ok: false,
      error: "ওটিপি কোডের মেয়াদ শেষ হয়ে গেছে। অনুগ্রহ করে নতুন ওটিপি পাঠান।",
    };
  }

  if (Number(row.attempts) >= 5) {
    await db.prepare("DELETE FROM otp_codes WHERE id = ?").run(row.id);
    return {
      ok: false,
      error: "অতিরিক্ত ভুল কোড দেওয়ার কারণে ওটিপি বাতিল হয়েছে। নতুন ওটিপি পাঠান।",
    };
  }

  const candidateHash = sha256Hex(`naturique_otp:${phone}:${code}`);
  const candBuf = Buffer.from(candidateHash, "hex");
  const expectedBuf = Buffer.from(row.code_hash, "hex");
  const matches =
    candBuf.length === expectedBuf.length &&
    crypto.timingSafeEqual(candBuf, expectedBuf);

  if (!matches) {
    await db
      .prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?")
      .run(row.id);
    return { ok: false, error: "ওটিপি কোডটি সঠিক নয়। আবার যাচাই করুন।" };
  }

  await db.prepare("DELETE FROM otp_codes WHERE phone = ?").run(phone);
  await clearRateLimit(`otp_send:${phone}`);

  const customer = await upsertCustomerByPhone(phone);
  await createCustomerSession(customer.id);
  await logSecurityEvent("customer_otp_login", phone, "Customer logged in via mobile OTP");

  const addresses = await dbGetCustomerAddresses(customer.id);
  const orders = await dbGetCustomerOrders(customer.id, customer.phone);

  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true, customer, addresses, orders };
}

/**
 * Sandbox social sign-in ONLY allowed when Auth0 live OAuth credentials are NOT configured.
 * Refuses to run when AUTH0_DOMAIN / CLIENT_ID / CLIENT_SECRET are set.
 */
export async function sandboxSocialLoginAction(input: {
  provider: "google" | "facebook";
  name: string;
  email: string;
}): Promise<{
  ok: boolean;
  error?: string;
  customer?: CustomerUser;
  addresses?: CustomerAddressRecord[];
  orders?: OrderRecord[];
}> {
  if (process.env.NODE_ENV === "production") {
    return {
      ok: false,
      error: "স্যান্ডবক্স সোশ্যাল লগইন প্রোডাকশনে বন্ধ আছে।",
    };
  }
  const auth0 = getAuth0Config();
  if (auth0.configured) {
    return {
      ok: false,
      error: "লাইভ OAuth চালু আছে। অনুগ্রহ করে মূল Google/Facebook বাটন ব্যবহার করুন।",
    };
  }

  const name = sanitizeText(input.name, 80);
  const email = sanitizeText(input.email, 120).toLowerCase();
  if (name.length < 2) {
    return { ok: false, error: "আপনার নাম লিখুন" };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "সঠিক ইমেইল ঠিকানা লিখুন" };
  }

  const customer = await upsertCustomerBySocial({
    provider: input.provider,
    name,
    email,
    providerSub: `sandbox_${input.provider}_${sha256Hex(email).slice(0, 12)}`,
  });
  await createCustomerSession(customer.id);
  await logSecurityEvent(
    "customer_sandbox_social_login",
    email,
    `Sandbox ${input.provider} login (Auth0 env not set)`
  );

  const addresses = await dbGetCustomerAddresses(customer.id);
  const orders = await dbGetCustomerOrders(customer.id, customer.phone);

  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true, customer, addresses, orders };
}

export async function customerLogoutAction(): Promise<{ ok: boolean }> {
  await destroyCustomerSession();
  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true };
}

export async function updateCustomerProfileAction(
  formData: FormData
): Promise<{ ok: boolean; error?: string; customer?: CustomerUser }> {
  const current = await getCurrentCustomer();
  if (!current) {
    return { ok: false, error: "প্রোফাইল আপডেট করতে প্রথমে লগইন করুন" };
  }

  const name = sanitizeText(formData.get("name"), 80);
  const rawPhone = String(formData.get("phone") || "").trim();
  const phone = rawPhone ? normalizeBdPhone(rawPhone) : "";
  const email = sanitizeText(formData.get("email"), 120).toLowerCase();

  if (name.length < 2) {
    return { ok: false, error: "আপনার পূর্ণ নাম লিখুন" };
  }
  if (phone && !/^01[3-9]\d{8}$/.test(phone)) {
    return {
      ok: false,
      error: "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন",
    };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "সঠিক ইমেইল ঠিকানা লিখুন" };
  }

  const db = getDb();
  try {
    await db
      .prepare(`
      UPDATE customers
      SET name = ?,
          phone = COALESCE(NULLIF(?, ''), phone),
          email = COALESCE(NULLIF(?, ''), email),
          updated_at = datetime('now')
      WHERE id = ?
    `)
      .run(name, phone, email, current.id);
  } catch {
    return {
      ok: false,
      error: "এই মোবাইল নম্বর বা ইমেইলটি ইতোমধ্যেই অন্য অ্যাকাউন্টে ব্যবহৃত হচ্ছে",
    };
  }

  const updated = await getCurrentCustomer();
  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true, customer: updated ?? current };
}

export interface SaveAddressInput {
  label: string;
  recipientName: string;
  phone: string;
  division: string;
  district: string;
  thana: string;
  unionName: string;
  detailAddress: string;
  deliveryArea: "inside_dhaka" | "outside_dhaka";
  isDefault?: boolean;
}

export async function saveCustomerAddressAction(
  input: SaveAddressInput
): Promise<{
  ok: boolean;
  error?: string;
  address?: CustomerAddressRecord;
  addresses?: CustomerAddressRecord[];
}> {
  const current = await getCurrentCustomer();
  if (!current) {
    return { ok: false, error: "ঠিকানা সেভ করতে প্রথমে লগইন করুন" };
  }

  const db = getDb();
  const countRow = await db
    .prepare(
      "SELECT COUNT(*) as cnt FROM customer_addresses WHERE customer_id = ?"
    )
    .get<{ cnt: number }>(current.id);

  if (Number(countRow?.cnt || 0) >= MAX_SAVED_ADDRESSES) {
    return {
      ok: false,
      error:
        "আপনি সর্বোচ্চ ৩টি ডেলিভারি ঠিকানা সেভ করতে পারবেন। নতুন ঠিকানা যোগ করতে আগে পুরনো একটি মুছে ফেলুন।",
    };
  }

  const label = sanitizeText(input.label || "বাসা", 30) || "বাসা";
  const recipientName = sanitizeText(input.recipientName, 80);
  const phone = normalizeBdPhone(input.phone);
  const division = sanitizeText(input.division, 50);
  const district = sanitizeText(input.district, 50);
  const thana = sanitizeText(input.thana, 60);
  const rawUnionName = sanitizeText(input.unionName, 80);
  const unionName = rawUnionName === CUSTOM_UNION_OPTION ? "" : rawUnionName;
  const detailAddress = sanitizeText(input.detailAddress, 250);
  const deliveryArea =
    input.deliveryArea === "outside_dhaka" ? "outside_dhaka" : "inside_dhaka";

  if (recipientName.length < 2) {
    return { ok: false, error: "প্রাপকের পূর্ণ নাম লিখুন" };
  }
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return { ok: false, error: "সঠিক ১১ ডিজিটের মোবাইল নম্বর দিন" };
  }
  if (!division || !district || !thana || !unionName) {
    return {
      ok: false,
      error: "বিভাগ, জেলা, থানা এবং ইউনিয়ন নির্বাচন করুন",
    };
  }
  if (detailAddress.length < 4) {
    return {
      ok: false,
      error: "গ্রাম, সেক্টর, রোড বা বাড়ি নম্বরসহ বিস্তারিত ঠিকানা লিখুন",
    };
  }

  const shouldBeDefault =
    Boolean(input.isDefault) || Number(countRow?.cnt || 0) === 0;
  if (shouldBeDefault) {
    await db
      .prepare(
        "UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?"
      )
      .run(current.id);
  }

  const res = await db
    .prepare(`
      INSERT INTO customer_addresses (
        customer_id, label, recipient_name, phone, division, district, thana,
        union_name, detail_address, delivery_area, is_default
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      current.id,
      label,
      recipientName,
      phone,
      division,
      district,
      thana,
      unionName,
      detailAddress,
      deliveryArea,
      shouldBeDefault ? 1 : 0
    );

  // Also backfill customer profile name/phone if empty
  await db
    .prepare(`
    UPDATE customers
    SET name = CASE WHEN name = '' THEN ? ELSE name END,
        updated_at = datetime('now')
    WHERE id = ?
  `)
    .run(recipientName, current.id);

  const addresses = await dbGetCustomerAddresses(current.id);
  const created = addresses.find((a) => a.id === Number(res.lastInsertRowid));

  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true, address: created, addresses };
}

export async function deleteCustomerAddressAction(
  addressId: number
): Promise<{ ok: boolean; error?: string; addresses?: CustomerAddressRecord[] }> {
  const current = await getCurrentCustomer();
  if (!current) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  const res = await db
    .prepare("DELETE FROM customer_addresses WHERE id = ? AND customer_id = ?")
    .run(Number(addressId), current.id);

  if (Number(res.changes) === 0) {
    return { ok: false, error: "ঠিকানাটি খুঁজে পাওয়া যায়নি" };
  }

  // Ensure one remaining address is default if any exist
  const remaining = await dbGetCustomerAddresses(current.id);
  if (remaining.length > 0 && !remaining.some((a) => a.is_default)) {
    await db
      .prepare("UPDATE customer_addresses SET is_default = 1 WHERE id = ?")
      .run(remaining[0].id);
  }

  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true, addresses: await dbGetCustomerAddresses(current.id) };
}

export async function setDefaultCustomerAddressAction(
  addressId: number
): Promise<{ ok: boolean; error?: string; addresses?: CustomerAddressRecord[] }> {
  const current = await getCurrentCustomer();
  if (!current) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  const target = await db
    .prepare("SELECT id FROM customer_addresses WHERE id = ? AND customer_id = ?")
    .get<{ id: number }>(Number(addressId), current.id);

  if (!target) {
    return { ok: false, error: "ঠিকানাটি খুঁজে পাওয়া যায়নি" };
  }

  await db
    .prepare(
      "UPDATE customer_addresses SET is_default = 0 WHERE customer_id = ?"
    )
    .run(current.id);
  await db
    .prepare("UPDATE customer_addresses SET is_default = 1 WHERE id = ?")
    .run(target.id);

  revalidatePath("/checkout");
  revalidatePath("/profile");
  return { ok: true, addresses: await dbGetCustomerAddresses(current.id) };
}
