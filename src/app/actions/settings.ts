"use server";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { serverHasPermission } from "@/lib/permissions-server";
import { detectImageFormat, logSecurityEvent } from "@/lib/security";

const HERO_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "hero");
const MAX_HERO_IMAGE_BYTES = 4 * 1024 * 1024;

async function saveHeroUploadedImage(file: File, slot: number): Promise<string> {
  if (file.size === 0) return "";
  if (file.size > MAX_HERO_IMAGE_BYTES) {
    throw new Error(`স্লাইড ${slot}-এর ছবি ৪ MB-এর বেশি হতে পারবে না`);
  }
  const buffer = Buffer.from(await file.arrayBuffer());
  const format = detectImageFormat(buffer);
  if (!format) {
    throw new Error(
      `স্লাইড ${slot}-এর জন্য শুধু JPG, PNG বা WebP ছবি আপলোড করুন`
    );
  }
  fs.mkdirSync(HERO_UPLOAD_DIR, { recursive: true });
  const filename = `hero-${slot}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${format.ext}`;
  fs.writeFileSync(path.join(HERO_UPLOAD_DIR, filename), buffer);
  return `/uploads/hero/${filename}`;
}

export async function updateHeroSettingsAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "settings:manage")) {
    return { ok: false, error: "সেটিংস পরিবর্তনের অনুমতি আপনার নেই" };
  }

  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO site_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  const textKeys = [
    "hero_eyebrow",
    "hero_title_line1",
    "hero_title_line2",
    "story_title",
    "story_body",
  ];
  for (const key of textKeys) {
    if (formData.has(key)) {
      stmt.run(key, String(formData.get(key) ?? "").trim());
    }
  }

  try {
    for (let i = 1; i <= 4; i++) {
      const titleKey = `hero_card_${i}_title`;
      const hrefKey = `hero_card_${i}_href`;
      const imageKey = `hero_card_${i}_image`;
      const fileEntry = formData.get(`hero_card_${i}_file`);

      if (formData.has(titleKey)) {
        stmt.run(titleKey, String(formData.get(titleKey) ?? "").trim());
      }
      if (formData.has(hrefKey)) {
        const rawHref = String(formData.get(hrefKey) ?? "").trim();
        const safeHref = rawHref.startsWith("/") ? rawHref : "/shop";
        stmt.run(hrefKey, safeHref);
      }

      if (fileEntry instanceof File && fileEntry.size > 0) {
        const savedPath = await saveHeroUploadedImage(fileEntry, i);
        if (savedPath) stmt.run(imageKey, savedPath);
      } else if (formData.has(imageKey)) {
        const val = String(formData.get(imageKey) ?? "").trim();
        if (val) stmt.run(imageKey, val);
      }
    }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "ছবি আপলোড করা যায়নি",
    };
  }

  logSecurityEvent("hero_updated", admin.email, "Updated hero section settings");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateSettingsAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "settings:manage")) {
    return { ok: false, error: "সেটিংস পরিবর্তনের অনুমতি আপনার নেই" };
  }

  const allowedKeys = [
    // Store & Delivery
    "site_name",
    "site_tagline",
    "phone",
    "whatsapp",
    "email",
    "address",
    "business_hours",
    "delivery_inside_dhaka",
    "delivery_outside_dhaka",
    "delivery_time_inside",
    "delivery_time_outside",
    "free_delivery_threshold",
    "announcement_bar",
    "announcement_active",
    // Homepage & Content
    "hero_title",
    "hero_subtitle",
    "hero_cta_text",
    "story_title",
    "story_body",
    // Combo & Offers
    "combo_banner_title",
    "combo_banner_subtitle",
    "combo_banner_cta",
    "custom_combo_title",
    "custom_combo_subtitle",
    "offers_tagline",
    // Policies & FAQ
    "faq_intro",
    "return_policy_summary",
    "privacy_policy_note",
    "terms_note",
    "seo_meta_title",
    "seo_meta_description",
    // Social & Payment
    "facebook_url",
    "instagram_url",
    "youtube_url",
    "cod_enabled",
    "bkash_number",
    "nagad_number",
  ];

  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO site_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);

  for (const key of allowedKeys) {
    if (!formData.has(key)) continue;
    const val = String(formData.get(key) ?? "").trim();
    stmt.run(key, val);
  }

  logSecurityEvent("settings_updated", admin.email, "Updated store settings");

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/offers");
  revalidatePath("/pantry");
  revalidatePath("/contact");
  revalidatePath("/checkout");
  revalidatePath("/cart");
  revalidatePath("/admin");
  return { ok: true };
}
