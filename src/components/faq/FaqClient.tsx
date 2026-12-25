"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { FAQ_ITEMS } from "@/lib/faqs";
import type { Category, Product, SiteConfig } from "@/types";

interface FaqClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  intro?: string;
}

export function FaqClient({ config, categories, products, intro }: FaqClientProps) {
  const faqCategories = Array.from(new Set(FAQ_ITEMS.map((f) => f.category)));
  const [selectedCat, setSelectedCat] = useState<string>("all");
  const [openIndex, setOpenIndex] = useState<number>(0);

  const visibleFaqs =
    selectedCat === "all"
      ? FAQ_ITEMS
      : FAQ_ITEMS.filter((f) => f.category === selectedCat);

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            সাধারণ প্রশ্নোত্তর
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">
            {intro ||
              "অর্ডার, ডেলিভারি, পেমেন্ট, কম্বো অফার এবং পণ্যের মান সম্পর্কিত প্রয়োজনীয় সব উত্তর এক জায়গায়"}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        {/* Category Filter Tabs with Sliding layoutId Pill */}
        <div className="mb-6 flex flex-wrap justify-center gap-2">
          {["all", ...faqCategories].map((cat) => {
            const isActive = selectedCat === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setSelectedCat(cat);
                  setOpenIndex(0);
                }}
                className={`relative min-h-[40px] rounded-lg border px-4 py-2 text-xs font-medium transition-colors sm:text-sm ${
                  isActive
                    ? "border-forest text-cream"
                    : "border-sand bg-ivory text-forest hover:border-forest"
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="faq-active-pill"
                    transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
                    className="absolute inset-0 -z-0 rounded-md bg-forest"
                  />
                )}
                <span className="relative z-10">
                  {cat === "all" ? "সব প্রশ্ন" : cat}
                </span>
              </button>
            );
          })}
        </div>

        {/* Accordion List */}
        <div className="divide-y divide-sand rounded-2xl border border-sand bg-ivory">
          {visibleFaqs.map((item, idx) => (
            <div key={item.q} className="px-5 py-4 sm:px-6 sm:py-5">
              <button
                type="button"
                onClick={() => setOpenIndex(openIndex === idx ? -1 : idx)}
                className="flex w-full items-center justify-between gap-4 text-left"
              >
                <div>
                  <span className="block text-xs font-medium text-terracotta-dark">
                    {item.category}
                  </span>
                  <span className="mt-0.5 block text-sm font-semibold text-forest sm:text-base">
                    {item.q}
                  </span>
                </div>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-forest transition-transform ${
                    openIndex === idx ? "rotate-180" : ""
                  }`}
                />
              </button>
              <AnimatePresence initial={false}>
                {openIndex === idx && (
                  <motion.div
                    key="faq-answer"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                    className="overflow-hidden"
                  >
                    <p className="mt-2.5 text-sm leading-relaxed text-espresso-muted">
                      {item.a}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          ))}
        </div>

        {/* Still Have Questions CTA */}
        <div className="mt-10 rounded-2xl border border-sand bg-ivory p-6 text-center sm:p-8">
          <h2 className="font-display text-xl font-semibold text-forest">
            আপনার প্রশ্নের উত্তর খুঁজে পাননি?
          </h2>
          <p className="mt-1.5 text-sm text-espresso-muted">
            সরাসরি আমাদের সাপোর্ট টিমের সাথে যোগাযোগ করুন অথবা অভিযোগ কেন্দ্রে জানান
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <Link
              href="/contact"
              className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
            >
              যোগাযোগ করুন
            </Link>
            <Link
              href="/complaint"
              className="inline-flex h-10 items-center justify-center rounded-lg border border-forest bg-ivory px-6 text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
            >
              সহায়তা ও অভিযোগ কেন্দ্র
            </Link>
          </div>
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
