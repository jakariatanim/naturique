import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { CouponsClient } from "@/components/coupons/CouponsClient";

export default function CouponsPage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();

  return (
    <CouponsClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
