"use server";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { mergeReadyCombos } from "@/lib/combos";
import { mergeHomeLayout } from "@/lib/home-layout";
import { serverHasPermission } from "@/lib/permissions-server";
import { detectImageFormat, logSecurityEvent } from "@/lib/security";

const OFFERS_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "offers");
const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

export async function saveHomeLayoutAction(layoutJson: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "settings:manage")) {
    return { ok: false, error: "হোমপেজ পরিবর্তনের অনুমতি নেই" };
  }

  const normalized = mergeHomeLayout(layoutJson);
  const db = getDb();
  db.prepare(
    `INSERT INTO site_settings (key, value) VALUES ('home_layout_json', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(JSON.stringify(normalized));

  logSecurityEvent("home_layout_updated", admin.email, "Updated homepage layout");
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true };
}

export async function saveFamilyCombosAction(combosJson: string): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "products:manage")) {
    return { ok: false, error: "কম্বো পরিবর্তনের অনুমতি নেই" };
  }

  const normalized = mergeReadyCombos(combosJson);
  const db = getDb();
  db.prepare(
    `INSERT INTO site_settings (key, value) VALUES ('family_combos_json', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(JSON.stringify(normalized));

  logSecurityEvent("combos_updated", admin.email, "Updated family combo offers");
  revalidatePath("/pantry");
  revalidatePath("/checkout");
  revalidatePath("/admin");
  return { ok: true };
}

export async function saveOffersBannerAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
  imageUrl?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "products:manage")) {
    return { ok: false, error: "বিশেষ ছাড় ব্যানার পরিবর্তনের অনুমতি নেই" };
  }

  const db = getDb();
  const stmt = db.prepare(
    `INSERT INTO site_settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  );

  let nextImage = String(formData.get("offers_banner_image") || "").trim();
  const file = formData.get("offers_banner_file");
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_UPLOAD_BYTES) {
      return { ok: false, error: "ব্যানার ছবি সর্বোচ্চ ৪ MB হতে পারবে" };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const fmt = detectImageFormat(buffer);
    if (!fmt) {
      return { ok: false, error: "শুধু JPG, PNG বা WebP ছবি আপলোড করুন" };
    }
    fs.mkdirSync(OFFERS_UPLOAD_DIR, { recursive: true });
    const filename = `offers-banner-${Date.now()}-${crypto.randomBytes(4).toString("hex")}${fmt.ext}`;
    fs.writeFileSync(path.join(OFFERS_UPLOAD_DIR, filename), buffer);
    nextImage = `/uploads/offers/${filename}`;
  }

  if (nextImage) stmt.run("offers_banner_image", nextImage);
  stmt.run("offers_banner_active", formData.get("offers_banner_active") === "0" ? "0" : "1");
  stmt.run("offers_banner_title", String(formData.get("offers_banner_title") || "").trim());
  stmt.run("offers_banner_subtitle", String(formData.get("offers_banner_subtitle") || "").trim());
  stmt.run("offers_banner_cta", String(formData.get("offers_banner_cta") || "").trim());
  const rawHref = String(formData.get("offers_banner_href") || "/pantry").trim();
  stmt.run("offers_banner_href", rawHref.startsWith("/") ? rawHref : "/pantry");

  logSecurityEvent("offers_banner_updated", admin.email, "Updated special offers banner");
  revalidatePath("/offers");
  revalidatePath("/admin");
  return { ok: true, imageUrl: nextImage };
}

export async function updateOfferProductAction(
  productId: number,
  salePrice: number,
  regularPrice: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "products:manage")) {
    return { ok: false, error: "ছাড় পরিবর্তনের অনুমতি নেই" };
  }

  const safePrice = Math.max(1, Math.round(Number(salePrice)));
  const safeRegular = Math.max(safePrice, Math.round(Number(regularPrice)));
  const onSale = safeRegular > safePrice ? 1 : 0;
  const discountPercent =
    safeRegular > safePrice
      ? Math.round(((safeRegular - safePrice) / safeRegular) * 100)
      : 0;

  const db = getDb();
  db.prepare(
    "UPDATE products SET price = ?, regular_price = ?, on_sale = ?, discount_percent = ? WHERE id = ?"
  ).run(safePrice, safeRegular, onSale, discountPercent, Number(productId));

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/offers");
  revalidatePath(`/product/${productId}`);
  revalidatePath("/admin");
  return { ok: true };
}

export async function setFeaturedOfferProductAction(
  productId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !serverHasPermission(admin.role, "products:manage")) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const db = getDb();
  const val = productId > 0 ? String(Math.floor(productId)) : "";
  db.prepare(
    `INSERT INTO site_settings (key, value) VALUES ('featured_offer_product_id', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(val);

  logSecurityEvent(
    "offers_featured_updated",
    admin.email,
    `Pinned offer product #${val || "auto"}`
  );
  revalidatePath("/offers");
  revalidatePath("/admin");
  return { ok: true };
}
