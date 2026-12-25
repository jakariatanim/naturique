"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import {
  CountUpNumber,
  EDITORIAL_EASE,
  EditorialPageFade,
  MotionReveal,
  ParallaxImageFrame,
  StaggerGroup,
  StaggerItem,
} from "@/components/common/MotionPrimitives";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { HeroSection } from "@/components/home/HeroSection";
import { ProductCard } from "@/components/product/ProductCard";
import { CouponPromoStrip } from "@/components/common/CouponPromoStrip";
import { StarRatingDisplay } from "@/components/common/StarRating";
import { ReviewForm } from "@/components/common/ReviewForm";
import { HOME_FAQ_ITEMS } from "@/lib/faqs";
import { toBn } from "@/lib/format";
import { mergeHomeLayout, type HomeSectionKey } from "@/lib/home-layout";
import type { CouponDefinition } from "@/lib/coupons";
import type { ReviewRecord } from "@/lib/db";
import type { Category, Product, SiteConfig } from "@/types";

interface HomeClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  initialReviews?: ReviewRecord[];
  settings?: Record<string, string>;
  coupons?: CouponDefinition[];
}

const DEFAULT_REVIEWS: ReviewRecord[] = [
  {
    id: -1,
    product_id: null,
    product_name: "পাবনা ডেইরি বিশুদ্ধ ঘি",
    customer_name: "রাশেদুল ইসলাম",
    location: "উত্তরা, ঢাকা",
    rating: 5,
    comment:
      "ঘিয়ের ঘ্রাণ ও দানা দারুণ। বাজারের ঘিয়ের সাথে তুলনা হয় না, পরিবারের সবাই খুব পছন্দ করেছে",
    image_path: "/images/reviews/avatar-male-1.jpg",
    status: "approved",
    created_at: "",
  },
  {
    id: -2,
    product_id: null,
    product_name: "সুন্দরবনের খাঁটি মধু",
    customer_name: "সাবিনা ইয়াসমিন",
    location: "ধানমন্ডি, ঢাকা",
    rating: 4.5,
    comment:
      "প্যাকেজিং খুবই পরিচ্ছন্ন ছিল। মধুটা একদম খাঁটি মনে হয়েছে, আবার অর্ডার করবো ইনশাআল্লাহ",
    image_path: "/images/reviews/avatar-female-1.jpg",
    status: "approved",
    created_at: "",
  },
  {
    id: -3,
    product_id: null,
    product_name: "পারিবারিক কম্বো প্যাক",
    customer_name: "মাহমুদুল হাসান",
    location: "নাসিরাবাদ, চট্টগ্রাম",
    rating: 4.5,
    comment:
      "একসাথে কম্বো নেওয়ায় অনেক সাশ্রয় হয়েছে। ঢাকার বাইরেও ঠিক সময়ে হাতে পেয়েছি",
    image_path: "/images/reviews/avatar-male-2.jpg",
    status: "approved",
    created_at: "",
  },
];

