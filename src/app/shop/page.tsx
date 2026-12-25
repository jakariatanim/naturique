import { getCategories, getProducts, getSiteConfig } from "@/lib/data";
import { ShopClient } from "@/components/shop/ShopClient";

interface ShopPageProps {
  searchParams: Promise<{ category?: string; q?: string }>;
}

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const params = await searchParams;
  const config = await getSiteConfig();
  const categories = await getCategories();
  const products = await getProducts();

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
