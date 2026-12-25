import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://naturique.com.bd";
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/admin", "/admin/", "/checkout", "/cart", "/order-success"],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
