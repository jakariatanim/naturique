import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetActiveCoupons, dbGetSettings } from "@/lib/db";
import { OffersClient } from "@/components/offers/OffersClient";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const settings = await dbGetSettings();
  const coupons = await dbGetActiveCoupons();

  return (
    <OffersClient
      config={config}
      categories={categories}
      products={products}
      settings={settings}
      coupons={coupons}
    />
  );
}
