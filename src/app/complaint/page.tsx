import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { ComplaintClient } from "@/components/complaint/ComplaintClient";

export default async function ComplaintPage() {
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();

  return (
    <ComplaintClient
      config={config}
      categories={categories}
      products={products}
    />
  );
}
