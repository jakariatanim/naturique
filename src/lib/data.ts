import baseConfigJson from "../../data/config.json";
import baseCategoriesJson from "../../data/categories.json";
import baseProductsJson from "../../data/products.json";
import {
  dbGetCategories,
  dbGetProductById,
  dbGetProducts,
  dbGetSettings,
} from "@/lib/db";
import type { Category, Product, SiteConfig } from "@/types";

function normalizeImagePath(src: string): string {
  if (!src) return "/images/Organic-food-1.png";
  if (
    src.startsWith("http://") ||
    src.startsWith("https://") ||
    src.startsWith("/") ||
    src.startsWith("data:")
  ) {
    return src;
  }
  return "/" + src.replace(/^assets\/images\//, "images/").replace(/^\/+/, "");
}

export async function getSiteConfig(): Promise<SiteConfig> {
  const base = baseConfigJson as unknown as SiteConfig;
  let settings: Record<string, string> = {};
  try {
    settings = await dbGetSettings();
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

export async function getCategories(): Promise<Category[]> {
  try {
    const rows = await dbGetCategories();
    if (rows.length > 0) return rows;
  } catch {
    // Fallback to static JSON
  }
  const categories = baseCategoriesJson as unknown as Category[];
  return categories.map((cat) => ({
    ...cat,
    image: normalizeImagePath(cat.image),
  }));
}

export async function getProducts(): Promise<Product[]> {
  try {
    const rows = await dbGetProducts();
    if (rows.length > 0) return rows;
  } catch {
    // Fallback to static JSON
  }
  const products = baseProductsJson as unknown as Product[];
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

export async function getProductById(id: number): Promise<Product | undefined> {
  try {
    const row = await dbGetProductById(id);
    if (row) return row;
  } catch {
    // Fallback to static JSON
  }
  const products = await getProducts();
  return products.find((p) => p.id === id);
}
