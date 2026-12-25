import type { MetadataRoute } from "next";
import { getProducts } from "@/lib/data";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (
    process.env.APP_BASE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    "https://naturique.com.bd"
  )
    .trim()
    .replace(/\/+$/, "");
  const now = new Date();

  const staticRoutes = [
    "",
    "/shop",
    "/offers",
    "/pantry",
    "/coupons",
    "/faq",
    "/track-order",
    "/contact",
    "/complaint",
    "/terms",
    "/privacy",
    "/return-policy",
  ].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1 : 0.8,
  }));

  const products = await getProducts();
  const productRoutes = products.map((p) => ({
    url: `${baseUrl}/product/${p.id}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...productRoutes];
}
