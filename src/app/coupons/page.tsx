import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { CouponsClient } from "@/components/coupons/CouponsClient";

export default async function CouponsPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();

  return (
    <CouponsClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
