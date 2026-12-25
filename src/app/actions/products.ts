"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { dbGetCategories, getDb } from "@/lib/db";
import { serverHasPermission } from "@/lib/permissions-server";
import { bufferToDataUrl, detectImageFormat, isSafeImageUrl } from "@/lib/security";
import type { Category } from "@/types";

const MAX_IMAGE_BYTES = 1024 * 1024; // 1 MB per image (D1-safe)
const MAX_IMAGES = 3;

async function saveUploadedProductImages(
  files: File[]
): Promise<{ ok: true; urls: string[] } | { ok: false; error: string }> {
  const urls: string[] = [];
  for (const file of files) {
    if (!file || file.size === 0) continue;
    if (file.size > MAX_IMAGE_BYTES) {
      return { ok: false, error: "প্রতিটি ছবির সাইজ সর্বোচ্চ ১ মেগাবাইট হতে পারবে" };
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    const fmt = detectImageFormat(buffer);
    if (!fmt) {
      return {
        ok: false,
        error: "শুধু আসল JPG, PNG অথবা WEBP ছবি আপলোড করা যাবে",
      };
    }
    urls.push(bufferToDataUrl(buffer, fmt.mime));
  }
  return { ok: true, urls };
}

function slugifyCategory(name: string): string {
  const ascii = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (ascii.length >= 2) return ascii;
  return `cat-${crypto.randomBytes(3).toString("hex")}`;
}

export async function createCategoryAction(
  rawName: string
): Promise<{ ok: boolean; error?: string; category?: Category; categories?: Category[] }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "products:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const name = String(rawName || "").trim();
  if (name.length < 2) {
    return { ok: false, error: "সঠিক ক্যাটাগরির নাম লিখুন" };
  }

  const db = getDb();
  const existing = await db
    .prepare("SELECT id, name, slug, count, image FROM categories WHERE name = ?")
    .get<Category>(name);
  if (existing) {
    return { ok: true, category: existing, categories: await dbGetCategories() };
  }

  let slug = slugifyCategory(name);
  const slugConflict = await db
    .prepare("SELECT id FROM categories WHERE slug = ?")
    .get(slug);
  if (slugConflict) {
    slug = `${slug}-${crypto.randomBytes(2).toString("hex")}`;
  }

  const defaultImg = "/images/naturique-collection.jpg";
  const result = await db
    .prepare("INSERT INTO categories (name, slug, count, image) VALUES (?, ?, 0, ?)")
    .run(name, slug, defaultImg);

  const created: Category = {
    id: Number(result.lastInsertRowid),
    name,
    slug,
    count: 0,
    image: defaultImg,
  };

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/admin");
  return { ok: true, category: created, categories: await dbGetCategories() };
}

function parseVariantsJson(raw: string): string {
  if (!raw || !raw.trim()) return "";
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return "";
    const clean = parsed
      .filter((v) => v && String(v.label || "").trim() && Number(v.price) > 0)
      .map((v, idx) => ({
        id: String(v.id || `var-${idx + 1}`),
        label: String(v.label).trim(),
        price: Math.max(1, Math.round(Number(v.price))),
        regularPrice: Math.max(
          Math.round(Number(v.price)),
          Math.round(Number(v.regularPrice || v.price))
        ),
        unitValue: Math.max(1, Number(v.unitValue || 100)),
        unitType:
          v.unitType === "volume" || v.unitType === "pack"
            ? v.unitType
            : "weight",
      }));
    return clean.length > 0 ? JSON.stringify(clean) : "";
  } catch {
    return "";
  }
}

function parseTrustMetaJson(raw: string): string {
  if (!raw || !raw.trim()) return "";
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return "";
    const clean = {
      origin: String(parsed.origin || "").trim(),
      process: String(parsed.process || "").trim(),
      quality: String(parsed.quality || "").trim(),
      storage: String(parsed.storage || "").trim(),
      shelfLife: String(parsed.shelfLife || "").trim(),
      promiseIntro: String(parsed.promiseIntro || "").trim(),
      promisePoints: Array.isArray(parsed.promisePoints)
        ? parsed.promisePoints.map((p) => String(p).trim()).filter(Boolean)
        : [],
    };
    const hasAny =
      clean.origin ||
      clean.process ||
      clean.quality ||
      clean.storage ||
      clean.shelfLife ||
      clean.promiseIntro ||
      clean.promisePoints.length > 0;
    return hasAny ? JSON.stringify(clean) : "";
  } catch {
    return "";
  }
}

