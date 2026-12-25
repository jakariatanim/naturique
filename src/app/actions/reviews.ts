"use server";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb, type ReviewRecord } from "@/lib/db";
import {
  detectImageFormat,
  HONEYPOT_FIELD_NAME,
  isHoneypotTriggered,
  MAX_IMAGE_UPLOAD_BYTES,
  sanitizeText,
  verifyTurnstileToken,
} from "@/lib/security";

export interface SubmitReviewResult {
  ok: boolean;
  error?: string;
  review?: ReviewRecord;
}

export async function submitReviewAction(
  formData: FormData
): Promise<SubmitReviewResult> {
  if (isHoneypotTriggered(formData.get(HONEYPOT_FIELD_NAME))) {
    return { ok: false, error: "অনুরোধটি যাচাই করা যায়নি" };
  }
  const turnstile = await verifyTurnstileToken(
    String(formData.get("cf-turnstile-response") || "")
  );
  if (!turnstile.ok) {
    return { ok: false, error: turnstile.error };
  }

  const customerName = sanitizeText(formData.get("customerName"), 80);
  const location = sanitizeText(formData.get("location"), 100);
  const comment = sanitizeText(formData.get("comment"), 1000, true);
  const rawProductId = formData.get("productId");
  const productId =
    rawProductId && Number(rawProductId) > 0 ? Number(rawProductId) : null;
  const productName = sanitizeText(formData.get("productName"), 120);

  const rawRating = Number(formData.get("rating"));
  const roundedRating = Math.round(rawRating * 2) / 2;
  if (
    !Number.isFinite(roundedRating) ||
    roundedRating < 1 ||
    roundedRating > 5
  ) {
    return { ok: false, error: "অনুগ্রহ করে ১ থেকে ৫ স্টারের মধ্যে রেটিং দিন" };
  }
  if (customerName.length < 2) {
    return { ok: false, error: "অনুগ্রহ করে আপনার নাম লিখুন" };
  }
  if (location.length < 2) {
    return { ok: false, error: "অনুগ্রহ করে আপনার এলাকা বা ঠিকানা লিখুন" };
  }
  if (comment.length < 8) {
    return { ok: false, error: "অনুগ্রহ করে কমপক্ষে ৮ অক্ষরে আপনার অভিজ্ঞতা লিখুন" };
  }

  let imagePath = "";
  const file = formData.get("image");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_IMAGE_UPLOAD_BYTES) {
      return {
        ok: false,
        error: "ছবির সাইজ সর্বোচ্চ ৪ মেগাবাইট হতে পারবে",
      };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const detected = detectImageFormat(buffer);
    if (!detected) {
      return {
        ok: false,
        error: "অবৈধ ফাইল! শুধু আসল JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে",
      };
    }
    const uploadDir = path.join(process.cwd(), "public", "uploads", "reviews");
    fs.mkdirSync(uploadDir, { recursive: true });
    const filename = `${crypto.randomUUID()}${detected.ext}`;
    const targetPath = path.join(uploadDir, filename);
    fs.writeFileSync(targetPath, buffer);
    imagePath = `/uploads/reviews/${filename}`;
  }

  const db = getDb();
  const result = db
    .prepare(`
      INSERT INTO reviews (
        product_id, product_name, customer_name, location, rating, comment, image_path, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'approved')
    `)
    .run(
      productId,
      productName || (productId ? "" : "Naturique গ্রাহক"),
      customerName,
      location,
      roundedRating,
      comment,
      imagePath
    );

  const insertedId = Number(result.lastInsertRowid);
  const createdReview: ReviewRecord = {
    id: insertedId,
    product_id: productId,
    product_name: productName || (productId ? "" : "Naturique গ্রাহক"),
    customer_name: customerName,
    location,
    rating: roundedRating,
    comment,
    image_path: imagePath,
    status: "approved",
    created_at: new Date().toISOString(),
  };

  revalidatePath("/");
  revalidatePath("/admin");
  if (productId) {
    revalidatePath(`/product/${productId}`);
  }

  return { ok: true, review: createdReview };
}

export async function updateReviewStatusAction(
  reviewId: number,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return { ok: false, error: "অনুমতি নেই" };
  }
  const safeStatus = status === "hidden" ? "hidden" : "approved";
  const db = getDb();
  db.prepare("UPDATE reviews SET status = ? WHERE id = ?").run(
    safeStatus,
    Number(reviewId)
  );
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteReviewAction(
  reviewId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return { ok: false, error: "অনুমতি নেই" };
  }
  const db = getDb();
  db.prepare("DELETE FROM reviews WHERE id = ?").run(Number(reviewId));
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}
