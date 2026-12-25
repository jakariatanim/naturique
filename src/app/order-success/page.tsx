import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { OrderSuccessClient } from "@/components/checkout/OrderSuccessClient";

export default async function OrderSuccessPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();

  return (
    <OrderSuccessClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
