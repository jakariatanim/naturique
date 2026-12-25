"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { useLanguage } from "@/lib/i18n";

interface ShowcaseColumn {
  id: string;
  image: string;
  labelBn: string;
  labelEn: string;
  titleBn: string;
  titleEn: string;
  taglineBn: string;
  taglineEn: string;
  href: string;
}

const COLUMNS: ShowcaseColumn[] = [
  {
    id: "dates",
    image: "/images/hero-card-dates.jpg",
    labelBn: "খেজুর",
    labelEn: "Dates",
    titleBn: "অর্গানিক ফ্রেশ কালমি খেজুর",
    titleEn: "Organic Fresh Kalmi Dates",
    taglineBn: "বাছাইকৃত তাজা সংগ্রহ",
    taglineEn: "Handpicked fresh harvest",
    href: "/product/62",
  },
  {
    id: "honey",
    image: "/images/hero-card-honey.jpg",
    labelBn: "মধু",
    labelEn: "Honey",
    titleBn: "খাঁটি কাঁচা মধু",
    titleEn: "Pure Raw Forest Honey",
    taglineBn: "প্রকৃতির গভীর প্রান্ত থেকে সংগৃহীত খাঁটি মধু",
    taglineEn: "Pure honey gathered from untouched nature",
    href: "/product/38",
  },
  {
    id: "spices",
    image: "/images/hero-card-spices.jpg",
    labelBn: "মসলা",
    labelEn: "Spices",
    titleBn: "খাঁটি আস্ত মসলা",
    titleEn: "Pure Whole Spices",
    taglineBn: "আসল ঘ্রাণ ও বিশুদ্ধ স্বাদ",
    taglineEn: "Authentic aroma and purity",
    href: "/shop?category=spices",
  },
  {
    id: "ghee",
    image: "/images/hero-card-ghee.jpg",
    labelBn: "ঘি",
    labelEn: "Ghee",
    titleBn: "পাবনা ডেইরি বিশুদ্ধ ঘি",
    titleEn: "Pabna Dairy Pure Ghee",
    taglineBn: "ঐতিহ্যবাহী পদ্ধতিতে তৈরি খাঁটি গাওয়া ঘি",
    taglineEn: "Traditional pure cultured ghee",
    href: "/product/1058",
  },
];

interface HeroSectionProps {
  settings?: Record<string, string>;
}

