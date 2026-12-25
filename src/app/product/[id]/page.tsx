import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  getCategories,
  getProductById,
  getProducts,
  getSiteConfig,
} from "@/lib/data";
import { dbGetProductReviews } from "@/lib/db";
import { ProductDetailClient } from "@/components/product/ProductDetailClient";
import type { Product } from "@/types";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { id } = await params;
  const numericId = Number(id);
  const product = Number.isFinite(numericId)
    ? getProductById(numericId)
    : undefined;

  if (!product) {
    return {
      title: "পণ্য পাওয়া যায়নি — Naturique",
    };
  }

  const description =
    product.short_description?.slice(0, 155) ||
    `${product.name} — Naturique-এর খাঁটি অর্গানিক পণ্য। সারা দেশে ক্যাশ অন ডেলিভারি।`;

  return {
    title: `${product.name} — Naturique`,
    description,
    openGraph: {
      title: `${product.name} — Naturique`,
      description,
      images: product.thumbnail ? [{ url: product.thumbnail }] : [],
    },
  };
}

interface ProductPageProps {
  params: Promise<{ id: string }>;
}

const CATEGORY_PROXIMITY: Record<string, string[]> = {
  ghee: ["honey", "oil", "wellness", "dates", "spices", "nuts", "herbs"],
  honey: ["ghee", "nuts", "dates", "wellness", "herbs", "oil", "spices"],
  oil: ["spices", "ghee", "wellness", "herbs", "honey", "nuts", "dates"],
  dates: ["nuts", "honey", "wellness", "ghee", "herbs", "oil", "spices"],
  nuts: ["dates", "honey", "wellness", "ghee", "herbs", "spices", "oil"],
  spices: ["oil", "herbs", "wellness", "ghee", "nuts", "honey", "dates"],
  herbs: ["spices", "wellness", "honey", "nuts", "dates", "oil", "ghee"],
  wellness: ["honey", "nuts", "herbs", "dates", "ghee", "oil", "spices"],
};

function getRelatedProducts(
  current: Product,
  allProducts: Product[],
  targetCount = 12
): Product[] {
  const picked: Product[] = [];
  const seen = new Set<number>([current.id]);

  const addMatches = (slug: string) => {
    for (const p of allProducts) {
      if (picked.length >= targetCount) break;
      if (seen.has(p.id)) continue;
      if (p.category_slugs.includes(slug)) {
        seen.add(p.id);
        picked.push(p);
      }
    }
  };

  // 1. Same category first
  const primarySlug = current.category_slugs[0] || "wellness";
  addMatches(primarySlug);

  // 2. Closest related categories in proximity order
  const nearby = CATEGORY_PROXIMITY[primarySlug] || [];
  for (const slug of nearby) {
    if (picked.length >= targetCount) break;
    addMatches(slug);
  }

  // 3. Fallback to any remaining products until 12
  for (const p of allProducts) {
    if (picked.length >= targetCount) break;
    if (!seen.has(p.id)) {
      seen.add(p.id);
      picked.push(p);
    }
  }

  return picked;
}

export async function generateStaticParams() {
  const products = getProducts();
  return products.map((product) => ({ id: String(product.id) }));
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { id } = await params;
  const numericId = Number(id);
  const product = Number.isFinite(numericId)
    ? getProductById(numericId)
    : undefined;

  if (!product) {
    notFound();
  }

  const config = getSiteConfig();
  const categories = getCategories();
  const products = getProducts();
  const relatedProducts = getRelatedProducts(product, products, 12);
  const initialReviews = dbGetProductReviews(product.id);

  return (
    <ProductDetailClient
      config={config}
      categories={categories}
      products={products}
      product={product}
      relatedProducts={relatedProducts}
      initialReviews={initialReviews}
    />
  );
}
