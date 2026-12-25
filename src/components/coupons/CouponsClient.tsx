"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Tag, Truck } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import {
  ALL_COUPONS,
  type CouponDefinition,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/coupons";
import { toBn } from "@/lib/format";
import type { Category, Product, SiteConfig } from "@/types";

interface CouponsClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  coupons?: CouponDefinition[];
}

export function CouponsClient({
  config,
  categories,
  products,
  coupons,
}: CouponsClientProps) {
  const activeCoupons = coupons ?? ALL_COUPONS;
  const freeDeliveryThreshold =
    Number(config.free_delivery_threshold) > 0
      ? Number(config.free_delivery_threshold)
      : FREE_DELIVERY_THRESHOLD;
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 lg:px-8 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            সকল কুপন ও বিশেষ অফার
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-cream/85 sm:text-base">
            অর্ডারের পরিমাণ অনুযায়ী সেরা কুপন কোড বেছে নিন এবং ৳ {toBn(freeDeliveryThreshold)}+ অর্ডারে ফ্রি ডেলিভারি উপভোগ করুন
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-ivory px-5 py-3.5 text-xs sm:text-sm">
          <span className="flex items-center gap-2 font-medium text-forest">
            <Truck className="h-4 w-4 text-terracotta" />
            <span>
              ৳ {toBn(freeDeliveryThreshold)}+ টাকার পণ্য অর্ডার করলে সারাদেশে ডেলিভারি চার্জ সম্পূর্ণ ফ্রি
            </span>
          </span>
          <span className="text-espresso-muted">
            প্রতিটি অর্ডারে সর্বোচ্চ ১টি কুপন ব্যবহার করা যাবে
          </span>
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
          {activeCoupons.map((c) => {
            const isCopied = copiedCode === c.code;
            return (
              <div
                key={c.code}
                className="flex flex-col justify-between rounded-2xl border border-dashed border-forest/40 bg-ivory p-5 transition-colors hover:border-forest"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-md bg-terracotta px-2.5 py-1 text-xs font-semibold text-[#FFFDF8]">
                      <Tag className="h-3 w-3" />
                      <span>{c.badge}</span>
                    </span>
                    <span className="font-mono text-xs font-bold text-forest">
                      {c.code}
                    </span>
                  </div>

                  <h2 className="mt-3 font-display text-xl font-semibold text-forest">
                    {c.title}
                  </h2>
                  <p className="mt-1.5 text-xs leading-relaxed text-espresso-muted sm:text-sm">
                    {c.condition}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t border-sand pt-4">
                  <button
                    type="button"
                    onClick={() => handleCopy(c.code)}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-forest bg-ivory px-3.5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                  >
                    {isCopied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#1F6E4A]" />
                        <span>কপি হয়েছে</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>কোড কপি করুন</span>
                      </>
                    )}
                  </button>
                  <Link
                    href="/shop"
                    className="inline-flex h-9 items-center justify-center rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                  >
                    শপে যান
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
