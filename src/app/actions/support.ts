"use server";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  detectImageFormat,
  HONEYPOT_FIELD_NAME,
  isHoneypotTriggered,
  MAX_IMAGE_UPLOAD_BYTES,
  sanitizeText,
  verifyTurnstileToken,
} from "@/lib/security";

const UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "complaints");
const MESSAGES_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "messages");

export interface SupportActionResult {
  ok: boolean;
  error?: string;
  code?: string;
}

export async function submitContactMessageAction(
  formData: FormData
): Promise<SupportActionResult> {
  if (isHoneypotTriggered(formData.get(HONEYPOT_FIELD_NAME))) {
    return { ok: false, error: "অনুরোধটি যাচাই করা যায়নি" };
  }
  const turnstile = await verifyTurnstileToken(
    String(formData.get("cf-turnstile-response") || "")
  );
  if (!turnstile.ok) {
    return { ok: false, error: turnstile.error };
  }

  const name = sanitizeText(formData.get("name"), 80);
  const phone = String(formData.get("phone") || "").trim().replace(/\s+/g, "");
  const email = sanitizeText(formData.get("email"), 120);
  const subject = sanitizeText(formData.get("subject") || "পণ্য সম্পর্কে তথ্য", 120);
  const message = sanitizeText(formData.get("message"), 2000, true);
  const file = formData.get("image");

  if (name.length < 2) {
    return { ok: false, error: "আপনার পূর্ণ নাম লিখুন" };
  }
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) {
    return { ok: false, error: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)" };
  }
  if (message.length < 5) {
    return { ok: false, error: "আপনার বার্তাটি আরেকটু বিস্তারিত লিখুন" };
  }

  let imagePath = "";
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return { ok: false, error: "ছবির সাইজ সর্বোচ্চ ৪ মেগাবাইটের মধ্যে হতে হবে" };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(buffer);
    if (!detected) {
      return {
        ok: false,
        error: "অবৈধ ফাইল! শুধুমাত্র আসল JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে",
      };
    }
    fs.mkdirSync(MESSAGES_UPLOAD_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}${detected.ext}`;
    fs.writeFileSync(path.join(MESSAGES_UPLOAD_DIR, filename), buffer);
    imagePath = `/uploads/messages/${filename}`;
  }

  const db = getDb();
  db.prepare(`
    INSERT INTO contact_messages (name, phone, email, subject, message, image_path, status)
    VALUES (?, ?, ?, ?, ?, ?, 'new')
  `).run(name, phone, email, subject, message, imagePath);

  revalidatePath("/admin");
  return { ok: true };
}

export async function submitComplaintAction(
  formData: FormData
): Promise<SupportActionResult> {
  if (isHoneypotTriggered(formData.get(HONEYPOT_FIELD_NAME))) {
    return { ok: false, error: "অনুরোধটি যাচাই করা যায়নি" };
  }
  const turnstile = await verifyTurnstileToken(
    String(formData.get("cf-turnstile-response") || "")
  );
  if (!turnstile.ok) {
    return { ok: false, error: turnstile.error };
  }

  const name = sanitizeText(formData.get("name"), 80);
  const phone = String(formData.get("phone") || "").trim().replace(/\s+/g, "");
  const orderCode = sanitizeText(formData.get("order_code"), 40);
  const category = sanitizeText(formData.get("category") || "পণ্যের মান", 80);
  const details = sanitizeText(formData.get("details"), 2000, true);
  const file = formData.get("image");

  if (name.length < 2) {
    return { ok: false, error: "আপনার পূর্ণ নাম লিখুন" };
  }
  if (!/^(\+?88)?01[3-9]\d{8}$/.test(phone)) {
    return { ok: false, error: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 017XXXXXXXX)" };
  }
  if (details.length < 10) {
    return { ok: false, error: "অনুগ্রহ করে সমস্যার বিস্তারিত বিবরণ লিখুন" };
  }

  let imagePath = "";
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return { ok: false, error: "ছবির সাইজ সর্বোচ্চ ৪ মেগাবাইটের মধ্যে হতে হবে" };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(buffer);
    if (!detected) {
      return {
        ok: false,
        error: "অবৈধ ফাইল! শুধুমাত্র আসল JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে",
      };
    }
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    const filename = `${crypto.randomUUID()}${detected.ext}`;
    const fullPath = path.join(UPLOAD_DIR, filename);
    fs.writeFileSync(fullPath, buffer);
    imagePath = `/uploads/complaints/${filename}`;
  }

  const complaintCode = `CMP-${crypto.randomInt(100000, 999999)}`;
  const db = getDb();
  db.prepare(`
    INSERT INTO complaints (
      complaint_code, name, phone, order_code, category, details, image_path, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 'pending')
  `).run(complaintCode, name, phone, orderCode, category, details, imagePath);

  revalidatePath("/admin");
  return { ok: true, code: complaintCode };
}

export async function updateContactMessageStatusAction(
  messageId: number,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  if (!["new", "read", "replied"].includes(status)) {
    return { ok: false, error: "অবৈধ স্ট্যাটাস" };
  }
  const db = getDb();
  db.prepare("UPDATE contact_messages SET status = ? WHERE id = ?").run(
    status,
    Number(messageId)
  );
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateComplaintStatusAction(
  complaintId: number,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  if (!["pending", "reviewing", "resolved"].includes(status)) {
    return { ok: false, error: "অবৈধ স্ট্যাটাস" };
  }
  const db = getDb();
  db.prepare("UPDATE complaints SET status = ? WHERE id = ?").run(
    status,
    Number(complaintId)
  );
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteContactMessageAction(
  messageId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  db.prepare("DELETE FROM contact_messages WHERE id = ?").run(Number(messageId));
  revalidatePath("/admin");
  return { ok: true };
}

export async function pruneOldContactMessagesAction(): Promise<{
  ok: boolean;
  deleted?: number;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  const res = db
    .prepare(
      "DELETE FROM contact_messages WHERE datetime(created_at) < datetime('now', '-30 days')"
    )
    .run();
  revalidatePath("/admin");
  return { ok: true, deleted: Number(res.changes || 0) };
}

export async function deleteComplaintAction(
  complaintId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  db.prepare("DELETE FROM complaints WHERE id = ?").run(Number(complaintId));
  revalidatePath("/admin");
  return { ok: true };
}

export async function pruneOldComplaintsAction(): Promise<{
  ok: boolean;
  deleted?: number;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin) return { ok: false, error: "অনুমতি নেই" };

  const db = getDb();
  const res = db
    .prepare(
      "DELETE FROM complaints WHERE status = 'resolved' AND datetime(created_at) < datetime('now', '-30 days')"
    )
    .run();
  revalidatePath("/admin");
  return { ok: true, deleted: Number(res.changes || 0) };
}
