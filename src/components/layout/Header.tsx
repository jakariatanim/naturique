"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  ChevronDown,
  HelpCircle,
  Home,
  Menu,
  PackageCheck,
  PhoneCall,
  RotateCcw,
  ShieldAlert,
  ShoppingBag,
  Ticket,
  User,
  X,
} from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { LiveSearch } from "@/components/search/LiveSearch";
import {
  EDITORIAL_EASE,
  ScrollProgressBar,
} from "@/components/common/MotionPrimitives";
import { useCart } from "@/context/CartContext";
import { toBn } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { Category, Product, SiteConfig } from "@/types";

interface HeaderProps {
  config: SiteConfig;
  products?: Product[];
  categories?: Category[];
}

const NAV_ITEMS = [
  { href: "/shop", bn: "সকল পণ্য", en: "Shop" },
  { href: "/pantry", bn: "কম্বো অফার", en: "Combo" },
  { href: "/offers", bn: "বিশেষ ছাড়", en: "Offers" },
];

const SUPPORT_LINKS = [
  { href: "/track-order", bn: "অর্ডার ট্র্যাক করুন", en: "Track Order" },
  { href: "/faq", bn: "সাধারণ প্রশ্ন", en: "FAQ" },
  { href: "/contact", bn: "যোগাযোগ করুন", en: "Contact" },
  { href: "/complaint", bn: "অভিযোগ কেন্দ্র", en: "Complaints" },
];

const MOBILE_DRAWER_BOXES = [
  { href: "/coupons", bn: "কুপন", icon: Ticket },
  { href: "/track-order", bn: "অর্ডার ট্র্যাক", icon: PackageCheck },
  { href: "/faq", bn: "সাধারণ প্রশ্ন", icon: HelpCircle },
  { href: "/contact", bn: "যোগাযোগ", icon: PhoneCall },
  { href: "/complaint", bn: "অভিযোগ", icon: ShieldAlert },
  { href: "/return-policy", bn: "রিটার্ন নীতি", icon: RotateCcw },
];

