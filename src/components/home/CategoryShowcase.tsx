"use client";

import Image from "next/image";
import Link from "next/link";
import { useLanguage } from "@/lib/i18n";
import type { Category } from "@/types";

interface CategoryShowcaseProps {
  categories: Category[];
}

export function CategoryShowcase({ categories }: CategoryShowcaseProps) {
  const { t } = useLanguage();

  return (
    <section
      id="categories"
      className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14"
    >
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-display text-xl font-semibold text-forest sm:text-2xl">
          {t("ক্যাটাগরি অনুযায়ী দেখুন", "Shop by category")}
        </h2>
        <Link
          href="/shop"
          className="text-sm font-medium text-terracotta-dark transition-colors hover:text-forest"
        >
          {t("সব পণ্য", "View all")}
        </Link>
      </div>

      {/* Horizontal scroll on mobile, clean grid on desktop */}
      <div className="mt-6 flex gap-4 overflow-x-auto pb-2 sm:grid sm:grid-cols-4 sm:gap-6 sm:overflow-visible sm:pb-0 lg:grid-cols-8">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/shop?category=${category.slug}`}
            className="group flex shrink-0 flex-col items-center text-center sm:shrink"
          >
            <div className="relative h-20 w-20 overflow-hidden rounded-full border border-sand bg-ivory p-1 transition-colors group-hover:border-terracotta sm:h-24 sm:w-24">
              <div className="relative h-full w-full overflow-hidden rounded-full bg-photo-tile">
                <Image
                  src={category.image}
                  alt={category.name}
                  fill
                  sizes="96px"
                  className="object-cover"
                />
              </div>
            </div>
            <span className="mt-2.5 text-sm font-medium text-espresso transition-colors group-hover:text-forest">
              {category.name}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
