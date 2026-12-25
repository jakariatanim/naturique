"use client";

import { useEffect, useMemo, useState } from "react";
import { motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { ProductCard } from "@/components/product/ProductCard";
import { CustomSelect } from "@/components/common/CustomSelect";
import { smartSearchProducts } from "@/lib/smartSearch";
import { useLanguage } from "@/lib/i18n";
import type { Category, Product, SiteConfig } from "@/types";

interface ShopClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  initialCategory?: string;
  initialQuery?: string;
}

type SortOption = "default" | "price-asc" | "price-desc" | "discount";

const CATEGORY_TAGLINES: Record<string, string> = {
  all: "প্রতিদিনের রান্না ও সুস্থতার জন্য বাছাইকৃত খাঁটি ও প্রাকৃতিক পণ্য",
  ghee: "পাবনার খাঁটি দুধ থেকে ঐতিহ্যবাহী পদ্ধতিতে তৈরি বিশুদ্ধ ঘি",
  honey: "প্রকৃতির গভীর প্রান্ত থেকে সংগৃহীত কাঁচা ও অপরিশোধিত মধু",
  oil: "কৃত্রিম রং ও কেমিক্যাল ছাড়াই বিশুদ্ধ ও প্রাকৃতিক তেল",
  dates: "সরাসরি বাছাইকৃত তাজা, মিষ্টি ও পুষ্টিকর খেজুর সংগ্রহ",
  nuts: "পরিবারের প্রতিদিনের পুষ্টির জন্য সেরা মানের বাদাম",
  spices: "আসল ঘ্রাণ ও বিশুদ্ধ স্বাদের খাঁটি মসলা",
  herbs: "প্রতিদিনের সতেজতার জন্য প্রাকৃতিক চা ও ভেষজ উপাদান",
  wellness: "সুস্থ জীবনযাত্রার জন্য নির্ভরযোগ্য প্রাকৃতিক খাদ্যপণ্য",
};