export async function createProductAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "products:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const name = String(formData.get("name") || "").trim();
  const price = Math.floor(Number(formData.get("price")));
  const regularPrice = Math.floor(
    Number(formData.get("regular_price") || price)
  );
  const costPrice = Math.max(0, Math.floor(Number(formData.get("cost_price") || 0)));
  const categorySlug = String(formData.get("category_slug") || "ghee").trim();
  const shortDescription = String(
    formData.get("short_description") || ""
  ).trim();
  const description = String(
    formData.get("description") || shortDescription
  ).trim();
  const inStock = formData.get("in_stock") === "0" ? 0 : 1;
  const variantsJson = parseVariantsJson(String(formData.get("variants_json") || ""));
  const trustMetaJson = parseTrustMetaJson(String(formData.get("trust_meta_json") || ""));

  if (!name || !Number.isFinite(price) || price <= 0) {
    return { ok: false, error: "সঠিক পণ্যের নাম ও বিক্রয় মূল্য দিন" };
  }

  // Handle up to 3 uploaded images
  const imageFiles = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0)
    .slice(0, MAX_IMAGES);

  let finalImages: string[] = [];
  if (imageFiles.length > 0) {
    const uploadRes = await saveUploadedProductImages(imageFiles);
    if (!uploadRes.ok) return { ok: false, error: uploadRes.error };
    finalImages = uploadRes.urls;
  }

  const fallbackThumb = String(formData.get("thumbnail") || "").trim();
  if (finalImages.length === 0) {
    finalImages = [
      fallbackThumb && isSafeImageUrl(fallbackThumb)
        ? fallbackThumb
        : "/images/Organic-food-1.png",
    ];
  }
  const thumbnail = finalImages[0];

  const db = getDb();
  const cat = await db
    .prepare("SELECT name FROM categories WHERE slug = ?")
    .get<{ name: string }>(categorySlug);

  const categoryName = cat?.name || categorySlug;
  const safeRegular = regularPrice >= price ? regularPrice : price;
  const onSale = safeRegular > price ? 1 : 0;
  const discountPercent =
    safeRegular > price
      ? Math.round(((safeRegular - price) / safeRegular) * 100)
      : 0;
  const slug =
    name.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/g, "-").slice(0, 60) ||
    `prod-${Date.now()}`;

  await db
    .prepare(`
    INSERT INTO products (
      name, slug, price, regular_price, on_sale, discount_percent,
      category_slug, category_name, thumbnail, images_json,
      in_stock, cost_price, short_description, description, variants_json, trust_meta_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `)
    .run(
    name,
    slug,
    price,
    safeRegular,
    onSale,
    discountPercent,
    categorySlug,
    categoryName,
    thumbnail,
    JSON.stringify(finalImages),
    inStock,
    costPrice,
    shortDescription,
    description,
    variantsJson,
    trustMetaJson
  );

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/offers");
  revalidatePath("/pantry");
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateProductAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "products:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const productId = Number(formData.get("id"));
  const name = String(formData.get("name") || "").trim();
  const price = Math.floor(Number(formData.get("price")));
  const regularPrice = Math.floor(
    Number(formData.get("regular_price") || price)
  );
  const costPrice = Math.max(0, Math.floor(Number(formData.get("cost_price") || 0)));
  const categorySlug = String(formData.get("category_slug") || "ghee").trim();
  const shortDescription = String(
    formData.get("short_description") || ""
  ).trim();
  const description = String(
    formData.get("description") || shortDescription
  ).trim();
  const inStock = formData.get("in_stock") === "0" ? 0 : 1;
  const variantsJson = parseVariantsJson(String(formData.get("variants_json") || ""));
  const trustMetaJson = parseTrustMetaJson(String(formData.get("trust_meta_json") || ""));

  if (!Number.isFinite(productId) || productId <= 0 || !name || !Number.isFinite(price) || price <= 0) {
    return { ok: false, error: "সঠিক তথ্য দিন" };
  }

  let keptImages: string[] = [];
  const rawExisting = String(formData.get("existing_images_json") || "");
  if (rawExisting) {
    try {
      const parsed = JSON.parse(rawExisting);
      if (Array.isArray(parsed)) {
        keptImages = parsed
          .map((u) => String(u).trim())
          .filter((u) => isSafeImageUrl(u))
          .slice(0, MAX_IMAGES);
      }
    } catch {
      keptImages = [];
    }
  }

  const remainingSlots = Math.max(0, MAX_IMAGES - keptImages.length);
  const newFiles = formData
    .getAll("images")
    .filter((f): f is File => f instanceof File && f.size > 0)
    .slice(0, remainingSlots);

  if (newFiles.length > 0) {
    const uploadRes = await saveUploadedProductImages(newFiles);
    if (!uploadRes.ok) return { ok: false, error: uploadRes.error };
    keptImages = [...keptImages, ...uploadRes.urls].slice(0, MAX_IMAGES);
  }

  const db = getDb();
  const existing = await db
    .prepare("SELECT thumbnail, images_json FROM products WHERE id = ?")
    .get<{ thumbnail: string; images_json: string }>(productId);
  if (!existing) return { ok: false, error: "পণ্য পাওয়া যায়নি" };

  if (keptImages.length === 0) {
    keptImages = [existing.thumbnail || "/images/Organic-food-1.png"];
  }
  const thumbnail = keptImages[0];

  const cat = await db
    .prepare("SELECT name FROM categories WHERE slug = ?")
    .get<{ name: string }>(categorySlug);
  const categoryName = cat?.name || categorySlug;

  const safeRegular = regularPrice >= price ? regularPrice : price;
  const onSale = safeRegular > price ? 1 : 0;
  const discountPercent =
    safeRegular > price
      ? Math.round(((safeRegular - price) / safeRegular) * 100)
      : 0;

  await db
    .prepare(`
    UPDATE products
    SET name = ?, price = ?, regular_price = ?, on_sale = ?, discount_percent = ?,
        category_slug = ?, category_name = ?, thumbnail = ?, images_json = ?,
        in_stock = ?, cost_price = ?, short_description = ?, description = ?,
        variants_json = ?, trust_meta_json = ?
    WHERE id = ?
  `)
    .run(
    name,
    price,
    safeRegular,
    onSale,
    discountPercent,
    categorySlug,
    categoryName,
    thumbnail,
    JSON.stringify(keptImages),
    inStock,
    costPrice,
    shortDescription,
    description,
    variantsJson,
    trustMetaJson,
    productId
  );

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/offers");
  revalidatePath("/pantry");
  revalidatePath(`/product/${productId}`);
  revalidatePath("/admin");
  return { ok: true };
}

