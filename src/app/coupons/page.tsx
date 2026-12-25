import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { dbGetActiveCoupons } from "@/lib/db";
import { CouponsClient } from "@/components/coupons/CouponsClient";

export const dynamic = "force-dynamic";

export default async function CouponsPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();
  const coupons = await dbGetActiveCoupons();

  return (
    <CouponsClient
      config={config}
      categories={categories}
      products={products}
      coupons={coupons}
    />
  );
}
