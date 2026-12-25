import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetActiveCoupons, dbGetApprovedHomeReviews, dbGetSettings } from "@/lib/db";
import { HomeClient } from "@/components/home/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const initialReviews = await dbGetApprovedHomeReviews(6);
  const settings = await dbGetSettings();
  const coupons = await dbGetActiveCoupons();

  return (
    <HomeClient
      config={config}
      categories={categories}
      products={products}
      initialReviews={initialReviews}
      settings={settings}
      coupons={coupons}
    />
  );
}