export async function updateProductPriceStockAction(
  productId: number,
  price: number,
  inStock: boolean
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "products:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const safePrice = Math.floor(Number(price));
  if (!Number.isFinite(safePrice) || safePrice <= 0) {
    return { ok: false, error: "সঠিক মূল্য দিন" };
  }

  const db = getDb();
  const existing = await db
    .prepare("SELECT regular_price FROM products WHERE id = ?")
    .get<{ regular_price: number }>(Number(productId));
  if (!existing) return { ok: false, error: "পণ্য পাওয়া যায়নি" };

  const regular = Math.max(existing.regular_price, safePrice);
  const onSale = regular > safePrice ? 1 : 0;
  const discount =
    regular > safePrice ? Math.round(((regular - safePrice) / regular) * 100) : 0;

  await db
    .prepare(`
    UPDATE products
    SET price = ?, regular_price = ?, on_sale = ?, discount_percent = ?, in_stock = ?
    WHERE id = ?
  `)
    .run(safePrice, regular, onSale, discount, inStock ? 1 : 0, Number(productId));

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath(`/product/${productId}`);
  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteProductAction(
  productId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "products:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const db = getDb();
  await db.prepare("DELETE FROM products WHERE id = ?").run(Number(productId));
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/offers");
  revalidatePath("/admin");
  return { ok: true };
}
