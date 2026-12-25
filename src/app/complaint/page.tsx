import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { ComplaintClient } from "@/components/complaint/ComplaintClient";

export default function ComplaintPage() {
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();

  return (
    <ComplaintClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
