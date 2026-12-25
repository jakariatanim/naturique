import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { CartPageClient } from "@/components/cart/CartPageClient";

export default async function CartPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();

  return (
    <CartPageClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