export function HomeClient({
  config,
  categories,
  products,
  initialReviews = [],
  settings = {},
  coupons,
}: HomeClientProps) {
  const [reviews, setReviews] = useState<ReviewRecord[]>(
    initialReviews.length > 0 ? initialReviews : DEFAULT_REVIEWS
  );
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number>(0);

  const bestSellers = products.slice(0, 4);
  const homeLayout = mergeHomeLayout(settings.home_layout_json);
  const visibleCategories = categories
    .filter((cat) => !homeLayout.hiddenCategorySlugs.includes(cat.slug))
    .slice(0, 8);

  const handleReviewSuccess = (newReview: ReviewRecord) => {
    setReviews((prev) => {
      const cleaned = prev.filter((r) => r.id > 0);
      return [newReview, ...cleaned].slice(0, 6);
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-espresso">
      <Header config={config} products={products} categories={categories} />

      <EditorialPageFade className="flex-1" pageKey="home">
        {homeLayout.sections
          .filter((sec) => sec.visible)
          .map((sec) => {
            const key: HomeSectionKey = sec.key;
            if (key === "hero") {
              return <HeroSection key={key} settings={settings} />;
            }
            if (key === "categories") {
              return (
                <section key={key} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
                  <MotionReveal>
                    <div className="mb-6 flex flex-col items-center gap-2 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
                          {sec.title || "ক্যাটাগরি অনুযায়ী দেখুন"}
                        </h2>
                        <p className="mt-1 text-sm text-espresso-muted">
                          {sec.subtitle || "পরিবারের প্রতিদিনের রান্না ও সুস্থতার খাঁটি উপাদান"}
                        </p>
                      </div>
                      <Link
                        href="/shop"
                        className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-forest bg-ivory px-4 py-2 text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:inline-flex"
                      >
                        <span>{sec.ctaText || "সব পণ্য"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </MotionReveal>

                  <StaggerGroup className="grid grid-cols-4 gap-2 sm:gap-3 lg:grid-cols-8">
                    {visibleCategories.map((cat) => (
                      <StaggerItem key={cat.id}>
                        <Link
                          href={`/shop?category=${cat.slug}`}
                          className="group block rounded-xl border border-sand bg-ivory p-1.5 text-center transition-[transform,border-color] duration-300 ease-out hover:-translate-y-1 hover:border-forest sm:p-2.5"
                        >
                          <div className="relative aspect-square overflow-hidden rounded-lg bg-photo-tile">
                            <Image
                              src={cat.image}
                              alt={cat.name}
                              fill
                              className="object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                            />
                          </div>
                          <p className="mt-1.5 truncate text-[11px] font-medium text-forest sm:mt-2 sm:text-xs">
                            {cat.name}
                          </p>
                        </Link>
                      </StaggerItem>
                    ))}
                  </StaggerGroup>

                  <div className="mt-6 flex justify-center sm:hidden">
                    <Link
                      href="/shop"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-forest px-7 text-sm font-medium text-cream shadow-sm transition-colors hover:bg-terracotta hover:text-[#FFFDF8] active:scale-[0.97]"
                    >
                      <span>{sec.ctaText || "সব পণ্য"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </section>
              );
            }
            if (key === "story") {
              return (
                <section key={key} className="border-y border-sand bg-ivory">
                  <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
                    <MotionReveal className="lg:col-span-6">
                      <ParallaxImageFrame className="aspect-[4/3] rounded-2xl border border-sand bg-photo-tile">
                        <Image
                          src="/images/naturique-collection.jpg"
                          alt="Naturique প্রাকৃতিক ভাণ্ডার"
                          fill
                          className="object-cover"
                        />
                      </ParallaxImageFrame>
                    </MotionReveal>
                    <MotionReveal delay={0.1} className="space-y-4 text-center lg:col-span-6 lg:text-left">
                      <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
                        {sec.title ||
                          settings.story_title ||
                          "সরাসরি উৎস থেকে, কোনো মধ্যস্বত্বভোগী ছাড়াই আপনার ঘরে"}
                      </h2>
                      <p className="text-sm leading-relaxed text-espresso-muted sm:text-base">
                        {sec.subtitle ||
                          settings.story_body ||
                          "পাবনার খাঁটি গাওয়া ঘি, সুন্দরবনের কাঁচা মধু, কাঠের ঘানিতে ভাঙানো তেল এবং বাছাইকৃত খেজুর—প্রতিটি পণ্য ছোট ব্যাচে মান যাচাইয়ের পর নিরাপদ প্যাকেজিংয়ে পৌঁছে দেওয়া হয়"}
                      </p>
                      <div className="grid grid-cols-3 gap-3 border-y border-sand py-4">
                        <div>
                          <p className="font-display text-xl font-semibold text-forest sm:text-2xl">
                            <CountUpNumber to={100} suffix="%" />
                          </p>
                          <p className="text-xs text-espresso-muted">কেমিক্যাল মুক্ত</p>
                        </div>
                        <div>
                          <p className="font-display text-xl font-semibold text-forest sm:text-2xl">
                            <CountUpNumber to={64} suffix=" জেলা" />
                          </p>
                          <p className="text-xs text-espresso-muted">হোম ডেলিভারি</p>
                        </div>
                        <div>
                          <p className="font-display text-xl font-semibold text-forest sm:text-2xl">
                            <CountUpNumber to={25} suffix="%" />
                          </p>
                          <p className="text-xs text-espresso-muted">কম্বো সাশ্রয়</p>
                        </div>
                      </div>
                      <div className="flex justify-center pt-2 lg:justify-start">
                        <Link
                          href="/shop"
                          className="group inline-flex h-12 items-center justify-center gap-2.5 rounded-xl bg-forest px-8 text-sm font-medium text-cream shadow-sm transition-[background-color,color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-terracotta hover:text-[#FFFDF8] hover:shadow-md active:scale-[0.97] sm:text-[15px]"
                        >
                          <span>{sec.ctaText || "সকল পণ্য দেখুন"}</span>
                          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </MotionReveal>
                  </div>
                </section>
              );
            }
            if (key === "best_sellers") {
              return (
                <section key={key} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                  <MotionReveal>
                    <div className="mb-6 flex flex-col items-center gap-2 text-center sm:flex-row sm:items-end sm:justify-between sm:text-left">
                      <div>
                        <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
                          {sec.title || "সবচেয়ে বেশি পছন্দ করা পণ্য"}
                        </h2>
                        <p className="mt-1 text-sm text-espresso-muted">
                          {sec.subtitle || "ক্রেতাদের নিয়মিত তালিকায় থাকা জনপ্রিয় পণ্যসমূহ"}
                        </p>
                      </div>
                      <Link
                        href="/shop"
                        className="hidden shrink-0 items-center gap-1.5 rounded-lg border border-forest bg-ivory px-4 py-2 text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:inline-flex"
                      >
                        <span>{sec.ctaText || "আরও দেখুন"}</span>
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </div>
                  </MotionReveal>
                  <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
                    {bestSellers.map((p, idx) => (
                      <ProductCard key={p.id} product={p} index={idx} />
                    ))}
                  </div>
                  <div className="mt-6 flex justify-center sm:hidden">
                    <Link
                      href="/shop"
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-forest px-7 text-sm font-medium text-cream shadow-sm transition-colors hover:bg-terracotta hover:text-[#FFFDF8] active:scale-[0.97]"
                    >
                      <span>{sec.ctaText || "আরও দেখুন"}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  </div>
                </section>
              );
            }
            if (key === "coupons") {
              return (
                <CouponPromoStrip
                  key={key}
                  coupons={coupons}
                  freeDeliveryThreshold={config.free_delivery_threshold}
                />
              );
            }
            if (key === "dual_promo") {
              return (
                <section key={key} className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8 lg:pb-16">
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="flex flex-col justify-between rounded-2xl bg-forest p-7 text-center text-cream md:text-left">
                      <div>
                        <p className="text-xs font-medium text-honey">
                          নিজের পছন্দমতো প্যাক
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-semibold">
                          {sec.title || "নিজের মতো কম্বো সাজান"}
                        </h3>
                        <p className="mt-2 text-sm text-cream/80">
                          যেকোনো পণ্য বেছে নিন—{toBn(3)}+ পণ্যে ৳{toBn(100)} এবং {toBn(5)}+ পণ্যে ৳{toBn(250)} কম্বো ছাড়
                        </p>
                      </div>
                      <div className="mt-6">
                        <Link
                          href="/pantry#custom-combo-section"
                          className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-5 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-ivory hover:text-forest"
                        >
                          কাস্টম কম্বো বানান
                        </Link>
                      </div>
                    </div>

                    <div className="flex flex-col justify-between rounded-2xl border border-sand bg-ivory p-7 text-center md:text-left">
                      <div>
                        <p className="text-xs font-medium text-terracotta">
                          নিয়মিত সাশ্রয়
                        </p>
                        <h3 className="mt-1 font-display text-2xl font-semibold text-forest">
                          {sec.subtitle || "বিশেষ মূল্য ছাড়ের পণ্য"}
                        </h3>
                        <p className="mt-2 text-sm text-espresso-muted">
                          পরিবারের প্রতিদিনের খাঁটি বাজারে বিশেষ ছাড়কৃত পণ্যসমূহ এক জায়গায়
                        </p>
                      </div>
                      <div className="mt-6">
                        <Link
                          href="/offers"
                          className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
                        >
                          ছাড়ের পণ্য দেখুন
                        </Link>
                      </div>
                    </div>
                  </div>
                </section>
              );
            }
            if (key === "family_combo") {
              return (
                <section key={key} className="bg-forest text-cream">
                  <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-16">
                    <MotionReveal className="space-y-4 text-center lg:col-span-6 lg:text-left">
                      <h2 className="font-display text-2xl font-semibold sm:text-3xl lg:text-4xl">
                        {sec.title || "পরিবারের আকার অনুযায়ী খাঁটি কম্বো প্যাক"}
                      </h2>
                      <p className="mx-auto max-w-xl text-sm leading-relaxed text-cream/85 sm:text-base lg:mx-0">
                        {sec.subtitle ||
                          `${toBn(2)} জন, ${toBn(3)} জন, ${toBn(4)} জন এবং যৌথ পরিবারের জন্য আলাদা কম্বো প্যাকেজ। এক সাথে কিনলে ${toBn(20)}% থেকে ${toBn(25)}% পর্যন্ত বিশেষ সাশ্রয়`}
                      </p>
                      <div className="flex justify-center pt-2 lg:justify-start">
                        <Link
                          href="/pantry"
                          className="inline-flex h-11 items-center justify-center rounded-lg bg-terracotta px-7 text-sm font-medium text-[#FFFDF8] transition-[background-color,color,transform] duration-200 hover:bg-ivory hover:text-forest active:scale-[0.97]"
                        >
                          {sec.ctaText || "কম্বো প্যাক দেখুন"}
                        </Link>
                      </div>
                    </MotionReveal>
                    <MotionReveal delay={0.1} className="lg:col-span-6">
                      <ParallaxImageFrame className="aspect-[4/3] rounded-2xl">
                        <Image
                          src="/images/combo-box.jpg"
                          alt="পরিবারের আকার অনুযায়ী খাঁটি কম্বো প্যাক"
                          fill
                          className="object-cover"
                        />
                      </ParallaxImageFrame>
                    </MotionReveal>
                  </div>
                </section>
              );
            }
            if (key === "reviews") {
              return (
                <section key={key} className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                  <div className="mb-8 text-center">
                    <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
                      {sec.title || "গ্রাহকদের অভিজ্ঞতা"}
                    </h2>
                    <p className="mt-1 text-sm text-espresso-muted">
                      {sec.subtitle || "আমাদের পণ্য নিয়ে পরিবারের সদস্যদের বাস্তব মতামত"}
                    </p>
                  </div>

                  <StaggerGroup className="grid grid-cols-1 gap-3.5 sm:gap-5 md:grid-cols-3">
                    {reviews.slice(0, 6).map((r) => (
                      <StaggerItem
                        key={r.id}
                        className="grid grid-cols-[100px_1fr] items-center gap-3.5 rounded-xl border border-sand bg-ivory p-4 transition-colors duration-300 hover:border-forest sm:p-5"
                      >
                        {/* Left Column: Centered Avatar + Name + Location */}
                        <div className="flex flex-col items-center border-r border-sand/70 pr-3 text-center">
                          {r.image_path ? (
                            <img
                              src={r.image_path}
                              alt={r.customer_name}
                              loading="lazy"
                              decoding="async"
                              className="h-11 w-11 shrink-0 rounded-full border border-sand object-cover"
                            />
                          ) : (
                            <span
                              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-sand bg-photo-tile text-espresso-muted"
                              aria-hidden="true"
                            >
                              <svg
                                viewBox="0 0 24 24"
                                className="h-6 w-6"
                                fill="currentColor"
                              >
                                <circle cx="12" cy="8.5" r="4" />
                                <path d="M4.5 19.5c0-3.6 3.4-6 7.5-6s7.5 2.4 7.5 6v1h-15v-1Z" />
                              </svg>
                            </span>
                          )}
                          <p className="mt-2 w-full truncate text-xs font-semibold leading-tight text-forest">
                            {r.customer_name}
                          </p>
                          <p className="mt-0.5 w-full truncate text-[10px] leading-tight text-espresso-muted">
                            {r.location}
                          </p>
                        </div>

                        {/* Right Column: Rating First + Experience Comment */}
                        <div className="min-w-0 text-left">
                          <StarRatingDisplay rating={r.rating} size="sm" showValue />
                          <p className="mt-2 text-xs leading-relaxed text-espresso sm:text-sm">
                            &ldquo;{r.comment}&rdquo;
                          </p>
                        </div>
                      </StaggerItem>
                    ))}
                  </StaggerGroup>

                  <div className="mt-8 flex justify-center">
                    <button
                      type="button"
                      onClick={() => setIsReviewModalOpen(true)}
                      className="inline-flex h-11 items-center justify-center rounded-lg border border-forest bg-ivory px-7 text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                    >
                      {sec.ctaText || "আপনার অভিজ্ঞতা জানান"}
                    </button>
                  </div>
                </section>
              );
            }
            if (key === "faq") {
              return (
                <section key={key} className="border-t border-sand bg-ivory">
                  <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
                    <div className="mb-6 text-center">
                      <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
                        {sec.title || "সাধারণ কিছু প্রশ্ন"}
                      </h2>
                      <p className="mt-1 text-sm text-espresso-muted">
                        {sec.subtitle || "অর্ডার ও ডেলিভারি নিয়ে সবচেয়ে বেশি জিজ্ঞাসিত প্রশ্নসমূহ"}
                      </p>
                    </div>

                    <div className="divide-y divide-sand rounded-xl border border-sand bg-linen/60">
                      {HOME_FAQ_ITEMS.map((f, i) => (
                        <div key={f.q} className="px-5 py-4">
                          <button
                            type="button"
                            onClick={() => setOpenFaq(openFaq === i ? -1 : i)}
                            className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-forest sm:text-base"
                          >
                            <span>{f.q}</span>
                            <ChevronDown
                              className={`h-4 w-4 shrink-0 transition-transform ${
                                openFaq === i ? "rotate-180" : ""
                              }`}
                            />
                          </button>
                          <AnimatePresence initial={false}>
                            {openFaq === i && (
                              <motion.div
                                key="faq-body"
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: "auto" }}
                                exit={{ opacity: 0, height: 0 }}
                                transition={{ duration: 0.3, ease: EDITORIAL_EASE }}
                                className="overflow-hidden"
                              >
                                <p className="mt-2 text-sm leading-relaxed text-espresso-muted">
                                  {f.a}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      ))}
                    </div>

                    <div className="mt-7 flex justify-center">
                      <Link
                        href="/faq"
                        className="inline-flex h-11 items-center justify-center rounded-lg bg-forest px-7 text-sm font-medium text-cream transition-[background-color,color,transform] duration-200 hover:bg-terracotta hover:text-[#FFFDF8] active:scale-[0.97]"
                      >
                        {sec.ctaText || "আরও প্রশ্নের উত্তর জানুন"}
                      </Link>
                    </div>
                  </div>
                </section>
              );
            }
            return null;
          })}
      </EditorialPageFade>

      {/* Smooth Review Modal */}
      <AnimatePresence>
        {isReviewModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: EDITORIAL_EASE }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-forest-dark/50 p-4 backdrop-blur-xs"
            onClick={(e) => {
              if (e.target === e.currentTarget) setIsReviewModalOpen(false);
            }}
          >
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.32, ease: EDITORIAL_EASE }}
              className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-sand bg-ivory p-6 shadow-md sm:p-7"
            >
              <div className="mb-4 flex items-center justify-between border-b border-sand pb-3">
                <div>
                  <h3 className="font-display text-xl font-semibold text-forest">
                    আপনার অভিজ্ঞতা জানান
                  </h3>
                  <p className="text-xs text-espresso-muted">
                    আপনার মতামত অন্য গ্রাহকদের সঠিক সিদ্ধান্ত নিতে সাহায্য করবে
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsReviewModalOpen(false)}
                  className="rounded-lg p-1.5 text-espresso-muted hover:bg-photo-tile hover:text-forest"
                  aria-label="বন্ধ করুন"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ReviewForm
                onSuccess={(review) => {
                  handleReviewSuccess(review);
                }}
                onCancel={() => setIsReviewModalOpen(false)}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
