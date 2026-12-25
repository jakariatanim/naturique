"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Home,
  LayoutGrid,
  ShoppingBag,
  Sparkles,
  Tag,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { toBn } from "@/lib/format";
import { useLanguage } from "@/lib/i18n";
import type { SiteConfig } from "@/types";

interface MobileBottomNavProps {
  config: SiteConfig;
}

export function MobileBottomNav(_props: MobileBottomNavProps) {
  const pathname = usePathname();
  const { t } = useLanguage();
  const { itemCount, openDrawer } = useCart();

  return (
    <nav
      aria-label={t("মোবাইল বটম মেনু", "Mobile bottom navigation")}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-sand bg-ivory/95 backdrop-blur-sm md:hidden"
    >
      <div className="grid h-16 grid-cols-5">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            pathname === "/"
              ? "text-forest"
              : "text-espresso-muted hover:text-forest"
          }`}
        >
          <Home className="h-5 w-5" strokeWidth={1.7} />
          <span>{t("হোম", "Home")}</span>
        </Link>

        <Link
          href="/shop"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            pathname === "/shop"
              ? "text-forest"
              : "text-espresso-muted hover:text-forest"
          }`}
        >
          <LayoutGrid className="h-5 w-5" strokeWidth={1.7} />
          <span>{t("শপ", "Shop")}</span>
        </Link>

        <Link
          href="/offers"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            pathname === "/offers"
              ? "text-terracotta"
              : "text-espresso-muted hover:text-terracotta"
          }`}
        >
          <Tag className="h-5 w-5" strokeWidth={1.7} />
          <span>{t("অফার", "Offers")}</span>
        </Link>

        <Link
          href="/pantry"
          className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            pathname === "/pantry"
              ? "text-forest"
              : "text-espresso-muted hover:text-forest"
          }`}
        >
          <Sparkles className="h-5 w-5" strokeWidth={1.7} />
          <span>{t("কম্বো", "Combo")}</span>
        </Link>

        <button
          type="button"
          onClick={openDrawer}
          className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-forest transition-colors hover:text-terracotta"
        >
          <span className="relative inline-flex">
            <ShoppingBag className="h-5 w-5" strokeWidth={1.7} />
            {itemCount > 0 && (
              <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-terracotta px-1 text-[9px] font-bold text-[#FFFDF8] tabular-nums">
                {toBn(itemCount)}
              </span>
            )}
          </span>
          <span>{t("কার্ট", "Cart")}</span>
        </button>
      </div>
    </nav>
  );
}