export function ShopClient({
  config,
  categories,
  products,
  initialCategory = "all",
  initialQuery = "",
}: ShopClientProps) {
  const { t } = useLanguage();
  const [selectedCategory, setSelectedCategory] = useState(
    initialCategory || "all"
  );
  const [searchQuery, setSearchQuery] = useState(initialQuery || "");
  const [onlyOnSale, setOnlyOnSale] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>("default");

  useEffect(() => {
    setSelectedCategory(initialCategory || "all");
  }, [initialCategory]);

  useEffect(() => {
    setSearchQuery(initialQuery || "");
  }, [initialQuery]);

  const filteredProducts = useMemo(() => {
    const baseList = searchQuery.trim()
      ? smartSearchProducts(products, searchQuery)
      : products;

    const list = baseList.filter((product) => {
      if (
        selectedCategory !== "all" &&
        !product.category_slugs.includes(selectedCategory)
      ) {
        return false;
      }
      if (onlyOnSale && !product.on_sale) {
        return false;
      }
      return true;
    });

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === "discount") {
      return [...list].sort(
        (a, b) => (b.discount_percent || 0) - (a.discount_percent || 0)
      );
    }
    return list;
  }, [products, selectedCategory, searchQuery, onlyOnSale, sortBy]);

  const activeCategoryName =
    selectedCategory === "all"
      ? t("সকল পণ্য", "All products")
      : categories.find((c) => c.slug === selectedCategory)?.name ||
        t("সকল পণ্য", "All products");

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      {/* Centered Editorial Shop Header Band */}
      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-7xl px-4 py-9 text-center sm:px-6 lg:px-8 lg:py-11">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {activeCategoryName}
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-cream/80 sm:text-base">
            {CATEGORY_TAGLINES[selectedCategory] || CATEGORY_TAGLINES.all}
          </p>
        </div>
      </section>

      {/* Category Filter Bar (Mobile: All + Sort row, then exact 4x2 grid matching homepage; Desktop: sticky bar) */}
      <div className="border-b border-sand bg-linen/95 lg:sticky lg:top-[72px] lg:z-30 lg:backdrop-blur-sm">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:px-8">
          {/* Mobile top row: All button + Sort dropdown */}
          <div className="flex items-center justify-between gap-2 lg:hidden">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`relative min-h-[40px] shrink-0 overflow-hidden rounded-lg border px-4 py-2 text-center text-xs font-medium transition-colors ${
                selectedCategory === "all"
                  ? "border-forest bg-forest text-cream"
                  : "border-sand bg-ivory text-forest hover:border-forest"
              }`}
            >
              {t("সব পণ্য", "All")}
            </button>
            <CustomSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as SortOption)}
              ariaLabel={t("সাজান", "Sort products")}
              options={[
                { value: "default", label: t("ডিফল্ট ক্রম", "Default order") },
                {
                  value: "price-asc",
                  label: t("দাম: কম থেকে বেশি", "Price: Low to high"),
                },
                {
                  value: "price-desc",
                  label: t("দাম: বেশি থেকে কম", "Price: High to low"),
                },
                {
                  value: "discount",
                  label: t("ছাড়: বেশি থেকে কম", "Discount: High to low"),
                },
              ]}
              wrapperClassName="w-44"
              className="h-10 rounded-lg border border-sand bg-ivory px-3 text-xs font-medium text-forest focus:border-forest focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-4 gap-2 lg:no-scrollbar lg:flex lg:gap-2 lg:overflow-x-auto">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`relative hidden min-h-[40px] shrink-0 overflow-hidden rounded-lg border px-3.5 py-2 text-center text-sm font-medium transition-colors lg:inline-flex lg:items-center ${
                selectedCategory === "all"
                  ? "border-forest text-cream"
                  : "border-sand bg-ivory text-forest hover:border-forest"
              }`}
            >
              {selectedCategory === "all" && (
                <motion.span
                  layoutId="shop-category-indicator"
                  transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                  className="absolute inset-0 bg-forest"
                />
              )}
              <span className="relative z-10">{t("সব", "All")}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`relative flex min-h-[40px] shrink-0 items-center justify-center overflow-hidden rounded-lg border px-1.5 py-2 text-center text-[11px] font-medium transition-colors sm:px-3 sm:text-xs lg:px-3.5 lg:text-sm ${
                  selectedCategory === cat.slug
                    ? "border-forest text-cream"
                    : "border-sand bg-ivory text-forest hover:border-forest"
                }`}
              >
                {selectedCategory === cat.slug && (
                  <motion.span
                    layoutId="shop-category-indicator"
                    transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                    className="absolute inset-0 bg-forest"
                  />
                )}
                <span className="relative z-10 truncate">{cat.name}</span>
              </button>
            ))}
          </div>

          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <CustomSelect
              value={sortBy}
              onChange={(val) => setSortBy(val as SortOption)}
              ariaLabel={t("সাজান", "Sort products")}
              options={[
                { value: "default", label: t("ডিফল্ট ক্রম", "Default order") },
                {
                  value: "price-asc",
                  label: t("দাম: কম থেকে বেশি", "Price: Low to high"),
                },
                {
                  value: "price-desc",
                  label: t("দাম: বেশি থেকে কম", "Price: High to low"),
                },
                {
                  value: "discount",
                  label: t("সর্বোচ্চ ছাড়", "Highest discount"),
                },
              ]}
              wrapperClassName="min-w-[175px]"
              className="h-10 rounded-lg border border-sand bg-ivory px-3 text-sm text-forest focus:border-forest focus:outline-none"
            />
          </div>
        </div>
      </div>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">

        {/* Active Search Filter Pill */}
        {searchQuery.trim() && (
          <div className="mt-5 flex items-center justify-between rounded-lg border border-sand bg-ivory px-4 py-2.5 text-sm">
            <span className="text-espresso-muted">
              {t("সার্চ ফলাফল:", "Showing results for:")}{" "}
              <strong className="font-medium text-forest">{searchQuery}</strong>
            </span>
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="text-xs font-medium text-terracotta hover:text-terracotta-dark"
            >
              {t("সার্চ মুছুন", "Clear search")}
            </button>
          </div>
        )}

        {/* Full-Width Clean Responsive Grid */}
        {filteredProducts.length > 0 ? (
          <div
            key={`${selectedCategory}-${sortBy}-${searchQuery}`}
            className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4"
          >
            {filteredProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} index={index} />
            ))}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border border-sand bg-ivory px-6 py-16 text-center">
            <p className="text-base font-medium text-forest">
              {t(
                "এই ফিল্টারে কোনো পণ্য পাওয়া যায়নি",
                "No products match these filters"
              )}
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSearchQuery("");
                setOnlyOnSale(false);
                setSortBy("default");
              }}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
            >
              {t("সব ফিল্টার রিসেট করুন", "Reset all filters")}
            </button>
          </div>
        )}
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
