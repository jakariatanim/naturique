import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { ShopClient } from "@/components/shop/ShopClient";

interface ShopPageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();

  return (
    <ShopClient
      config={config}
      categories={categories}
      products={products}
      initialCategory={params.category}
      initialQuery={params.q}
    />
  );
}
