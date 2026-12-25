import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { OrderSuccessClient } from "@/components/checkout/OrderSuccessClient";

export default function OrderSuccessPage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();

  return (
    <OrderSuccessClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