export function Header({ config, products = [] }: HeaderProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { itemCount, openDrawer } = useCart();
  const [menuOpen, setMenuOpen] = useState(false);
  const [supportOpen, setSupportOpen] = useState(false);

  const handleNavLinkClick = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-forest-soft/80 bg-forest-dark/95 text-footer-text backdrop-blur-sm">
        {/* Row 1: Primary Dark Forest Navigation Bar */}
        <div className="relative mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-3.5 sm:px-6 md:h-16 lg:h-[72px] lg:px-8">
          {/* Left: Hamburger + Desktop Logo */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMenuOpen((prev) => !prev)}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-footer-text transition-colors hover:bg-forest lg:hidden"
              aria-label={t("মেনু খুলুন", "Toggle menu")}
              aria-expanded={menuOpen}
            >
              {menuOpen ? (
                <X className="h-5 w-5" strokeWidth={1.8} />
              ) : (
                <Menu className="h-5 w-5" strokeWidth={1.8} />
              )}
            </button>

            <Link
              href="/"
              onClick={handleNavLinkClick}
              className="absolute left-1/2 flex min-h-[40px] shrink-0 -translate-x-1/2 items-center lg:static lg:translate-x-0"
              aria-label="Naturique Home"
            >
              <Image
                src="/images/logo-naturique-white.png"
                alt={config.site_name || "Naturique"}
                width={156}
                height={52}
                loading="eager"
                className="h-8 w-auto object-contain sm:h-9 lg:h-10"
              />
            </Link>
          </div>

          {/* Center: Desktop Navigation Links */}
          <nav
            aria-label={t("প্রধান নেভিগেশন", "Main navigation")}
            className="hidden items-center gap-7 lg:flex xl:gap-9"
          >
            <Link
              href="/"
              onClick={handleNavLinkClick}
              aria-label={t("হোম", "Home")}
              title={t("হোম", "Home")}
              className={`inline-flex items-center py-1 transition-colors ${
                pathname === "/"
                  ? "text-honey"
                  : "text-footer-text/90 hover:text-honey"
              }`}
            >
              <Home className="h-5 w-5" strokeWidth={1.7} />
            </Link>

            <span className="h-4 w-px bg-cream/20" aria-hidden="true" />

            {NAV_ITEMS.map((item) => {
              const isActive =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={handleNavLinkClick}
                  className={`relative py-1 text-[17px] font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:origin-left after:bg-honey after:transition-transform after:duration-200 xl:text-lg ${
                    isActive
                      ? "text-honey after:scale-x-0"
                      : "text-footer-text/90 after:scale-x-0 hover:text-honey hover:after:scale-x-100"
                  }`}
                >
                  {t(item.bn, item.en)}
                </Link>
              );
            })}

            {/* Support Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setSupportOpen(true)}
              onMouseLeave={() => setSupportOpen(false)}
            >
              <Link
                href="/contact"
                onClick={handleNavLinkClick}
                className={`inline-flex items-center gap-1 py-1 text-[17px] font-medium transition-colors xl:text-lg ${
                  supportOpen ||
                  ["/contact", "/track-order", "/faq", "/complaint"].includes(
                    pathname
                  )
                    ? "text-honey"
                    : "text-footer-text/90 hover:text-honey"
                }`}
              >
                <span>{t("সহায়তা", "Support")}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 opacity-60 transition-transform duration-200 ${
                    supportOpen ? "rotate-180 opacity-100" : ""
                  }`}
                  strokeWidth={1.8}
                />
              </Link>

              <AnimatePresence>
                {supportOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.18, ease: EDITORIAL_EASE }}
                    className="absolute left-0 top-full w-52 pt-2.5"
                  >
                    <div className="overflow-hidden rounded-xl border border-sand bg-ivory py-1.5 text-forest shadow-md">
                      {SUPPORT_LINKS.map((sub) => (
                        <Link
                          key={sub.href}
                          href={sub.href}
                          onClick={() => {
                            setSupportOpen(false);
                            handleNavLinkClick();
                          }}
                          className="block px-4 py-2 text-sm font-medium transition-colors hover:bg-forest hover:text-cream"
                        >
                          {t(sub.bn, sub.en)}
                        </Link>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </nav>

          {/* Right: Desktop Search + Profile + Desktop Cart (no duplicate Cart on mobile) */}
          <div className="flex items-center gap-2 sm:gap-3.5">
            <LiveSearch
              products={products}
              dark
              className="hidden w-52 md:block lg:w-56 xl:w-64"
            />

            <Link
              href="/profile"
              onClick={handleNavLinkClick}
              className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors sm:h-11 sm:w-11 ${
                pathname === "/profile"
                  ? "bg-forest text-honey"
                  : "text-footer-text hover:bg-forest hover:text-honey"
              }`}
              aria-label={t("আমার প্রোফাইল", "My profile")}
              title={t("আমার প্রোফাইল", "My profile")}
            >
              <User className="h-5 w-5" strokeWidth={1.7} />
            </Link>

            {/* Cart button shown on md+ (mobile uses MobileBottomNav Cart) */}
            <button
              type="button"
              onClick={openDrawer}
              className="hidden h-11 items-center gap-2 rounded-lg bg-terracotta px-4 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-ivory hover:text-forest md:inline-flex lg:px-5 lg:text-base"
              aria-label={t("কার্ট খুলুন", "Open cart")}
            >
              <ShoppingBag className="h-4 w-4" strokeWidth={1.6} />
              <span>{t("কার্ট", "Cart")}</span>
              <span className="min-w-[1.25ch] text-center tabular-nums">
                {toBn(itemCount)}
              </span>
            </button>
          </div>
        </div>

        {/* Row 2 (Mobile Only): High-Contrast Ivory Search Bar */}
        <div className="border-t border-forest-soft/60 bg-forest-dark px-3.5 pb-2.5 pt-2 md:hidden">
          <LiveSearch products={products} />
        </div>

        {/* 2px Editorial Scroll Progress Bar */}
        <ScrollProgressBar />
      </header>

      {/* Mobile Half-Width Box-Grid Overlay Drawer (sits over Hero, right half transparent) */}
      <AnimatePresence>
        {menuOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label={t("মোবাইল নেভিগেশন", "Mobile navigation")}
          >
            {/* Left Half Compact Drawer Panel (fits content height, zero wasted empty bottom space) */}
            <motion.aside
              initial={{ x: "-100%" }}
              animate={{ x: 0 }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
              className="relative z-10 flex h-fit max-h-[85dvh] w-[62%] min-w-[224px] max-w-[280px] flex-col self-start overflow-y-auto rounded-br-2xl border-b border-r border-forest-soft bg-forest-dark text-footer-text shadow-2xl"
            >
              <div className="flex h-14 shrink-0 items-center justify-between border-b border-forest-soft/80 px-3.5">
                <Link
                  href="/"
                  onClick={() => {
                    setMenuOpen(false);
                    handleNavLinkClick();
                  }}
                  className="flex items-center"
                >
                  <Image
                    src="/images/logo-naturique-white.png"
                    alt={config.site_name || "Naturique"}
                    width={120}
                    height={36}
                    className="h-7 w-auto object-contain"
                  />
                </Link>
                <button
                  type="button"
                  onClick={() => setMenuOpen(false)}
                  aria-label={t("মেনু বন্ধ করুন", "Close menu")}
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-forest-soft/80 text-footer-text hover:bg-forest hover:text-honey"
                >
                  <X className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </div>

              <nav className="p-3">
                <Link
                  href="/profile"
                  onClick={() => {
                    setMenuOpen(false);
                    handleNavLinkClick();
                  }}
                  className="mb-2.5 flex h-10 w-full items-center justify-center gap-2 rounded-xl border border-honey/55 bg-forest text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
                >
                  <User className="h-4 w-4" strokeWidth={1.8} />
                  <span>আমার প্রোফাইল</span>
                </Link>

                <div className="grid grid-cols-2 gap-2.5">
                  {MOBILE_DRAWER_BOXES.map((box) => {
                    const Icon = box.icon;
                    const active = pathname === box.href;
                    return (
                      <Link
                        key={box.href}
                        href={box.href}
                        onClick={() => {
                          setMenuOpen(false);
                          handleNavLinkClick();
                        }}
                        className={`flex min-h-[72px] flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center transition-colors ${
                          active
                            ? "border-honey bg-forest text-honey"
                            : "border-forest-soft/80 bg-forest/55 text-footer-text hover:border-honey/70 hover:bg-forest hover:text-honey"
                        }`}
                      >
                        <Icon className="h-5 w-5" strokeWidth={1.7} />
                        <span className="text-[12px] font-medium leading-tight">
                          {box.bn}
                        </span>
                      </Link>
                    );
                  })}
                </div>
              </nav>
            </motion.aside>

            {/* Full-screen transparent backdrop (tap ANYWHERE outside — right or below — to close) */}
            <motion.button
              type="button"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setMenuOpen(false)}
              aria-label={t("মেনু বন্ধ করুন", "Close menu")}
              className="fixed inset-0 z-0 cursor-default bg-black/40 backdrop-blur-[1px]"
            />
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
