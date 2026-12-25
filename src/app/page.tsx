import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetApprovedHomeReviews, dbGetSettings } from "@/lib/db";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();
  const initialReviews = dbGetApprovedHomeReviews(6);
  const settings = dbGetSettings();

  return (
    <HomeClient
      config={config}
      categories={categories}
      products={products}
      initialReviews={initialReviews}
      settings={settings}
    />
  );
}
