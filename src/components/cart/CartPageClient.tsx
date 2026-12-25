"use client";

import Image from "next/image";
import Link from "next/link";
import { Minus, Plus, Trash2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useCart } from "@/context/CartContext";
import { COMBO_THUMBNAIL } from "@/lib/combos";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/coupons";
import { toBn } from "@/lib/format";
import { formatTotalAmount } from "@/lib/variants";
import { useLanguage } from "@/lib/i18n";
import type { Category, Product, SiteConfig } from "@/types";

interface CartPageClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
}

export function CartPageClient({
  config,
  categories,
  products,
}: CartPageClientProps) {
  const { items, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { t } = useLanguage();
  const isFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;

  return (
    <div className="flex min-h-dvh flex-col bg-linen text-espresso">
      <Header config={config} products={products} categories={categories} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="flex items-baseline justify-between border-b border-sand pb-4">
          <h1 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
            {t("শপিং কার্ট", "Shopping cart")}
          </h1>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-medium text-terracotta hover:text-terracotta-dark sm:text-sm"
            >
              {t("কার্ট খালি করুন", "Clear cart")}
            </button>
          )}
        </div>

        {items.length === 0 ? (
          <div className="mt-10 rounded-xl border border-sand bg-ivory px-6 py-16 text-center">
            <p className="text-lg font-medium text-forest">
              {t("আপনার কার্টে কোনো পণ্য নেই", "Your cart is currently empty")}
            </p>
            <p className="mt-2 text-sm text-espresso-muted">
              {t(
                "শপ পেজ থেকে আপনার পছন্দের অর্গানিক পণ্য বেছে নিন",
                "Explore our shop to add your favorite organic essentials"
              )}
            </p>
            <Link
              href="/shop"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-forest px-6 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
            >
              {t("শপে ফিরে যান", "Continue shopping")}
            </Link>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
            {/* Items Table / Cards */}
            <div className="lg:col-span-8">
              <div className="divide-y divide-sand rounded-xl border border-sand bg-ivory">
                {items.map((item) => {
                  const isCombo = item.id >= 9000;
                  const itemHref = isCombo ? "/pantry" : `/product/${item.id}`;
                  return (
                  <div
                    key={item.cartKey}
                    className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5"
                  >
                    <Link
                      href={itemHref}
                      className="relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border border-sand bg-photo-tile"
                    >
                      <Image
                        src={isCombo ? COMBO_THUMBNAIL : item.thumbnail}
                        alt={item.name}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    </Link>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={itemHref}
                        className="text-sm font-medium text-espresso transition-colors hover:text-terracotta sm:text-base"
                      >
                        {item.name}
                      </Link>
                      <p className="mt-0.5 text-xs text-espresso-muted tabular-nums">
                        {!isCombo && item.variantLabel ? `${item.variantLabel} · ` : ""}
                        একক মূল্য: ৳{toBn(item.price)}
                        {!isCombo && item.unitValue && item.unitType
                          ? ` · মোট ${formatTotalAmount(
                              item.unitValue,
                              item.unitType,
                              item.quantity
                            )}`
                          : ""}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-4 sm:justify-end">
                      <div className="inline-flex items-center rounded-lg border border-sand bg-linen/60">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity - 1)
                          }
                          aria-label={t("কমান", "Decrease quantity")}
                          className="inline-flex h-10 w-10 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream"
                        >
                          <Minus className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                        <span className="min-w-[2.25rem] text-center text-sm font-medium tabular-nums">
                          {toBn(item.quantity)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity + 1)
                          }
                          aria-label={t("বাড়ান", "Increase quantity")}
                          className="inline-flex h-10 w-10 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream"
                        >
                          <Plus className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>

                      <span className="min-w-[4.5rem] text-right text-base font-semibold text-forest tabular-nums">
                        ৳{toBn(item.price * item.quantity)}
                      </span>

                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        aria-label={t("সরিয়ে ফেলুন", "Remove item")}
                        className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-espresso-muted transition-colors hover:bg-terracotta/10 hover:text-terracotta"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>
                  );
                })}
              </div>
            </div>

            {/* Order Summary */}
            <aside className="lg:col-span-4">
              <div className="sticky top-24 rounded-xl border border-sand bg-ivory p-5 sm:p-6">
                <h2 className="font-display text-lg font-semibold text-forest">
                  {t("অর্ডার সারাংশ", "Order summary")}
                </h2>

                <div className="mt-4 space-y-3 border-b border-sand pb-4 text-sm">
                  <div className="flex justify-between">
                    <span className="text-espresso-muted">
                      {t("সাবটোটাল", "Subtotal")}
                    </span>
                    <span className="font-medium text-espresso tabular-nums">
                      ৳{toBn(subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-espresso-muted">
                      {t("ডেলিভারি (ঢাকা)", "Delivery (Dhaka)")}
                    </span>
                    <span className="text-espresso tabular-nums">
                      {isFreeDelivery ? (
                        <span className="font-medium text-[#1F6E4A]">ফ্রি</span>
                      ) : (
                        `৳${toBn(config.delivery_inside_dhaka)}`
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-espresso-muted">
                      {t("ডেলিভারি (ঢাকার বাইরে)", "Delivery (Outside)")}
                    </span>
                    <span className="text-espresso tabular-nums">
                      {isFreeDelivery ? (
                        <span className="font-medium text-[#1F6E4A]">ফ্রি</span>
                      ) : (
                        `৳${toBn(config.delivery_outside_dhaka)}`
                      )}
                    </span>
                  </div>
                </div>

                {!isFreeDelivery ? (
                  <p className="mt-3 text-xs text-espresso-muted">
                    আরও <strong className="text-forest tabular-nums">৳{toBn(FREE_DELIVERY_THRESHOLD - subtotal)}</strong> টাকার পণ্য যোগ করলে ফ্রি ডেলিভারি পাবেন
                  </p>
                ) : (
                  <p className="mt-3 text-xs font-medium text-[#1F6E4A]">
                    অভিনন্দন! আপনার অর্ডারে সারাদেশে ফ্রি ডেলিভারি প্রযোজ্য
                  </p>
                )}

                <Link
                  href="/checkout"
                  className="mt-5 flex h-12 w-full items-center justify-center rounded-lg bg-terracotta text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                >
                  {t("চেকআউট করুন", "Proceed to checkout")}
                </Link>

                <Link
                  href="/shop"
                  className="mt-3 flex h-10 w-full items-center justify-center rounded-lg border border-forest bg-ivory text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                >
                  {t("আরও পণ্য দেখুন", "Continue shopping")}
                </Link>
              </div>
            </aside>
          </div>
        )}
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
