import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetSettings } from "@/lib/db";
import { OffersClient } from "@/components/offers/OffersClient";

export const dynamic = "force-dynamic";

export default function OffersPage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();
  const settings = dbGetSettings();

  return (
    <OffersClient
      config={config}
      categories={categories}
      products={products}
      settings={settings}
    />
  );
}