export function HeroSection({ settings = {} }: HeroSectionProps) {
  const { t } = useLanguage();
  const [activeIndex, setActiveIndex] = useState(0);
  const [mobileSlide, setMobileSlide] = useState(0);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragStateRef = useRef({ isDown: false, startX: 0, moved: false });
  const touchStartXRef = useRef<number | null>(null);
  const touchMovedRef = useRef(false);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMobileSlide((prev) => (prev + 1) % COLUMNS.length);
    }, 2000);
    return () => window.clearInterval(timer);
  }, [mobileSlide]);

  const resolvedColumns: ShowcaseColumn[] = COLUMNS.map((col, idx) => {
    const slot = idx + 1;
    return {
      ...col,
      image: settings[`hero_card_${slot}_image`] || col.image,
      titleBn: settings[`hero_card_${slot}_title`] || col.titleBn,
      href: settings[`hero_card_${slot}_href`] || col.href,
    };
  });

  const eyebrowBn =
    settings.hero_eyebrow || "প্রকৃতি থেকে সরাসরি আপনার ঘরে";
  const headlinePart1Bn =
    settings.hero_title_line1 || "ঘরের খাবারে ভেজাল নয়, ";
  const headlinePart2Bn =
    settings.hero_title_line2 || "ফিরুক আসল স্বাদ";

  const selectIndexByClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const ratio = Math.min(0.999, Math.max(0, (clientX - rect.left) / rect.width));
    const idx = Math.floor(ratio * resolvedColumns.length);
    setActiveIndex(idx);
  };

  return (
    <section
      aria-label={t("ফিচার্ড প্রোডাক্ট শোকেস", "Featured product showcase")}
      className="w-full overflow-hidden bg-forest pb-8 text-cream lg:pb-12"
    >
      {/* Editorial Single-Line Two-Tone Headline */}
      <div className="mx-auto max-w-7xl px-4 pb-5 pt-6 text-center sm:px-6 lg:px-8 lg:pb-7 lg:pt-10 lg:text-left">
        <motion.p
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EDITORIAL_EASE }}
          className="text-sm font-medium tracking-wide text-cream/85 sm:text-base"
        >
          {t(eyebrowBn, "Straight from nature to your home")}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.08, ease: EDITORIAL_EASE }}
          className="mt-1.5 font-display text-[26px] font-semibold leading-snug sm:text-3xl lg:whitespace-nowrap lg:text-[40px] xl:text-[44px]"
        >
          <span className="text-cream">
            {t(headlinePart1Bn, "No compromise on purity, ")}
          </span>
          <span className="text-honey">
            {t(headlinePart2Bn, "bring back the real taste")}
          </span>
        </motion.h1>
      </div>

      {/* Desktop: Clean Hover & Drag-Scrub 4-Column Showcase (no corner arrows) */}
      <div
        ref={trackRef}
        onPointerDown={(e) => {
          dragStateRef.current = { isDown: true, startX: e.clientX, moved: false };
        }}
        onPointerMove={(e) => {
          if (dragStateRef.current.isDown) {
            if (Math.abs(e.clientX - dragStateRef.current.startX) > 6) {
              dragStateRef.current.moved = true;
            }
            selectIndexByClientX(e.clientX);
          }
        }}
        onPointerUp={() => {
          dragStateRef.current.isDown = false;
        }}
        onPointerLeave={() => {
          dragStateRef.current.isDown = false;
        }}
        className="mx-auto hidden max-w-7xl select-none gap-3 px-4 sm:px-6 lg:flex lg:h-[432px] lg:px-8"
      >
        {resolvedColumns.map((col, idx) => {
          const isActive = idx === activeIndex;
          return (
            <Link
              key={col.id}
              href={col.href}
              draggable={false}
              onClick={(e) => {
                if (dragStateRef.current.moved) {
                  e.preventDefault();
                  dragStateRef.current.moved = false;
                }
              }}
              onMouseEnter={() => setActiveIndex(idx)}
              onFocus={() => setActiveIndex(idx)}
              style={{ flex: isActive ? 1.85 : 1 }}
              className="group relative flex h-full min-w-[170px] overflow-hidden rounded-xl border border-forest-soft bg-forest-dark transition-[flex] duration-500 ease-out"
            >
              <Image
                src={col.image}
                alt={t(col.titleBn, col.titleEn)}
                fill
                draggable={false}
                loading="eager"
                fetchPriority={idx === 0 ? "high" : "auto"}
                sizes="(max-width: 1280px) 36vw, 480px"
                className={`object-cover object-center transition-transform duration-300 ease-out ${
                  isActive ? "scale-100" : "scale-[1.04]"
                }`}
              />

              {/* Soft bottom scrim — visible only on hover/focus */}
              <div
                className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100"
                style={{
                  background:
                    "linear-gradient(180deg, rgba(16,38,28,0) 48%, rgba(16,38,28,0.28) 72%, rgba(16,38,28,0.85) 100%)",
                }}
              />

              <div className="relative z-10 flex w-full flex-col justify-end p-5 opacity-0 transition-opacity duration-300 ease-out group-hover:opacity-100 group-focus-visible:opacity-100">
                <h2 className="font-display text-xl font-semibold leading-snug text-cream sm:text-2xl">
                  {t(col.titleBn, col.titleEn)}
                </h2>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Mobile (< 640px): Auto-sliding every 2s + finger touch swipe (no arrow buttons) */}
      <div className="px-4 sm:hidden">
        <div
          onTouchStart={(e) => {
            touchStartXRef.current = e.touches[0]?.clientX ?? null;
            touchMovedRef.current = false;
          }}
          onTouchMove={(e) => {
            if (touchStartXRef.current === null) return;
            if (Math.abs((e.touches[0]?.clientX ?? 0) - touchStartXRef.current) > 10) {
              touchMovedRef.current = true;
            }
          }}
          onTouchEnd={(e) => {
            if (touchStartXRef.current === null) return;
            const endX = e.changedTouches[0]?.clientX ?? touchStartXRef.current;
            const delta = endX - touchStartXRef.current;
            touchStartXRef.current = null;
            if (delta < -35) {
              setMobileSlide((prev) => (prev + 1) % COLUMNS.length);
            } else if (delta > 35) {
              setMobileSlide((prev) => (prev - 1 + COLUMNS.length) % COLUMNS.length);
            }
          }}
          className="relative aspect-[4/3] w-full touch-pan-y overflow-hidden rounded-xl border border-forest-soft bg-forest-dark"
        >
          <AnimatePresence mode="wait" initial={false}>
            {(() => {
              const col = resolvedColumns[mobileSlide];
              return (
                <motion.div
                  key={col.id}
                  initial={{ opacity: 0.25, x: 18 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0.25, x: -18 }}
                  transition={{ duration: 0.35, ease: EDITORIAL_EASE }}
                  className="absolute inset-0"
                >
                  <Link
                    href={col.href}
                    onClick={(e) => {
                      if (touchMovedRef.current) {
                        e.preventDefault();
                        touchMovedRef.current = false;
                      }
                    }}
                    className="relative block h-full w-full"
                  >
                    <Image
                      src={col.image}
                      alt={t(col.titleBn, col.titleEn)}
                      fill
                      loading="eager"
                      sizes="100vw"
                      className="object-cover object-center"
                    />
                    <div
                      className="pointer-events-none absolute inset-0"
                      style={{
                        background:
                          "linear-gradient(180deg, rgba(16,38,28,0) 48%, rgba(16,38,28,0.84) 100%)",
                      }}
                    />
                    <div className="absolute inset-x-0 bottom-0 p-4">
                      <h2 className="font-display text-lg font-semibold leading-snug text-cream">
                        {t(col.titleBn, col.titleEn)}
                      </h2>
                    </div>
                  </Link>
                </motion.div>
              );
            })()}
          </AnimatePresence>
        </div>

        {/* Slide Indicator Dots */}
        <div className="mt-3 flex items-center justify-center gap-2">
          {resolvedColumns.map((col, idx) => (
            <button
              key={col.id}
              type="button"
              onClick={() => setMobileSlide(idx)}
              aria-label={t(col.titleBn, col.titleEn)}
              className={`h-2 rounded-full transition-all duration-300 ${
                idx === mobileSlide ? "w-6 bg-honey" : "w-2 bg-cream/35"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Tablet (640px – 1023px): Clean 2x2 grid */}
      <div className="hidden gap-4 px-6 sm:grid sm:grid-cols-2 lg:hidden">
        {resolvedColumns.map((col, idx) => (
          <Link
            key={col.id}
            href={col.href}
            className="relative flex aspect-[4/3] w-full overflow-hidden rounded-xl border border-forest-soft bg-forest-dark"
          >
            <Image
              src={col.image}
              alt={t(col.titleBn, col.titleEn)}
              fill
              loading={idx < 2 ? "eager" : "lazy"}
              sizes="50vw"
              className="object-cover object-center"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, rgba(16,38,28,0) 56%, rgba(16,38,28,0.82) 100%)",
              }}
            />
            <div className="relative z-10 flex w-full flex-col justify-end p-4">
              <h2 className="font-display text-lg font-semibold leading-snug text-cream">
                {t(col.titleBn, col.titleEn)}
              </h2>
            </div>
          </Link>
        ))}
      </div>

    </section>
  );
}
