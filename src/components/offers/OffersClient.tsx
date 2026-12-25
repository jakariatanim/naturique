"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CouponPromoStrip } from "@/components/common/CouponPromoStrip";
import { useCart } from "@/context/CartContext";
import { toBn } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { CouponDefinition } from "@/lib/coupons";
import type { Category, Product, SiteConfig } from "@/types";

interface OffersClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  settings?: Record<string, string>;
  coupons?: CouponDefinition[];
}

export function OffersClient({
  config,
  categories,
  products,
  settings = {},
  coupons,
}: OffersClientProps) {
  const { t } = useLanguage();
  const { addItem, openDrawer } = useCart();
  const [selectedCategory, setSelectedCategory] = useState("all");

  const featuredId = Number(settings.featured_offer_product_id || 0);

  const saleProducts = useMemo(() => {
    const filtered = products
      .filter((p) => p.on_sale && p.discount_percent > 0)
      .sort((a, b) => b.discount_percent - a.discount_percent);
    if (featuredId > 0) {
      const idx = filtered.findIndex((p) => p.id === featuredId);
      if (idx > 0) {
        const [pinned] = filtered.splice(idx, 1);
        filtered.unshift(pinned);
      }
    }
    return filtered;
  }, [products, featuredId]);

  const maxDiscount = useMemo(() => {
    return saleProducts.reduce(
      (max, p) => Math.max(max, p.discount_percent || 0),
      0
    );
  }, [saleProducts]);

  const availableCategorySlugs = useMemo(() => {
    const set = new Set<string>();
    saleProducts.forEach((p) =>
      p.category_slugs.forEach((slug) => set.add(slug))
    );
    return set;
  }, [saleProducts]);

  const visibleProducts = useMemo(() => {
    if (selectedCategory === "all") return saleProducts;
    return saleProducts.filter((p) =>
      p.category_slugs.includes(selectedCategory)
    );
  }, [saleProducts, selectedCategory]);

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      {/* Editorial Offers Banner */}
      <section className="bg-forest text-cream">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-5 px-4 py-10 text-center sm:px-6 lg:px-8 lg:py-14">
          <div className="max-w-2xl">
            <h1 className="font-display text-3xl font-semibold sm:text-4xl">
              {t("বিশেষ মূল্য ছাড়", "Special offers")}
            </h1>
            <p className="mx-auto mt-2 text-sm leading-relaxed text-cream/80 sm:text-base">
              {t(
                "পরিবারের প্রতিদিনের খাঁটি বাজারে সাশ্রয়ী আয়োজন",
                "Affordable everyday essentials for your family"
              )}
            </p>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        {/* Editable Big Feature Banner */}
        {settings.offers_banner_active !== "0" && (
          <div className="relative mb-8 overflow-hidden rounded-2xl border border-sand bg-forest text-cream">
            <div className="grid grid-cols-1 items-center lg:grid-cols-12">
              <div className="relative aspect-[16/9] w-full overflow-hidden lg:col-span-7 lg:aspect-[16/8]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={settings.offers_banner_image || "/images/naturique-collection.jpg"}
                  alt={settings.offers_banner_title || "বিশেষ মূল্য ছাড়"}
                  className="h-full w-full object-cover"
                />
              </div>
              <div className="space-y-4 p-6 text-center sm:p-8 lg:col-span-5 lg:text-left">
                <h2 className="font-display text-2xl font-semibold leading-snug sm:text-3xl">
                  {settings.offers_banner_title ||
                    "পরিবারের প্রতিদিনের খাঁটি বাজারে বিশেষ ছাড়"}
                </h2>
                <p className="text-sm leading-relaxed text-cream/85">
                  {settings.offers_banner_subtitle ||
                    "সীমিত সময়ের জন্য বাছাইকৃত খাঁটি পণ্যে সর্বোচ্চ ছাড় উপভোগ করুন"}
                </p>
                <div className="pt-1">
                  <Link
                    href={settings.offers_banner_href || "/pantry"}
                    className="inline-flex h-11 items-center justify-center rounded-lg bg-terracotta px-7 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-ivory hover:text-forest"
                  >
                    {settings.offers_banner_cta ||
                      t("কম্বো অফারে আরও সাশ্রয় করুন", "Save more with combo")}
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Duplicate centered CTA removed when top big banner is active */}
        {settings.offers_banner_active === "0" && (
          <div className="flex justify-center border-b border-sand pb-6">
            <Link
              href="/pantry"
              className="inline-flex h-11 items-center justify-center rounded-lg bg-terracotta px-7 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
            >
              {t("কম্বো অফারে আরও সাশ্রয় করুন", "Save more with combo")}
            </Link>
          </div>
        )}

        <CouponPromoStrip
          coupons={coupons}
          freeDeliveryThreshold={config.free_delivery_threshold}
        />

        {visibleProducts.length > 0 ? (
          <div className="mt-8 space-y-6">
            {/* 1. Full-Width Spotlight Price-Drop Deal */}
            {visibleProducts[0] && (() => {
              const lead = visibleProducts[0];
              const savings = Math.max(0, (lead.regular_price || lead.price) - lead.price);
              return (
                <div className="group overflow-hidden rounded-2xl border border-sand bg-ivory transition-colors hover:border-forest">
                  <div className="grid grid-cols-1 items-center lg:grid-cols-12">
                    <Link
                      href={`/product/${lead.id}`}
                      className="relative aspect-[4/3] overflow-hidden bg-photo-tile lg:col-span-5 lg:aspect-square"
                    >
                      <Image
                        src={lead.images[0]}
                        alt={lead.name}
                        fill
                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute left-3 top-3 rounded-lg bg-terracotta px-3 py-1 text-xs font-semibold text-[#FFFDF8] tabular-nums">
                        সেরা ডিল • -{toBn(lead.discount_percent)}%
                      </span>
                    </Link>

                    <div className="flex flex-col justify-center p-6 sm:p-8 lg:col-span-7">
                      <Link href={`/product/${lead.id}`}>
                        <h2 className="mt-1 font-display text-2xl font-semibold text-forest transition-colors group-hover:text-terracotta sm:text-3xl">
                          {lead.name}
                        </h2>
                      </Link>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-espresso-muted">
                        {lead.description}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-photo-tile/80 px-4 py-3">
                        <div>
                          <span className="block text-xs text-espresso-muted">
                            আসল দাম
                          </span>
                          <span className="text-base text-espresso-muted line-through tabular-nums">
                            ৳{toBn(lead.regular_price)}
                          </span>
                        </div>
                        <div>
                          <span className="block text-xs text-espresso-muted">
                            অফার দাম
                          </span>
                          <span className="font-display text-2xl font-semibold text-forest tabular-nums">
                            ৳{toBn(lead.price)}
                          </span>
                        </div>
                        <div className="rounded-lg bg-terracotta px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF8] tabular-nums">
                          বাঁচলো ৳{toBn(savings)}
                        </div>
                      </div>

                      <div className="mx-auto mt-5 grid w-full grid-cols-2 gap-3 sm:max-w-md">
                        <button
                          type="button"
                          onClick={() => addItem(lead)}
                          className="inline-flex h-11 items-center justify-center rounded-lg border border-forest bg-ivory text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                        >
                          ব্যাগে রাখুন
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            addItem(lead);
                            openDrawer();
                          }}
                          className="inline-flex h-11 items-center justify-center rounded-lg bg-terracotta text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                        >
                          এখনই কিনুন
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 2. Two Medium Cards (2-col on mobile so ONLY pinned lead is 1-col) */}
            {visibleProducts.length > 1 && (
              <div className="grid grid-cols-2 gap-3 sm:gap-5">
                {visibleProducts.slice(1, 3).map((item) => {
                  const savings = Math.max(0, (item.regular_price || item.price) - item.price);
                  return (
                    <div
                      key={item.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-ivory transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-forest"
                    >
                      <Link
                        href={`/product/${item.id}`}
                        className="relative aspect-square overflow-hidden bg-photo-tile"
                      >
                        <Image
                          src={item.images[0]}
                          alt={item.name}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute left-2 top-2 rounded-md bg-terracotta px-2 py-0.5 text-[11px] font-semibold text-[#FFFDF8] tabular-nums sm:left-3 sm:top-3 sm:rounded-lg sm:px-2.5 sm:py-1 sm:text-xs">
                          -{toBn(item.discount_percent)}%
                        </span>
                      </Link>
                      <div className="flex flex-1 flex-col justify-between p-3 sm:p-5">
                        <div>
                          <Link href={`/product/${item.id}`}>
                            <h3 className="mt-0.5 line-clamp-2 font-display text-sm font-semibold leading-snug text-forest transition-colors group-hover:text-terracotta sm:truncate sm:text-xl">
                              {item.name}
                            </h3>
                          </Link>
                        </div>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-photo-tile/80 px-2.5 py-2 sm:mt-4 sm:rounded-xl sm:px-3.5 sm:py-2.5">
                          <div>
                            <span className="hidden text-xs text-espresso-muted sm:block">
                              আসল দাম
                            </span>
                            <span className="text-[11px] text-espresso-muted line-through tabular-nums sm:text-sm">
                              ৳{toBn(item.regular_price)}
                            </span>
                          </div>
                          <div className="text-center">
                            <span className="hidden text-xs text-espresso-muted sm:block">
                              অফার দাম
                            </span>
                            <span className="text-sm font-semibold text-forest tabular-nums sm:text-xl">
                              ৳{toBn(item.price)}
                            </span>
                          </div>
                          <div className="hidden rounded-md bg-terracotta px-2.5 py-1 text-xs font-semibold text-[#FFFDF8] tabular-nums sm:block">
                            বাঁচলো ৳{toBn(savings)}
                          </div>
                        </div>

                        <div className="mt-auto grid grid-cols-1 gap-2 pt-3 sm:grid-cols-2 sm:gap-2.5 sm:pt-4">
                          <button
                            type="button"
                            onClick={() => addItem(item)}
                            className="inline-flex h-10 items-center justify-center rounded-lg border border-forest bg-ivory text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                          >
                            ব্যাগে রাখুন
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addItem(item);
                              openDrawer();
                            }}
                            className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                          >
                            এখনই কিনুন
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* 3. Remaining Compact 2-Column Mobile / 3-Column Desktop Cards */}
            {visibleProducts.length > 3 && (
              <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3">
                {visibleProducts.slice(3).map((item) => {
                  const savings = Math.max(0, (item.regular_price || item.price) - item.price);
                  return (
                    <div
                      key={item.id}
                      className="group flex flex-col overflow-hidden rounded-2xl border border-sand bg-ivory transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-forest"
                    >
                      <Link
                        href={`/product/${item.id}`}
                        className="relative block aspect-square overflow-hidden bg-photo-tile"
                      >
                        <Image
                          src={item.images[0]}
                          alt={item.name}
                          fill
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute left-2 top-2 rounded-md bg-terracotta px-2 py-0.5 text-[11px] font-semibold text-[#FFFDF8] tabular-nums sm:left-3 sm:top-3 sm:px-2.5 sm:text-xs">
                          -{toBn(item.discount_percent)}%
                        </span>
                      </Link>
                      <div className="flex flex-1 flex-col p-3 sm:p-5">
                        <Link href={`/product/${item.id}`}>
                          <h3 className="line-clamp-2 font-display text-sm font-semibold leading-snug text-forest transition-colors group-hover:text-terracotta sm:truncate sm:text-lg">
                            {item.name}
                          </h3>
                        </Link>

                        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-lg bg-photo-tile/80 px-2.5 py-2 sm:mt-3 sm:px-3">
                          <div>
                            <span className="hidden text-xs text-espresso-muted sm:block">
                              আসল দাম
                            </span>
                            <span className="text-[11px] text-espresso-muted line-through tabular-nums sm:text-sm">
                              ৳{toBn(item.regular_price)}
                            </span>
                          </div>
                          <div className="text-center">
                            <span className="hidden text-xs text-espresso-muted sm:block">
                              অফার দাম
                            </span>
                            <span className="text-sm font-semibold text-forest tabular-nums sm:text-lg">
                              ৳{toBn(item.price)}
                            </span>
                          </div>
                          <div className="hidden rounded-md bg-terracotta px-2.5 py-1 text-xs font-semibold text-[#FFFDF8] tabular-nums sm:block">
                            বাঁচলো ৳{toBn(savings)}
                          </div>
                        </div>

                        <div className="mt-auto grid grid-cols-1 gap-2 pt-3 sm:grid-cols-2 sm:gap-2.5 sm:pt-4">
                          <button
                            type="button"
                            onClick={() => addItem(item)}
                            className="inline-flex h-10 items-center justify-center rounded-lg border border-forest bg-ivory text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                          >
                            ব্যাগে রাখুন
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              addItem(item);
                              openDrawer();
                            }}
                            className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                          >
                            এখনই কিনুন
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="mt-10 rounded-xl border border-sand bg-ivory px-6 py-16 text-center">
            <p className="text-base font-medium text-forest">
              {t("এই ক্যাটাগরিতে এখন ছাড়ের পণ্য নেই", "No active offers in this category")}
            </p>
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-cream hover:bg-terracotta hover:text-[#FFFDF8]"
            >
              {t("সব অফার দেখুন", "View all offers")}
            </button>
          </div>
        )}
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
