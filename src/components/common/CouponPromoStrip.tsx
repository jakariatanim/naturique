"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, Copy, Truck } from "lucide-react";
import {
  MotionReveal,
  StaggerGroup,
  StaggerItem,
} from "@/components/common/MotionPrimitives";
import {
  ALL_COUPONS,
  type CouponDefinition,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/coupons";
import { toBn } from "@/lib/format";

interface CouponPromoStripProps {
  coupons?: CouponDefinition[];
  freeDeliveryThreshold?: number;
}

export function CouponPromoStrip({
  coupons,
  freeDeliveryThreshold,
}: CouponPromoStripProps = {}) {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const featuredCoupons = (coupons ?? ALL_COUPONS).slice(0, 2);
  const threshold =
    Number(freeDeliveryThreshold) > 0
      ? Number(freeDeliveryThreshold)
      : FREE_DELIVERY_THRESHOLD;

  const handleCopy = (code: string) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 2000);
  };

  return (
    <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header Row */}
      <MotionReveal>
        <div className="mb-5 flex flex-col items-center justify-between gap-3 text-center sm:flex-row sm:items-end sm:text-left">
          <div>
            <h2 className="font-display text-2xl font-semibold text-forest sm:text-3xl">
              বিশেষ কুপন ও ছাড়
            </h2>
            <p className="mt-1 text-sm text-espresso-muted">
              চেকআউটে কোডটি ব্যবহার করে তাৎক্ষণিক অতিরিক্ত ছাড় উপভোগ করুন
            </p>
          </div>

          <span className="inline-flex items-center justify-center gap-2 rounded-full border border-forest/20 bg-ivory px-4 py-1.5 text-xs font-medium text-forest">
            <Truck className="h-3.5 w-3.5 shrink-0 text-terracotta" />
            <span className="tabular-nums">
              ৳{toBn(threshold.toLocaleString("en-US"))}+ অর্ডারে সারাদেশে ফ্রি ডেলিভারি
            </span>
          </span>
        </div>
      </MotionReveal>

      {/* Boutique Ticket-Style Voucher Cards */}
      <StaggerGroup className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {featuredCoupons.map((c) => {
          const isCopied = copiedCode === c.code;
          const badgeLabel =
            c.type === "percent"
              ? `${toBn(c.value)}%`
              : `৳${toBn(c.value)}`;
          const badgeSub = c.type === "percent" ? "ছাড়" : "অফ";

          return (
            <StaggerItem key={c.code}>
              <div className="group flex overflow-hidden rounded-2xl border border-sand bg-ivory transition-colors hover:border-forest">
              {/* Left Deep Forest Ticket Stub */}
              <div className="flex w-24 shrink-0 flex-col items-center justify-center border-r border-dashed border-sand/60 bg-forest px-2 py-5 text-center text-cream sm:w-28">
                <span className="font-display text-2xl font-bold leading-none text-honey tabular-nums sm:text-3xl">
                  {badgeLabel}
                </span>
                <span className="mt-1 text-xs font-medium tracking-wide text-cream/85">
                  {badgeSub}
                </span>
              </div>

              {/* Right Details & Copy Action */}
              <div className="flex flex-1 flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="min-w-0">
                  <p className="font-display text-base font-semibold text-forest sm:text-lg">
                    {c.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-espresso-muted">
                    {c.condition}
                  </p>
                  <span className="mt-2 inline-block rounded-md border border-sand bg-photo-tile/80 px-2.5 py-0.5 font-mono text-xs font-bold tracking-wider text-forest">
                    {c.code}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => handleCopy(c.code)}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                >
                  {isCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      <span>কপি হয়েছে</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>কোড কপি</span>
                    </>
                  )}
                </button>
              </div>
              </div>
            </StaggerItem>
          );
        })}
      </StaggerGroup>

      {/* Centered Link to All Coupons */}
      <div className="mt-6 flex justify-center">
        <Link
          href="/coupons"
          className="inline-flex h-10 items-center justify-center rounded-lg border border-forest bg-ivory px-6 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:text-sm"
        >
          সব কুপন দেখুন
        </Link>
      </div>
    </section>
  );
}
