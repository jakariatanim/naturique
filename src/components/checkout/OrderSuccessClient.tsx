"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MessageCircle, Printer, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { useCart } from "@/context/CartContext";
import { toBn } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Category, Product, SiteConfig } from "@/types";

interface OrderSuccessClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
}

export function OrderSuccessClient({
  config,
  categories,
  products,
}: OrderSuccessClientProps) {
  const { lastOrder, isHydrated } = useCart();
  const { t } = useLanguage();
  const [showReceipt, setShowReceipt] = useState(false);

  const formatTk = (amount: number) =>
    `৳${toBn(Math.round(amount).toLocaleString("en-US"))}`;

  useEffect(() => {
    if (isHydrated && lastOrder) {
      setShowReceipt(true);
    }
  }, [isHydrated, lastOrder]);

  const areaLabel =
    lastOrder?.deliveryArea === "inside_dhaka"
      ? t("ঢাকার ভেতরে", "Inside Dhaka")
      : t("ঢাকার বাইরে", "Outside Dhaka");

  const whatsappUrl = lastOrder
    ? `https://wa.me/${config.whatsapp}?text=${encodeURIComponent(
        [
          `আসসালামু আলাইকুম, আমি Naturique থেকে একটি অর্ডার করেছি:`,
          `অর্ডার আইডি: ${lastOrder.orderId}`,
          `নাম: ${lastOrder.customerName}`,
          `ফোন: ${lastOrder.phone}`,
          `ঠিকানা: ${lastOrder.address} (${areaLabel})`,
          ``,
          `পণ্যসমূহ:`,
          ...lastOrder.items.map(
            (i) => `- ${i.name} (${i.quantity}x) = ৳${i.price * i.quantity}`
          ),
          ``,
          `সাবটোটাল: ৳${lastOrder.subtotal}`,
          lastOrder.couponCode && lastOrder.discountAmount
            ? `কুপন ছাড় (${lastOrder.couponCode}): -৳${lastOrder.discountAmount}`
            : "",
          `ডেলিভারি চার্জ: ${lastOrder.deliveryCharge === 0 ? "ফ্রি" : `৳${lastOrder.deliveryCharge}`}`,
          `সর্বমোট (COD): ৳${lastOrder.total}`,
          lastOrder.note ? `নোট: ${lastOrder.note}` : "",
        ]
          .filter(Boolean)
          .join("\n")
      )}`
    : config.whatsapp_url;

  return (
    <div className="flex min-h-screen flex-col bg-linen text-espresso print:block print:min-h-0 print:bg-white">
      <div className="print:hidden">
        <Header config={config} products={products} categories={categories} />
      </div>

      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10 print:hidden sm:px-6 lg:py-16">
        {!isHydrated ? (
          <div className="rounded-xl border border-sand bg-ivory p-8 text-center text-sm text-espresso-muted">
            {t("লোড হচ্ছে...", "Loading order details...")}
          </div>
        ) : !lastOrder ? (
          <div className="rounded-xl border border-sand bg-ivory px-6 py-14 text-center">
            <h1 className="font-display text-2xl font-semibold text-forest">
              {t("কোনো সাম্প্রতিক অর্ডার পাওয়া যায়নি", "No recent order found")}
            </h1>
            <Link
              href="/shop"
              className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-forest px-6 text-sm font-medium text-ivory hover:bg-terracotta hover:text-[#FFFDF8]"
            >
              {t("শপে ফিরে যান", "Return to shop")}
            </Link>
          </div>
        ) : (
          <div className="rounded-xl border border-sand bg-ivory p-6 sm:p-8">
            <p className="text-xs font-medium text-terracotta sm:text-sm">
              {t("অর্ডার গৃহীত হয়েছে", "Order received")}
            </p>
            <h1 className="mt-2 font-display text-2xl font-semibold text-forest sm:text-3xl">
              {t("ধন্যবাদ, আপনার অর্ডারটি প্রস্তুত হচ্ছে", "Thank you for your order")}
            </h1>
            <p className="mt-2 text-sm text-espresso-muted">
              {t(
                "দ্রুত কনফার্মেশনের জন্য নিচের WhatsApp বাটনে ক্লিক করে অর্ডার তথ্যটি পাঠিয়ে দিন।",
                "Tap the WhatsApp button below to share your order details for faster confirmation."
              )}
            </p>

            {/* Order Meta */}
            <div className="mt-6 grid grid-cols-1 gap-3 border-y border-sand py-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-xs text-espresso-muted">
                  {t("অর্ডার আইডি", "Order ID")}
                </p>
                <p className="mt-0.5 font-mono font-semibold text-forest">
                  {lastOrder.orderId}
                </p>
              </div>
              <div>
                <p className="text-xs text-espresso-muted">
                  {t("মোবাইল নম্বর", "Phone")}
                </p>
                <p className="mt-0.5 font-medium tabular-nums">
                  {lastOrder.phone}
                </p>
              </div>
              <div className="sm:col-span-2">
                <p className="text-xs text-espresso-muted">
                  {t("ডেলিভারি ঠিকানা", "Delivery address")}
                </p>
                <p className="mt-0.5 text-espresso">
                  {lastOrder.customerName} — {lastOrder.address} ({areaLabel})
                </p>
              </div>
            </div>

            {/* Items */}
            <ul className="mt-4 divide-y divide-sand/70 text-sm">
              {lastOrder.items.map((item) => (
                <li
                  key={item.cartKey || `${item.id}-${item.variantLabel || "std"}`}
                  className="flex items-center justify-between gap-4 py-2.5"
                >
                  <span className="text-espresso">
                    {item.name} × {toBn(item.quantity)}
                  </span>
                  <span className="shrink-0 font-medium tabular-nums">
                    ৳{toBn(item.price * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
              <div className="flex justify-between text-espresso-muted">
                <span>{t("সাবটোটাল", "Subtotal")}</span>
                <span className="tabular-nums">৳{toBn(lastOrder.subtotal)}</span>
              </div>
              {lastOrder.couponCode && (lastOrder.discountAmount || 0) > 0 && (
                <div className="flex justify-between text-[#1F6E4A]">
                  <span>
                    {t(
                      `কুপন ছাড় (${lastOrder.couponCode})`,
                      `Coupon discount (${lastOrder.couponCode})`
                    )}
                  </span>
                  <span className="tabular-nums">
                    -৳{toBn(lastOrder.discountAmount || 0)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-espresso-muted">
                <span>{t("ডেলিভারি চার্জ", "Delivery")}</span>
                <span className="tabular-nums">
                  {lastOrder.deliveryCharge === 0 ? (
                    <span className="font-medium text-[#1F6E4A]">ফ্রি</span>
                  ) : (
                    `৳${toBn(lastOrder.deliveryCharge)}`
                  )}
                </span>
              </div>
              <div className="flex justify-between pt-2 text-base font-semibold text-forest">
                <span>{t("সর্বমোট (COD)", "Total (COD)")}</span>
                <span className="tabular-nums">৳{toBn(lastOrder.total)}</span>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-7 flex flex-col gap-3 print:hidden sm:flex-row">
              <button
                type="button"
                onClick={() => setShowReceipt(true)}
                className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-forest px-5 text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] sm:w-auto"
              >
                <Printer className="h-4 w-4" strokeWidth={1.6} />
                <span>রিসিট দেখুন / প্রিন্ট করুন</span>
              </button>

              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-12 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-terracotta px-5 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream sm:flex-1"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.6} />
                <span>
                  {t("WhatsApp-এ কনফার্ম করুন", "Confirm on WhatsApp")}
                </span>
              </a>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 print:hidden">
              <Link
                href="/track-order"
                className="text-sm font-medium text-forest underline underline-offset-4 hover:text-terracotta"
              >
                অর্ডার ট্র্যাক করুন →
              </Link>
              <Link
                href="/shop"
                className="text-sm font-medium text-espresso-muted hover:text-forest"
              >
                {t("আরও কেনাকাটা করুন", "Continue shopping")}
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* Auto-Opened 1-Page Printable Receipt Popup (Naturique Sandstone & Deep Forest Theme) */}
      <AnimatePresence>
        {showReceipt && lastOrder && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs print:static print:block print:bg-white print:p-0"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowReceipt(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
              className="receipt-exact-color max-h-[92vh] w-full max-w-[680px] overflow-y-auto overflow-x-hidden rounded-2xl border border-sand bg-ivory text-forest shadow-2xl print:flex print:max-h-none print:min-h-[297mm] print:w-full print:max-w-none print:flex-col print:overflow-visible print:rounded-none print:border-0 print:shadow-none"
            >
              {/* Deep Forest Brand Header Band */}
              <div className="receipt-exact-color flex flex-wrap items-center justify-between gap-4 bg-forest px-6 py-5 text-cream print:px-10 print:py-8 sm:px-7">
                <div className="flex items-center gap-3">
                  <Image
                    src="/images/logo-naturique-white.png"
                    alt="Naturique"
                    width={140}
                    height={44}
                    className="h-9 w-auto object-contain"
                  />
                  <div className="hidden h-7 w-px bg-cream/25 sm:block" aria-hidden="true" />
                  <p className="text-xs text-cream/80 tabular-nums">
                    {config.phone} · {config.email}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <p className="font-display text-base font-bold leading-tight text-honey">
                      অর্ডার রিসিট
                    </p>
                    <p className="text-[11px] font-semibold tracking-widest text-cream/75 uppercase">
                      INVOICE
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReceipt(false)}
                    aria-label="বন্ধ করুন"
                    className="rounded-lg p-1.5 text-cream/75 transition-colors hover:bg-forest-soft hover:text-cream print:hidden"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              </div>

              {/* 3px Honey Gold Accent Line */}
              <div className="receipt-exact-color h-[3px] w-full bg-honey" />

              {/* Body */}
              <div className="flex flex-1 flex-col space-y-5 px-6 py-5 print:space-y-7 print:px-10 print:py-8 sm:px-7">
                {/* 2-Column Customer & Order Meta */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="receipt-exact-color rounded-xl border border-sand bg-photo-tile p-3.5 text-xs leading-relaxed">
                    <p className="mb-1 text-xs font-bold text-forest">
                      গ্রাহকের তথ্য
                    </p>
                    <p className="text-sm font-semibold text-forest">
                      {lastOrder.customerName}
                    </p>
                    <p className="text-espresso-muted tabular-nums">
                      ফোন: {lastOrder.phone}
                    </p>
                    <p className="text-espresso-muted">
                      ঠিকানা: {lastOrder.address} ({areaLabel})
                    </p>
                  </div>

                  <div className="receipt-exact-color rounded-xl border border-sand bg-photo-tile p-3.5 text-xs leading-relaxed">
                    <div className="flex justify-between gap-2">
                      <span className="text-espresso-muted">অর্ডার নং:</span>
                      <span className="font-mono text-xs font-bold text-forest">
                        {lastOrder.orderId}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between gap-2">
                      <span className="text-espresso-muted">তারিখ:</span>
                      <span className="font-medium text-forest tabular-nums">
                        {new Date(lastOrder.createdAt).toLocaleDateString("bn-BD")}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between gap-2">
                      <span className="text-espresso-muted">পেমেন্ট:</span>
                      <span className="font-medium text-forest">
                        ক্যাশ অন ডেলিভারি (COD)
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between gap-2">
                      <span className="text-espresso-muted">অবস্থা:</span>
                      <span className="font-semibold text-[#1F6E4A]">
                        অর্ডার গৃহীত
                      </span>
                    </div>
                  </div>
                </div>

                {/* Clean Itemized Table */}
                <div className="overflow-hidden rounded-xl border border-sand">
                  <table className="w-full border-collapse text-xs sm:text-[13px]">
                    <thead>
                      <tr className="receipt-exact-color border-b border-sand bg-linen text-left font-semibold text-forest">
                        <th className="w-8 px-3 py-2.5 text-center">#</th>
                        <th className="px-3 py-2.5">পণ্য</th>
                        <th className="w-16 px-2 py-2.5 text-center">পরিমাণ</th>
                        <th className="w-20 px-2 py-2.5 text-right">দর</th>
                        <th className="w-24 px-3 py-2.5 text-right">মোট</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand/70">
                      {lastOrder.items.map((item, idx) => {
                        const comboMatch = item.name.match(
                          /^(.+?)\s*\(([^():]+):\s*(.+)\)$/
                        );
                        const displayName = comboMatch
                          ? toBn(
                              `${comboMatch[1].trim()} (${comboMatch[2].trim()})`
                            )
                          : toBn(item.name);
                        const subDetails = comboMatch
                          ? toBn(comboMatch[3].trim())
                          : "";
                        return (
                          <tr key={item.cartKey || `${item.id}-${idx}`}>
                            <td className="px-3 py-2.5 text-center align-top text-espresso-muted tabular-nums">
                              {toBn(idx + 1)}
                            </td>
                            <td className="px-3 py-2.5 align-top">
                              <p className="font-medium text-forest">
                                {displayName}
                              </p>
                              {subDetails && (
                                <p className="mt-0.5 text-[11px] leading-snug text-espresso-muted">
                                  {subDetails}
                                </p>
                              )}
                            </td>
                            <td className="px-2 py-2.5 text-center align-top text-espresso-muted tabular-nums">
                              {toBn(item.quantity)}
                            </td>
                            <td className="px-2 py-2.5 text-right align-top text-espresso-muted tabular-nums">
                              {formatTk(item.price)}
                            </td>
                            <td className="px-3 py-2.5 text-right align-top font-semibold text-forest tabular-nums">
                              {formatTk(item.price * item.quantity)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Right-Aligned Totals */}
                <div className="flex justify-end">
                  <div className="w-full max-w-[270px] space-y-2 text-xs sm:text-[13px]">
                    <div className="flex items-center justify-between text-espresso-muted">
                      <span>সাবটোটাল</span>
                      <span className="font-semibold text-forest tabular-nums">
                        {formatTk(lastOrder.subtotal)}
                      </span>
                    </div>
                    {lastOrder.discountAmount ? (
                      <div className="flex items-center justify-between text-terracotta">
                        <span>
                          কুপন ছাড়{" "}
                          {lastOrder.couponCode
                            ? `(${lastOrder.couponCode})`
                            : ""}
                        </span>
                        <span className="font-semibold tabular-nums">
                          -{formatTk(lastOrder.discountAmount)}
                        </span>
                      </div>
                    ) : null}
                    <div className="flex items-center justify-between text-espresso-muted">
                      <span>ডেলিভারি চার্জ</span>
                      <span className="font-semibold text-terracotta tabular-nums">
                        {lastOrder.deliveryCharge === 0
                          ? "ফ্রি"
                          : formatTk(lastOrder.deliveryCharge)}
                      </span>
                    </div>
                    <div className="receipt-exact-color flex items-center justify-between rounded-xl bg-forest px-4 py-3 text-sm font-bold text-cream sm:text-base">
                      <span>সর্বমোট (COD)</span>
                      <span className="text-honey tabular-nums">
                        {formatTk(lastOrder.total)}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Minimal Footer pinned to bottom on A4 print */}
                <div className="mt-auto border-t border-sand pt-4 text-center text-xs text-espresso-muted print:pt-5">
                  ধন্যবাদ, Naturique থেকে অর্ডার করার জন্য
                </div>

                {/* Screen-only Print & Close Buttons */}
                <div className="flex flex-col gap-2.5 pt-1 print:hidden sm:flex-row sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setShowReceipt(false)}
                    className="inline-flex h-10 items-center justify-center rounded-lg border border-forest bg-ivory px-5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                  >
                    বন্ধ করুন
                  </button>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-terracotta px-5 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                  >
                    <Printer className="h-4 w-4" />
                    <span>রিসিট প্রিন্ট করুন</span>
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="print:hidden">
        <Footer config={config} categories={categories} />
        <MobileBottomNav config={config} />
      </div>
    </div>
  );
}
