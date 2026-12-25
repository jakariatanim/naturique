import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { CartPageClient } from "@/components/cart/CartPageClient";

export default function CartPage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();

  return (
    <CartPageClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
