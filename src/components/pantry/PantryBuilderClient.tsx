"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown, Minus, Plus, ShoppingBag } from "lucide-react";
import { motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useCart } from "@/context/CartContext";
import {
  COMBO_THUMBNAIL,
  READY_COMBO_SPECS,
  computeCustomComboDiscountAmount,
  computeReadyComboPricing,
  type ReadyComboSpec,
} from "@/lib/combos";
import { toBn } from "@/lib/format";
import type { Category, Product, SiteConfig } from "@/types";

interface PantryBuilderClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  readyCombos?: ReadyComboSpec[];
}

function FamilyPyramidIcon({ level }: { level: 2 | 3 | 4 | 6 }) {
  if (level === 2) {
    return (
      <svg viewBox="0 0 32 32" className="h-7 w-7 text-forest" fill="currentColor" aria-hidden="true">
        <circle cx="11" cy="11" r="3.2" />
        <path d="M5.5 22c0-3 2.5-5 5.5-5s5.5 2 5.5 5v2H5.5v-2Z" />
        <circle cx="21" cy="11" r="3.2" />
        <path d="M15.5 22c0-3 2.5-5 5.5-5s5.5 2 5.5 5v2h-11v-2Z" />
      </svg>
    );
  }
  if (level === 3) {
    return (
      <svg viewBox="0 0 36 36" className="h-8 w-8 text-forest" fill="currentColor" aria-hidden="true">
        <circle cx="18" cy="8" r="2.8" />
        <path d="M13.5 16.5c0-2.2 2-3.8 4.5-3.8s4.5 1.6 4.5 3.8v1.5h-9v-1.5Z" />
        <circle cx="10" cy="20" r="2.8" />
        <path d="M5.5 28.5c0-2.2 2-3.8 4.5-3.8s4.5 1.6 4.5 3.8V30h-9v-1.5Z" />
        <circle cx="26" cy="20" r="2.8" />
        <path d="M21.5 28.5c0-2.2 2-3.8 4.5-3.8s4.5 1.6 4.5 3.8V30h-9v-1.5Z" />
      </svg>
    );
  }
  if (level === 4) {
    return (
      <svg viewBox="0 0 40 40" className="h-9 w-9 text-forest" fill="currentColor" aria-hidden="true">
        <circle cx="15" cy="8" r="2.4" />
        <path d="M11.5 15c0-1.8 1.6-3 3.5-3s3.5 1.2 3.5 3v1h-7v-1Z" />
        <circle cx="25" cy="8" r="2.4" />
        <path d="M21.5 15c0-1.8 1.6-3 3.5-3s3.5 1.2 3.5 3v1h-7v-1Z" />
        <circle cx="10" cy="23" r="2.6" />
        <path d="M6 31c0-2 1.8-3.4 4-3.4s4 1.4 4 3.4v1.5H6V31Z" />
        <circle cx="30" cy="23" r="2.6" />
        <path d="M26 31c0-2 1.8-3.4 4-3.4s4 1.4 4 3.4v1.5h-8V31Z" />
      </svg>
    );
  }
  // 6+ Joint Family Pyramid (2 top, 3 middle, 4 bottom)
  return (
    <svg viewBox="0 0 44 44" className="h-10 w-10 text-forest" fill="currentColor" aria-hidden="true">
      {/* Top 2 */}
      <circle cx="17" cy="6.5" r="2.1" />
      <circle cx="27" cy="6.5" r="2.1" />
      <path d="M14 12.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1h-6v-1Zm10 0c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1h-6v-1Z" />
      {/* Middle 3 */}
      <circle cx="12" cy="18.5" r="2.1" />
      <circle cx="22" cy="18.5" r="2.1" />
      <circle cx="32" cy="18.5" r="2.1" />
      <path d="M9 24.5c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1H9v-1Zm10 0c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1h-6v-1Zm10 0c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1h-6v-1Z" />
      {/* Bottom 4 */}
      <circle cx="7" cy="31" r="2.1" />
      <circle cx="17" cy="31" r="2.1" />
      <circle cx="27" cy="31" r="2.1" />
      <circle cx="37" cy="31" r="2.1" />
      <path d="M4 37c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1.5H4V37Zm10 0c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1.5h-6V37Zm10 0c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1.5h-6V37Zm10 0c0-1.5 1.3-2.5 3-2.5s3 1 3 2.5v1.5h-6V37Z" />
    </svg>
  );
}

