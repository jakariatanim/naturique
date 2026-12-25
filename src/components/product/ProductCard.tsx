"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { useCart } from "@/context/CartContext";
import { toBn } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Product } from "@/types";

interface ProductCardProps {
  product: Product;
  index?: number;
}

export function ProductCard({ product, index = 0 }: ProductCardProps) {
  const { t } = useLanguage();
  const { addItem } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const secondaryImage =
    product.images && product.images.length > 1
      ? product.images.find((img) => img && img !== product.thumbnail)
      : undefined;

  const handleAddOnly = () => {
    addItem(product, 1, false);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  const handleBuyNow = () => {
    addItem(product, 1, true);
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{
        duration: 0.55,
        delay: Math.min(index, 7) * 0.06,
        ease: EDITORIAL_EASE,
      }}
      className="group flex h-full flex-col overflow-hidden rounded-xl border border-sand bg-ivory transition-[transform,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-forest"
    >
      <Link
        href={`/product/${product.id}`}
        className="relative block aspect-square w-full overflow-hidden bg-photo-tile"
      >
        <Image
          src={product.thumbnail}
          alt={product.name}
          fill
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
          className={`object-cover object-center transition-[transform,opacity] duration-500 ease-out group-hover:scale-105 ${
            secondaryImage ? "group-hover:opacity-0" : ""
          }`}
        />
        {secondaryImage && (
          <Image
            src={secondaryImage}
            alt={`${product.name} — ২য় ছবি`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-cover object-center opacity-0 transition-[transform,opacity] duration-500 ease-out group-hover:scale-105 group-hover:opacity-100"
          />
        )}
        {product.on_sale && product.discount_percent > 0 && (
          <span className="absolute left-2.5 top-2.5 z-10 rounded-md bg-terracotta px-2 py-0.5 text-xs font-medium text-[#FFFDF8] tabular-nums">
            -{toBn(product.discount_percent)}%
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-3 sm:p-4">
        <p className="text-xs text-espresso-muted">
          {product.categories[0] || t("অর্গানিক", "Organic")}
        </p>

        <h3 className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-forest sm:text-[15px]">
          <Link
            href={`/product/${product.id}`}
            className="transition-colors hover:text-terracotta"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto pt-3">
          <div className="flex items-baseline gap-2">
            <span className="text-base font-semibold text-forest tabular-nums">
              ৳{toBn(product.price)}
            </span>
            {product.on_sale && product.regular_price > product.price && (
              <span className="text-xs text-espresso-muted line-through tabular-nums">
                ৳{toBn(product.regular_price)}
              </span>
            )}
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
            <button
              type="button"
              disabled={!product.in_stock}
              onClick={handleAddOnly}
              className={`flex h-10 w-full items-center justify-center rounded-lg border text-xs font-medium transition-[background-color,color,transform] duration-200 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 ${
                justAdded
                  ? "border-forest bg-forest text-cream"
                  : "border-forest bg-transparent text-forest hover:bg-forest hover:text-cream"
              }`}
            >
              {!product.in_stock
                ? t("স্টক শেষ", "Out of stock")
                : justAdded
                ? t("যোগ হয়েছে", "Added")
                : t("ব্যাগে রাখুন", "Add to bag")}
            </button>

            <button
              type="button"
              disabled={!product.in_stock}
              onClick={handleBuyNow}
              className="flex h-10 w-full items-center justify-center rounded-lg bg-terracotta text-xs font-medium text-[#FFFDF8] transition-[background-color,color,transform] duration-200 hover:bg-forest hover:text-cream active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {!product.in_stock
                ? t("স্টক শেষ", "Out of stock")
                : t("এখনই কিনুন", "Buy now")}
            </button>
          </div>
        </div>
      </div>
    </motion.article>
  );
}
