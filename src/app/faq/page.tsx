import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { FaqClient } from "@/components/faq/FaqClient";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "সাধারণ প্রশ্নোত্তর (FAQ) — Naturique",
  description: "অর্ডার, ডেলিভারি, পেমেন্ট, কম্বো অফার এবং পণ্যের মান সম্পর্কিত প্রশ্নোত্তর।",
};

export default async function FaqPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const settings = await dbGetSettings();

  return (
    <FaqClient
      config={config}
      categories={categories}
      products={products}
      intro={settings.faq_intro || ""}
    />
  );
}
