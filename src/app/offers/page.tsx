import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { OffersClient } from "@/components/offers/OffersClient";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const settings = await dbGetSettings();

  return (
    <OffersClient
      config={config}
      categories={categories}
      products={products}
      settings={settings}
    />
  );
}