export function PantryBuilderClient({
  config,
  categories,
  products,
  readyCombos,
}: PantryBuilderClientProps) {
  const { addItem, openDrawer } = useCart();

  const findProductByKeyword = (keyword: string, fallbackIndex: number) =>
    products.find((p) => p.name.includes(keyword)) ||
    products[fallbackIndex] ||
    products[0];

  const comboSource = readyCombos && readyCombos.length > 0 ? readyCombos : READY_COMBO_SPECS;
  const stackedCombos = comboSource.map((spec) => ({
    ...spec,
    items: spec.items.map((itemSpec, idx) => {
      const matched = findProductByKeyword(itemSpec.keyword, idx);
      return {
        productId: matched?.id || idx + 1,
        name: matched?.name || itemSpec.fallbackName,
        qty: itemSpec.qty,
        regular: itemSpec.regular,
        image: matched?.images[0] || COMBO_THUMBNAIL,
      };
    }),
    image: COMBO_THUMBNAIL,
  }));

  // Custom Combo Builder State (All products with category filter & show-more)
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [showAllBuilder, setShowAllBuilder] = useState<boolean>(false);
  const [customQtys, setCustomQtys] = useState<Record<number, number>>(() => {
    const init: Record<number, number> = {};
    products.slice(0, 2).forEach((p) => {
      init[p.id] = 1;
    });
    return init;
  });

  const builderProducts = useMemo(() => {
    if (selectedCat === "all") return products;
    return products.filter((p) => p.category_slugs.includes(selectedCat));
  }, [products, selectedCat]);

  const visibleBuilderProducts = useMemo(() => {
    if (showAllBuilder) return builderProducts;
    return builderProducts.slice(0, 6);
  }, [builderProducts, showAllBuilder]);

  const customItems = useMemo(() => {
    return products
      .filter((p) => (customQtys[p.id] || 0) > 0)
      .map((p) => ({ product: p, qty: customQtys[p.id] || 0 }));
  }, [products, customQtys]);

  const customCount = customItems.reduce((s, i) => s + i.qty, 0);
  const customRegularTotal = customItems.reduce(
    (s, i) => s + i.product.price * i.qty,
    0
  );
  const customSavings = computeCustomComboDiscountAmount(
    customCount,
    customRegularTotal
  );
  const customFinalTotal = Math.max(0, customRegularTotal - customSavings);
  const customDiscountPercent =
    customRegularTotal > 0
      ? Math.round((customSavings / customRegularTotal) * 100)
      : 0;

  const progressPercent =
    customSavings >= 250
      ? 100
      : Math.min(
          100,
          Math.max(
            Math.round((customCount / 5) * 50),
            Math.round((customRegularTotal / 1800) * 100)
          )
        );
  const progressMessage =
    customSavings >= 250
      ? "সর্বোচ্চ ৳২৫০ কম্বো ছাড় আনলক হয়েছে"
      : customSavings >= 100
      ? `৳১০০ ছাড় পেয়েছেন! ৫+ পণ্য ও ৳১,৮০০ হলে ৳২৫০ ছাড়`
      : customCount < 3
      ? `আরও ${toBn(3 - customCount)}টি পণ্য যোগ করুন (ন্যূনতম ৳১,০০০) — ৳১০০ ছাড়`
      : `৳১০০ ছাড়ের জন্য আরও ৳${toBn(
          Math.max(0, 1000 - customRegularTotal).toLocaleString("en-US")
        )} যোগ করুন`;

  const handleAddStackedCombo = (
    combo: (typeof stackedCombos)[number],
    openCartAfter: boolean
  ) => {
    const { regularTotal, finalPrice } = computeReadyComboPricing(combo);
    const syntheticComboProduct: Product = {
      ...products[0],
      id: combo.id,
      name: combo.title,
      slug: combo.slug,
      price: finalPrice,
      regular_price: regularTotal,
      discount_percent: combo.discountPercent,
      on_sale: true,
      description: combo.items.map((i) => `${i.name} (${i.qty})`).join(" • "),
      images: [COMBO_THUMBNAIL],
      thumbnail: COMBO_THUMBNAIL,
    };
    addItem(syntheticComboProduct, 1, openCartAfter);
  };

  const handleAddCustomCombo = (openCartAfter: boolean) => {
    if (customItems.length === 0) return;
    const summaryText = customItems
      .map((i) => `${i.product.name} × ${i.qty}`)
      .join(" • ");
    const syntheticCustomProduct: Product = {
      ...products[0],
      id: 9901,
      name: `কাস্টম কম্বো (${toBn(customCount)}টি পণ্য)`,
      slug: "custom-combo",
      price: customFinalTotal,
      regular_price: customRegularTotal,
      discount_percent: customDiscountPercent,
      on_sale: true,
      description: summaryText,
      images: [COMBO_THUMBNAIL],
      thumbnail: COMBO_THUMBNAIL,
    };
    addItem(
      syntheticCustomProduct,
      1,
      openCartAfter,
      undefined,
      customItems.map((i) => ({ productId: i.product.id, quantity: i.qty }))
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      {/* Centered Editorial Deep Forest Combo Banner */}
      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 lg:px-8 lg:py-14">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            পারিবারিক কম্বো সাজান
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-cream/80 sm:text-base">
            পরিবারের সদস্য সংখ্যা অনুযায়ী রেডিমেড কম্বো বেছে নিন অথবা নিজের মতো পণ্য সাজিয়ে ২৫% পর্যন্ত কম্বো সাশ্রয় পান
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-14 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* 1. Stacked Progressive Combo Packages */}
        <section className="space-y-6">
          <div className="text-center">
            <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
              পরিবারের সদস্য সংখ্যা অনুযায়ী কম্বো প্যাকেজ
            </h2>
            <p className="mt-1 text-sm text-espresso-muted">
              প্রতিটি কম্বোতে ২০% থেকে ২৫% পর্যন্ত বিশেষ ছাড় এবং পুরো কম্বো একসাথে একটি প্যাকেজ হিসেবে কার্টে যুক্ত হবে
            </p>
            <div className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  document
                    .getElementById("custom-combo-section")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-lg border border-forest bg-forest px-5 text-xs font-medium text-cream transition-colors hover:bg-ivory hover:text-forest sm:text-sm"
              >
                <span>নিজের মতো কম্বো সাজান</span>
                <ArrowDown className="h-4 w-4" strokeWidth={1.6} />
              </button>
            </div>
          </div>

          <div className="flex flex-col items-center space-y-5">
            {stackedCombos.map((combo) => {
              const regularTotal = combo.items.reduce((s, i) => s + i.regular, 0);
              const finalPrice = Math.round(
                regularTotal * (1 - combo.discountPercent / 100)
              );
              const savings = regularTotal - finalPrice;

              return (
                <div
                  key={combo.id}
                  className={`w-full ${combo.widthClass} rounded-2xl border border-sand bg-ivory p-5 transition-colors hover:border-forest sm:p-6`}
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                    <div className="flex-1 space-y-3 text-center lg:text-left">
                      <div className="flex flex-col items-center gap-2.5 lg:flex-row lg:items-center lg:gap-3">
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-photo-tile">
                          <FamilyPyramidIcon level={combo.level} />
                        </span>
                        <div className="flex flex-col items-center lg:items-start">
                          <h3 className="font-display text-xl font-semibold text-forest">
                            {combo.title}
                          </h3>
                          <p className="mt-0.5 text-xs text-espresso-muted">
                            {combo.subtitle}
                          </p>
                          <span className="mt-2 inline-block rounded-md bg-terracotta px-2.5 py-0.5 text-xs font-semibold text-[#FFFDF8]">
                            {toBn(combo.discountPercent)}% কম্বো ছাড়
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-center gap-2 pt-1 lg:justify-start">
                        {combo.items.map((item, idx) => (
                          <Link
                            key={idx}
                            href={`/product/${item.productId}`}
                            className="relative h-12 w-12 overflow-hidden rounded-lg border border-sand bg-photo-tile transition-colors hover:border-forest"
                            title={`${item.name} (${item.qty})`}
                          >
                            <Image
                              src={item.image}
                              alt={item.name}
                              fill
                              className="object-cover"
                            />
                          </Link>
                        ))}
                      </div>

                      <div className="flex flex-wrap justify-center gap-2 border-t border-sand pt-3 lg:justify-start">
                        {combo.items.map((item, idx) => (
                          <Link
                            key={idx}
                            href={`/product/${item.productId}`}
                            className="inline-flex items-center gap-2 rounded-lg border border-sand/80 bg-photo-tile/80 px-3 py-1.5 text-xs transition-colors hover:border-forest hover:bg-photo-tile"
                          >
                            <span className="font-medium text-forest hover:underline">
                              {item.name}
                            </span>
                            <span className="rounded bg-ivory px-1.5 py-0.5 text-xs font-medium text-espresso-muted">
                              {item.qty}
                            </span>
                          </Link>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-col items-center gap-4 border-t border-sand pt-4 text-center lg:w-64 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                      <div className="text-center">
                        <span className="block text-xs text-espresso-muted line-through tabular-nums">
                          নিয়মিত মূল্য: ৳{toBn(regularTotal)}
                        </span>
                        <span className="font-display text-2xl font-bold text-forest tabular-nums sm:text-3xl">
                          ৳{toBn(finalPrice)}
                        </span>
                        <span className="block text-xs font-semibold text-terracotta tabular-nums">
                          সাশ্রয় হচ্ছে ৳{toBn(savings)}
                        </span>
                      </div>

                      <div className="flex w-full flex-col gap-2 sm:w-auto lg:w-full">
                        <button
                          type="button"
                          onClick={() => handleAddStackedCombo(combo, false)}
                          className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-forest bg-ivory px-4 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:text-sm"
                        >
                          <ShoppingBag className="h-4 w-4" />
                          <span>কম্বোটি ব্যাগে রাখুন</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAddStackedCombo(combo, true)}
                          className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream sm:text-sm"
                        >
                          এখনই কিনুন
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* 2. Full-Width Deep Forest Custom Combo Builder Band */}
      <section
        id="custom-combo-section"
        className="w-full scroll-mt-24 border-y border-forest-dark bg-forest py-12 text-cream lg:py-16"
      >
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="border-b border-cream/20 pb-6 text-center">
            <h2 className="font-display text-2xl font-semibold text-cream sm:text-3xl">
              নিজের মতো করে কম্বো সাজান
            </h2>
            <p className="mx-auto mt-1.5 max-w-xl text-sm text-cream/80">
              পছন্দমতো পণ্য বেছে নিয়ে সাজান নিজের কম্বো
            </p>
            <div className="mt-3.5 flex flex-wrap items-center justify-center gap-2.5 text-xs">
              <span className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-cream/10 px-3.5 py-1.5 text-cream/90">
                <span>৩+ পণ্য · ৳১,০০০+</span>
                <span className="font-semibold text-honey">৳১০০ ছাড়</span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-cream/25 bg-cream/10 px-3.5 py-1.5 text-cream/90">
                <span>৫+ পণ্য · ৳১,৮০০+</span>
                <span className="font-semibold text-honey">৳২৫০ ছাড়</span>
              </span>
            </div>

            {/* Category Filter Tabs with Sliding layoutId Pill */}
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              {[
                { id: 0, slug: "all", name: "সব পণ্য" },
                ...categories,
              ].map((cat) => {
                const isActive = selectedCat === cat.slug;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setSelectedCat(cat.slug);
                      setShowAllBuilder(false);
                    }}
                    className={`relative min-h-[40px] rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors sm:text-sm ${
                      isActive
                        ? "border-ivory text-forest"
                        : "border-cream/30 bg-cream/10 text-cream hover:border-ivory"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="pantry-cat-pill"
                        transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                        className="absolute inset-0 -z-0 rounded-md bg-ivory"
                      />
                    )}
                    <span className="relative z-10">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
            <div className="space-y-4 lg:col-span-8">
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {visibleBuilderProducts.map((p) => {
                  const qty = customQtys[p.id] || 0;
                  const packLabel = p.category_slugs.includes("oil")
                    ? "৫০০ মি.লি."
                    : p.category_slugs.some((s) =>
                        ["ghee", "honey", "dates", "nuts"].includes(s)
                      )
                    ? "২৫০ গ্রাম"
                    : "১০০ গ্রাম";
                  return (
                    <div
                      key={p.id}
                      className={`flex flex-col justify-between rounded-xl border p-2.5 text-forest transition-all ${
                        qty > 0
                          ? "border-honey bg-ivory ring-2 ring-honey/60"
                          : "border-sand bg-ivory hover:border-honey"
                      }`}
                    >
                      <div className="text-center">
                        <div className="relative aspect-square overflow-hidden rounded-lg bg-photo-tile">
                          <Image
                            src={p.images[0]}
                            alt={p.name}
                            fill
                            className="object-cover"
                          />
                        </div>
                        <h4 className="mt-2.5 truncate text-sm font-semibold text-forest">
                          {p.name}
                        </h4>
                        <p className="mt-0.5 text-xs text-espresso-muted tabular-nums">
                          <span className="font-bold text-forest">
                            ৳{toBn(p.price)}
                          </span>
                          <span className="ml-1 text-[11px] text-espresso-muted">
                            / {packLabel}
                          </span>
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between rounded-lg border border-sand bg-ivory px-2 py-1">
                        <button
                          type="button"
                          onClick={() =>
                            setCustomQtys((prev) => ({
                              ...prev,
                              [p.id]: Math.max(0, (prev[p.id] || 0) - 1),
                            }))
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded text-forest hover:bg-photo-tile"
                          aria-label="কমান"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="text-xs font-bold text-forest tabular-nums">
                          {toBn(qty)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setCustomQtys((prev) => ({
                              ...prev,
                              [p.id]: (prev[p.id] || 0) + 1,
                            }))
                          }
                          className="inline-flex h-9 w-9 items-center justify-center rounded text-forest hover:bg-photo-tile"
                          aria-label="বাড়ান"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {builderProducts.length > 6 && (
                <div className="flex justify-center pt-1">
                  <button
                    type="button"
                    onClick={() => setShowAllBuilder((prev) => !prev)}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-cream/40 bg-cream/10 px-6 text-xs font-medium text-cream transition-colors hover:border-ivory hover:bg-ivory hover:text-forest"
                  >
                    {showAllBuilder
                      ? "কম পণ্য দেখুন"
                      : `আরও পণ্য দেখুন (${toBn(builderProducts.length - 6)}টি)`}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-sand bg-ivory p-5 text-forest shadow-lg lg:col-span-4">
              <h3 className="font-display text-lg font-semibold text-forest">
                আপনার কাস্টম কম্বো সারাংশ
              </h3>
              <p className="mt-0.5 text-xs text-espresso-muted">
                মোট নির্বাচিত পণ্য: {toBn(customCount)}টি
              </p>

              {/* Live Savings Progress Bar */}
              <div className="mt-3 rounded-lg border border-sand bg-ivory p-3">
                <div className="flex items-center justify-between text-xs font-medium text-forest">
                  <span>{progressMessage}</span>
                  <span className="tabular-nums">{toBn(progressPercent)}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-photo-tile">
                  <div
                    className="h-full rounded-full bg-terracotta transition-all duration-300"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
              </div>

              {customItems.length > 0 && (
                <ul className="mt-3 space-y-1.5 border-t border-sand pt-2.5 text-xs text-espresso-muted">
                  {customItems.map((i) => (
                    <li key={i.product.id} className="flex justify-between gap-2">
                      <span className="truncate">{i.product.name}</span>
                      <span className="shrink-0 font-semibold text-forest tabular-nums">
                        × {toBn(i.qty)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 space-y-2 border-t border-sand pt-3 text-xs">
                <div className="flex justify-between text-espresso-muted">
                  <span>নিয়মিত মূল্য</span>
                  <span
                    className={`tabular-nums ${
                      customSavings > 0 ? "line-through" : ""
                    }`}
                  >
                    ৳{toBn(customRegularTotal)}
                  </span>
                </div>
                <div className="flex justify-between font-medium text-terracotta">
                  <span>কম্বো ছাড়</span>
                  <span className="tabular-nums">
                    {customSavings > 0 ? `-৳${toBn(customSavings)}` : "৳০"}
                  </span>
                </div>
                <div className="flex justify-between border-t border-sand pt-2 text-base font-bold text-forest">
                  <span>সর্বমোট কম্বো মূল্য</span>
                  <span className="tabular-nums">৳{toBn(customFinalTotal)}</span>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-2">
                <button
                  type="button"
                  disabled={customItems.length === 0}
                  onClick={() => handleAddCustomCombo(false)}
                  className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg border border-forest bg-ivory px-4 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream disabled:opacity-50 sm:text-sm"
                >
                  <ShoppingBag className="h-4 w-4" />
                  <span>আমার কম্বো ব্যাগে রাখুন</span>
                </button>
                <button
                  type="button"
                  disabled={customItems.length === 0}
                  onClick={() => handleAddCustomCombo(true)}
                  className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-50 sm:text-sm"
                >
                  এখনই কিনুন
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
