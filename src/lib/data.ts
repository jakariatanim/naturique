import fs from "node:fs";
import path from "node:path";
import {
  dbGetCategories,
  dbGetProductById,
  dbGetProducts,
  dbGetSettings,
} from "@/lib/db";
import type { Category, Product, SiteConfig } from "@/types";

const DATA_DIR = path.join(process.cwd(), "data");

function normalizeImagePath(src: string): string {
  if (!src) return "/images/Organic-food-1.png";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) {
    return src;
  }
  return "/" + src.replace(/^assets\/images\//, "images/").replace(/^\/+/, "");
}

function readJsonFile<T>(filename: string): T {
  const filePath = path.join(DATA_DIR, filename);
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw) as T;
}

export function getSiteConfig(): SiteConfig {
  const base = readJsonFile<SiteConfig>("config.json");
  let settings: Record<string, string> = {};
  try {
    settings = dbGetSettings();
  } catch {
    settings = {};
  }

  const phone = settings.phone || base.phone;
  const whatsapp = settings.whatsapp || base.whatsapp;

  return {
    ...base,
    site_name: settings.site_name || base.site_name,
    phone,
    phone_display: `Call: ${phone}`,
    whatsapp,
    whatsapp_url: `https://wa.me/${whatsapp}`,
    email: settings.email || base.email,
    address: settings.address || base.address,
    delivery_inside_dhaka: Number(
      settings.delivery_inside_dhaka || base.delivery_inside_dhaka
    ),
    delivery_outside_dhaka: Number(
      settings.delivery_outside_dhaka || base.delivery_outside_dhaka
    ),
    free_delivery_threshold: Number(
      settings.free_delivery_threshold || base.free_delivery_threshold || 1500
    ),
    hero_sliders: base.hero_sliders.map((slide) => ({
      ...slide,
      image: normalizeImagePath(slide.image),
    })),
    features: base.features.map((feat) => ({
      ...feat,
      icon: normalizeImagePath(feat.icon),
    })),
  };
}

export function getCategories(): Category[] {
  try {
    const rows = dbGetCategories();
    if (rows.length > 0) return rows;
  } catch {
    // Fallback to static JSON
  }
  const categories = readJsonFile<Category[]>("categories.json");
  return categories.map((cat) => ({
    ...cat,
    image: normalizeImagePath(cat.image),
  }));
}

export function getProducts(): Product[] {
  try {
    const rows = dbGetProducts();
    if (rows.length > 0) return rows;
  } catch {
    // Fallback to static JSON
  }
  const products = readJsonFile<Product[]>("products.json");
  return products.map((product) => ({
    ...product,
    thumbnail: normalizeImagePath(product.thumbnail),
    images: Array.from(
      new Set(
        (product.images?.length ? product.images : [product.thumbnail]).map(
          normalizeImagePath
        )
      )
    ),
  }));
}

export function getProductById(id: number): Product | undefined {
  try {
    const row = dbGetProductById(id);
    if (row) return row;
  } catch {
    // Fallback to static JSON
  }
  return getProducts().find((p) => p.id === id);
}
