"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect } from "react";
import { Minus, Plus, Trash2, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { useCart } from "@/context/CartContext";
import { formatTotalAmount } from "@/lib/variants";
import { useLanguage } from "@/lib/i18n";
import { FREE_DELIVERY_THRESHOLD } from "@/lib/coupons";
import { COMBO_THUMBNAIL } from "@/lib/combos";
import { toBn } from "@/lib/format";

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotal,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();
  const { t } = useLanguage();

  useEffect(() => {
    if (!isDrawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeDrawer();
    };
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  const remaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
  const progress = Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100);

  return (
    <AnimatePresence>
      {isDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={t("শপিং কার্ট", "Shopping cart")}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
            className="absolute inset-0 bg-espresso/45 backdrop-blur-[1px]"
            onClick={closeDrawer}
          />

          {/* Drawer Panel */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ duration: 0.36, ease: EDITORIAL_EASE }}
            className="relative z-10 flex h-dvh w-full max-w-md flex-col bg-ivory shadow-lg will-change-transform"
          >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-sand px-5 py-4">
          <h2 className="font-display text-lg font-semibold text-forest">
            {t(`আপনার কার্ট (${toBn(itemCount)})`, `Your cart (${itemCount})`)}
          </h2>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label={t("বন্ধ করুন", "Close cart")}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-sand bg-linen/70 text-forest transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
          >
            <X className="h-5 w-5" strokeWidth={1.9} />
          </button>
        </div>

        {/* Free Delivery Progress */}
        {items.length > 0 && (
          <div className="border-b border-sand bg-linen/70 px-5 py-3">
            <p className="text-xs text-espresso-muted">
              {remaining > 0
                ? t(
                    `ফ্রি ডেলিভারির জন্য আরও ৳${toBn(remaining)} যোগ করুন`,
                    `Add ৳${remaining} more for free delivery`
                  )
                : t(
                    "আপনি ফ্রি ডেলিভারির যোগ্য হয়েছেন",
                    "You qualify for free delivery"
                  )}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sand">
              <div
                className="h-full bg-forest transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Items List */}
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <p className="text-base font-medium text-forest">
                {t("আপনার কার্ট খালি", "Your cart is empty")}
              </p>
              <p className="mt-1 text-sm text-espresso-muted">
                {t(
                  "পছন্দের পণ্য বেছে কার্টে যোগ করুন",
                  "Browse our organic products and add them to your cart"
                )}
              </p>
              <Link
                href="/shop"
                onClick={closeDrawer}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
              >
                {t("শপে যান", "Go to shop")}
              </Link>
            </div>
          ) : (
            <ul className="divide-y divide-sand/80">
              {items.map((item) => {
                const isCombo = item.id >= 9000;
                const itemHref = isCombo ? "/pantry" : `/product/${item.id}`;
                return (
                <li key={item.cartKey} className="flex gap-3.5 py-4 first:pt-0">
                  <Link
                    href={itemHref}
                    onClick={closeDrawer}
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

                  <div className="flex min-w-0 flex-1 flex-col">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Link
                          href={itemHref}
                          onClick={closeDrawer}
                          className="line-clamp-2 text-sm font-medium text-espresso hover:text-terracotta"
                        >
                          {item.name}
                        </Link>
                        {item.variantLabel && !isCombo && (
                          <p className="mt-0.5 text-xs text-espresso-muted tabular-nums">
                            {item.variantLabel}
                            {item.unitValue && item.unitType
                              ? ` · মোট ${formatTotalAmount(
                                  item.unitValue,
                                  item.unitType,
                                  item.quantity
                                )}`
                              : ""}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.cartKey)}
                        aria-label={t("সরিয়ে ফেলুন", "Remove item")}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-espresso-muted transition-colors hover:bg-terracotta/10 hover:text-terracotta"
                      >
                        <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                      </button>
                    </div>

                    <div className="mt-auto flex items-center justify-between pt-2">
                      <div className="inline-flex items-center overflow-hidden rounded-lg border border-sand bg-linen/50">
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.cartKey, item.quantity - 1)
                          }
                          aria-label={t("কমান", "Decrease quantity")}
                          className="inline-flex h-10 w-10 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream"
                        >
                          <Minus className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                        <span className="min-w-[2rem] text-center text-xs font-medium tabular-nums">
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
                          <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>

                      <span className="text-sm font-semibold text-forest tabular-nums">
                        ৳{toBn(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </li>
                );
              })}
            </ul>
          )}
        </div>

        {/* Footer Actions */}
        {items.length > 0 && (
          <div className="border-t border-sand bg-linen/50 px-5 py-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-espresso-muted">
                {t("সাবটোটাল", "Subtotal")}
              </span>
              <span className="text-lg font-semibold text-forest tabular-nums">
                ৳{toBn(subtotal)}
              </span>
            </div>
            <p className="mt-1 text-xs text-espresso-muted">
              {t(
                "ডেলিভারি চার্জ চেকআউট পেজে হিসাব করা হবে",
                "Delivery charge calculated at checkout"
              )}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="inline-flex h-11 items-center justify-center rounded-lg border border-forest bg-ivory text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
              >
                {t("কার্ট দেখুন", "View cart")}
              </Link>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="inline-flex h-11 items-center justify-center rounded-lg bg-terracotta text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
              >
                {t("চেকআউট করুন", "Checkout")}
              </Link>
            </div>
          </div>
        )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
