"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MessageCircle, Minus, Plus, X } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { ProductCard } from "@/components/product/ProductCard";
import { StarRatingDisplay } from "@/components/common/StarRating";
import { ReviewForm } from "@/components/common/ReviewForm";
import { useCart } from "@/context/CartContext";
import { getSampleProductReviews } from "@/lib/default-reviews";
import { toBn } from "@/lib/format";
import type { ReviewRecord } from "@/lib/db";
import {
  formatTotalAmount,
  getProductTrustMeta,
  getProductVariants,
} from "@/lib/variants";
import type { Category, Product, SiteConfig } from "@/types";

interface ProductDetailClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  product: Product;
  relatedProducts: Product[];
  initialReviews?: ReviewRecord[];
}

export function ProductDetailClient({
  config,
  categories,
  products,
  product,
  relatedProducts,
  initialReviews = [],
}: ProductDetailClientProps) {
  const { addItem } = useCart();
  const sampleReviews = useMemo(
    () => getSampleProductReviews(product),
    [product]
  );
  const [productReviews, setProductReviews] = useState<ReviewRecord[]>(
    initialReviews.length > 0 ? [...initialReviews, ...sampleReviews] : sampleReviews
  );
  const [showReviewForm, setShowReviewForm] = useState(false);

  const avgRating = useMemo(() => {
    if (productReviews.length === 0) return product.rating || 5;
    const sum = productReviews.reduce((acc, r) => acc + r.rating, 0);
    return sum / productReviews.length;
  }, [productReviews, product.rating]);

  const variants = useMemo(() => getProductVariants(product), [product]);
  const trustMeta = useMemo(() => getProductTrustMeta(product), [product]);

  // Build multi-image gallery combining product images + curated category lifestyle shots
  const gallery = useMemo(() => {
    const slug = product.category_slugs[0] || "";
    const extraByCategory: Record<string, string[]> = {
      ghee: ["/images/hero-card-ghee.jpg"],
      honey: ["/images/hero-card-honey.jpg"],
      dates: ["/images/hero-card-dates.jpg"],
      spices: ["/images/hero-card-spices.jpg"],
      oil: ["/images/hero-spices-tea.jpg"],
      herbs: ["/images/Masala-Chai-Tea-Recipe-Card.jpg"],
    };
    const merged = [...(product.images || []), product.thumbnail, ...(extraByCategory[slug] || [])];
    return Array.from(new Set(merged.filter(Boolean)));
  }, [product]);

  const [selectedImage, setSelectedImage] = useState(gallery[0]);
  const [selectedVariantId, setSelectedVariantId] = useState(
    variants[0]?.id || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  // Cursor-following lens zoom state
  const [isZoomed, setIsZoomed] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const activeVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0];
  const unitPrice = activeVariant ? activeVariant.price : product.price;
  const regularPrice = activeVariant
    ? activeVariant.regularPrice
    : product.regular_price;
  const subtotal = unitPrice * quantity;
  const totalAmountLabel = activeVariant
    ? formatTotalAmount(
        activeVariant.unitValue,
        activeVariant.unitType,
        quantity
      )
    : `${quantity} টি`;

  const whatsappMessage = encodeURIComponent(
    `আসসালামু আলাইকুম, আমি Naturique থেকে অর্ডার করতে চাই:\nপণ্য: ${product.name}\nসাইজ/প্যাক: ${activeVariant?.label || "স্ট্যান্ডার্ড"}\nপরিমাণ: ${quantity} টি (মোট ${totalAmountLabel})\nমোট মূল্য: ৳${subtotal}`
  );
  const whatsappOrderUrl = `https://wa.me/${config.whatsapp}?text=${whatsappMessage}`;

  const primarySlug = product.category_slugs[0];
  const primaryCategory = product.categories[0];

  const handleAddToBag = () => {
    addItem(product, quantity, false, activeVariant);
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1100);
  };

  const handleBuyNow = () => {
    addItem(product, quantity, true, activeVariant);
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.min(100, Math.max(0, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(100, Math.max(0, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomOrigin({ x, y });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        {/* Clean Breadcrumb */}
        <nav
          aria-label="Breadcrumb"
          className="mb-6 flex flex-wrap items-center gap-2 text-xs text-espresso-muted sm:text-sm"
        >
          <Link href="/" className="transition-colors hover:text-forest">
            হোম
          </Link>
          <span>/</span>
          <Link href="/shop" className="transition-colors hover:text-forest">
            সকল পণ্য
          </Link>
          {primarySlug && primaryCategory && (
            <>
              <span>/</span>
              <Link
                href={`/shop?category=${primarySlug}`}
                className="transition-colors hover:text-forest"
              >
                {primaryCategory}
              </Link>
            </>
          )}
        </nav>

        {/* Main Split Layout */}
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12">
          {/* Left: Cursor-Zoom Main Image + Multi-Image Thumbnails */}
          <div className="lg:col-span-6">
            <div
              onMouseEnter={() => setIsZoomed(true)}
              onMouseLeave={() => setIsZoomed(false)}
              onMouseMove={handleMouseMove}
              className="relative aspect-square w-full cursor-zoom-in overflow-hidden rounded-xl border border-sand bg-photo-tile"
            >
              <div
                style={{
                  transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                  transform: isZoomed ? "scale(2.15)" : "scale(1)",
                }}
                className="relative h-full w-full transition-transform duration-150 ease-out"
              >
                <Image
                  src={selectedImage}
                  alt={product.name}
                  fill
                  loading="eager"
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover object-center"
                />
              </div>

              {product.on_sale && product.discount_percent > 0 && !isZoomed && (
                <span className="absolute left-4 top-4 rounded-md bg-terracotta px-2.5 py-1 text-xs font-medium text-[#FFFDF8] tabular-nums">
                  -{toBn(product.discount_percent)}%
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
                {gallery.map((imgSrc, idx) => (
                  <button
                    key={`${imgSrc}-${idx}`}
                    type="button"
                    onClick={() => setSelectedImage(imgSrc)}
                    className={`relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border bg-photo-tile transition-colors ${
                      selectedImage === imgSrc
                        ? "border-forest ring-1 ring-forest"
                        : "border-sand hover:border-forest/60"
                    }`}
                  >
                    <Image
                      src={imgSrc}
                      alt={`${product.name} ছবি ${idx + 1}`}
                      fill
                      sizes="80px"
                      className="object-cover object-center"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Variant Selector, Live Total Weight/Volume & Actions */}
          <div className="lg:col-span-6">
            {primaryCategory && (
              <Link
                href={primarySlug ? `/shop?category=${primarySlug}` : "/shop"}
                className="text-xs font-medium text-terracotta-dark transition-colors hover:text-forest sm:text-sm"
              >
                {primaryCategory}
              </Link>
            )}

            <h1 className="mt-2 font-display text-2xl font-semibold leading-snug text-forest sm:text-3xl">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-baseline gap-3">
              <span className="text-3xl font-semibold text-forest tabular-nums">
                ৳{toBn(unitPrice)}
              </span>
              {regularPrice > unitPrice && (
                <span className="text-base text-espresso-muted line-through tabular-nums">
                  ৳{toBn(regularPrice)}
                </span>
              )}
              <span className="text-xs text-espresso-muted">
                / {activeVariant?.label}
              </span>
            </div>

            <p className="mt-1.5 text-sm text-espresso-muted">
              {product.in_stock ? "স্টকে আছে" : "স্টক শেষ"}
            </p>

            {product.short_description && (
              <p className="mt-4 text-sm leading-relaxed text-forest/90 sm:text-base">
                {product.short_description}
              </p>
            )}

            {/* Pack Size / Unit Variant Selector */}
            <div className="mt-6 border-t border-sand pt-5">
              <p className="text-sm font-medium text-forest">
                সাইজ / পরিমাণ বেছে নিন
              </p>
              <div className="mt-2.5 flex flex-wrap gap-2.5">
                {variants.map((variant) => {
                  const selected = variant.id === activeVariant?.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariantId(variant.id)}
                      className={`rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
                        selected
                          ? "border-forest bg-forest text-cream"
                          : "border-sand bg-ivory text-forest hover:border-forest"
                      }`}
                    >
                      <span>{variant.label}</span>
                      <span
                        className={`ml-2 text-xs tabular-nums ${
                          selected ? "text-honey" : "text-espresso-muted"
                        }`}
                      >
                        ৳{toBn(variant.price)}
                      </span>
                      {variant.bulkDiscountPercent ? (
                        <span
                          className={`ml-1.5 rounded px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                            selected
                              ? "bg-terracotta text-[#FFFDF8]"
                              : "bg-terracotta/15 text-terracotta"
                          }`}
                        >
                          -{toBn(variant.bulkDiscountPercent)}%
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Stepper + Live Total Weight/Volume */}
            <div className="mt-6 space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <span className="text-sm font-medium text-forest">সংখ্যা</span>
                <div className="inline-flex items-center rounded-lg border border-sand bg-ivory">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="কমান"
                    className="inline-flex h-10 w-10 items-center justify-center text-forest transition-colors hover:bg-photo-tile"
                  >
                    <Minus className="h-4 w-4" strokeWidth={1.6} />
                  </button>
                  <span className="min-w-[2.5rem] text-center text-sm font-medium tabular-nums">
                    {toBn(quantity)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    aria-label="বাড়ান"
                    className="inline-flex h-10 w-10 items-center justify-center text-forest transition-colors hover:bg-photo-tile"
                  >
                    <Plus className="h-4 w-4" strokeWidth={1.6} />
                  </button>
                </div>

                <div className="text-sm text-espresso-muted tabular-nums">
                  মোট:{" "}
                  <strong className="font-semibold text-forest">
                    {totalAmountLabel}
                  </strong>{" "}
                  · ৳{toBn(subtotal)}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  disabled={!product.in_stock}
                  onClick={handleAddToBag}
                  className={`inline-flex h-12 items-center justify-center rounded-lg border px-6 text-sm font-medium transition-colors duration-200 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50 ${
                    justAdded
                      ? "border-forest bg-forest text-cream"
                      : "border-forest bg-transparent text-forest hover:bg-forest hover:text-cream"
                  }`}
                >
                  {!product.in_stock
                    ? "স্টক শেষ"
                    : justAdded
                    ? "যোগ হয়েছে"
                    : "ব্যাগে রাখুন"}
                </button>

                <button
                  type="button"
                  disabled={!product.in_stock}
                  onClick={handleBuyNow}
                  className="inline-flex h-12 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-[#FFFDF8] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-forest hover:text-cream hover:shadow-md active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {!product.in_stock ? "স্টক শেষ" : "এখনই কিনুন"}
                </button>
              </div>

              <a
                href={whatsappOrderUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#1F6E4A] px-6 text-sm font-medium text-[#FFFDF8] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:bg-[#175538] hover:shadow-md active:scale-[0.98]"
              >
                <MessageCircle className="h-4 w-4" strokeWidth={1.8} />
                <span>WhatsApp-এ সরাসরি অর্ডার করুন</span>
              </a>
            </div>
          </div>
        </div>

        {/* Trust Specifications & Matched-Height Concise Description */}
        <section className="mt-12 grid grid-cols-1 gap-8 border-t border-sand pt-8 lg:grid-cols-12 lg:items-stretch">
          <div className="flex flex-col lg:col-span-5">
            <h2 className="font-display text-xl font-semibold text-forest">
              সংগ্রহ ও বিশুদ্ধতা তথ্য
            </h2>
            <dl className="mt-4 flex-1 divide-y divide-sand rounded-xl border border-sand bg-ivory text-sm">
              <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between">
                <dt className="text-espresso-muted">উৎস</dt>
                <dd className="font-medium text-forest sm:text-right">
                  {trustMeta.origin}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between">
                <dt className="text-espresso-muted">প্রক্রিয়াকরণ</dt>
                <dd className="font-medium text-forest sm:text-right">
                  {trustMeta.process}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between">
                <dt className="text-espresso-muted">মান নিশ্চয়তা</dt>
                <dd className="font-medium text-forest sm:text-right">
                  {trustMeta.quality}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between">
                <dt className="text-espresso-muted">সংরক্ষণ নিয়ম</dt>
                <dd className="font-medium text-forest sm:text-right">
                  {trustMeta.storage}
                </dd>
              </div>
              <div className="flex flex-col gap-0.5 px-4 py-3 sm:flex-row sm:justify-between">
                <dt className="text-espresso-muted">মেয়াদ</dt>
                <dd className="font-medium text-forest sm:text-right">
                  {trustMeta.shelfLife}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col lg:col-span-7">
            <h2 className="font-display text-xl font-semibold text-forest">
              আমাদের বিশুদ্ধতার প্রতিশ্রুতি
            </h2>
            <div className="mt-4 flex flex-1 flex-col justify-center rounded-xl border border-sand bg-ivory p-5 text-sm leading-relaxed text-espresso-muted">
              <p className="text-forest">{trustMeta.promiseIntro}</p>
              <ul className="mt-3 list-disc space-y-1.5 pl-5">
                {trustMeta.promisePoints.map((pt, i) => (
                  <li key={i}>{pt}</li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        {/* Product Reviews & 5-Star Rating Section */}
        <section className="mt-12 border-t border-sand pt-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="font-display text-xl font-semibold text-forest">
                গ্রাহক রিভিউ ও রেটিং
              </h2>
              <div className="mt-1.5 flex items-center gap-2">
                <StarRatingDisplay rating={avgRating} size="sm" showValue />
                <span className="text-xs text-espresso-muted">
                  ({toBn(productReviews.length)}টি রিভিউ)
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowReviewForm(true)}
              className="inline-flex h-10 items-center justify-center rounded-lg border border-forest bg-ivory px-5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:text-sm"
            >
              আপনার রিভিউ লিখুন
            </button>
          </div>

          {/* Product Review Popup Modal */}
          {showReviewForm && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs">
              <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-sand bg-ivory p-6 shadow-xl sm:p-7">
                <div className="mb-4 flex items-center justify-between border-b border-sand pb-3">
                  <div>
                    <h3 className="font-display text-xl font-semibold text-forest">
                      আপনার রিভিউ লিখুন
                    </h3>
                    <p className="text-xs text-espresso-muted">
                      {product.name} নিয়ে আপনার অভিজ্ঞতা শেয়ার করুন
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReviewForm(false)}
                    className="rounded-lg p-1.5 text-espresso-muted hover:bg-photo-tile hover:text-forest"
                    aria-label="বন্ধ করুন"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
                <ReviewForm
                  productId={product.id}
                  productName={product.name}
                  onSuccess={(newReview) => {
                    setProductReviews((prev) => [newReview, ...prev]);
                    setShowReviewForm(false);
                  }}
                  onCancel={() => setShowReviewForm(false)}
                />
              </div>
            </div>
          )}

          <div className="mt-5 grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3">
            {productReviews.map((rev) => {
              const avatarMap: Record<string, string | null> = {
                "তানভীর আহমেদ": "/images/reviews/avatar-male-1.jpg",
                "ফারজানা রহমান": "/images/reviews/avatar-female-1.jpg",
                "কামরুল হাসান": "/images/reviews/avatar-male-2.jpg",
                "নুসরাত জাহান": "/images/reviews/avatar-senior-female.jpg",
                "সাইফুল ইসলাম": "/images/reviews/avatar-senior-male.jpg",
                "মেহজাবীন আক্তার": "/images/reviews/avatar-female-1.jpg",
              };
              const avatar = avatarMap[rev.customer_name] ?? null;
              return (
                <div
                  key={rev.id}
                  className="grid grid-cols-[100px_1fr] items-start gap-3.5 rounded-xl border border-sand bg-ivory p-4 sm:p-5"
                >
                  {/* Left Column: Centered Avatar + Name + Location */}
                  <div className="flex flex-col items-center border-r border-sand/70 pr-3 text-center">
                    {avatar ? (
                      <img
                        src={avatar}
                        alt={rev.customer_name}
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
                      {rev.customer_name}
                    </p>
                    <p className="mt-0.5 w-full truncate text-[10px] leading-tight text-espresso-muted">
                      {rev.location}
                    </p>
                  </div>

                  {/* Right Column: Rating + Comment + Compact Photo */}
                  <div className="min-w-0 text-left">
                    <StarRatingDisplay rating={rev.rating} size="sm" showValue />
                    <p className="mt-2 text-xs leading-relaxed text-espresso sm:text-sm">
                      {rev.comment}
                    </p>
                    {rev.image_path && (
                      <a
                        href={rev.image_path}
                        target="_blank"
                        rel="noreferrer"
                        className="mt-2.5 inline-block overflow-hidden rounded-lg border border-sand bg-photo-tile"
                      >
                        <img
                          src={rev.image_path}
                          alt={`${rev.customer_name} রিভিউ ছবি`}
                          loading="lazy"
                          decoding="async"
                          className="h-16 w-16 object-cover transition-transform hover:scale-105"
                        />
                      </a>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section className="mt-12 border-t border-sand pt-8">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-display text-xl font-semibold text-forest">
                অনুরূপ পণ্য
              </h2>
              <Link
                href={primarySlug ? `/shop?category=${primarySlug}` : "/shop"}
                className="text-sm font-medium text-terracotta hover:text-terracotta-dark"
              >
                আরও দেখুন
              </Link>
            </div>
            <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
              {relatedProducts.map((item, idx) => (
                <ProductCard key={item.id} product={item} index={idx} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
