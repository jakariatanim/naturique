"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, PackageCheck, Search, Truck, XCircle } from "lucide-react";
import {
  trackOrderAction,
  type TrackedOrder,
} from "@/app/actions/track-order";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { HoneypotField } from "@/components/security/HoneypotField";
import { toBn } from "@/lib/format";
import type { Category, Product, SiteConfig } from "@/types";

interface TrackOrderClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
}

const STEPS = [
  { key: "pending", label: "অর্ডার গৃহীত" },
  { key: "confirmed", label: "কনফার্ম হয়েছে" },
  { key: "shipped", label: "ডেলিভারিতে আছে" },
  { key: "delivered", label: "সম্পন্ন হয়েছে" },
] as const;

const STATUS_INDEX: Record<string, number> = {
  pending: 0,
  confirmed: 1,
  shipped: 2,
  delivered: 3,
};

export function TrackOrderClient({
  config,
  categories,
  products,
}: TrackOrderClientProps) {
  const [orderCode, setOrderCode] = useState("");
  const [phone, setPhone] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [error, setError] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    startTransition(async () => {
      const res = await trackOrderAction(orderCode, phone, honeypot);
      if (!res.ok || !res.order) {
        setError(res.error || "অর্ডার খুঁজে পাওয়া যায়নি");
        return;
      }
      setOrder(res.order);
    });
  };

  const currentIdx = order ? (STATUS_INDEX[order.status] ?? 0) : 0;

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            অর্ডার ট্র্যাক করুন
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-cream/85 sm:text-base">
            আপনার অর্ডার কোড এবং মোবাইল নম্বর দিয়ে বর্তমান ডেলিভারি অবস্থা জানুন
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-sand bg-ivory p-5 sm:p-7"
        >
          <HoneypotField value={honeypot} onChange={setHoneypot} />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="track-code"
                className="block text-sm font-medium text-forest"
              >
                অর্ডার কোড *
              </label>
              <input
                id="track-code"
                type="text"
                required
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="যেমন: NTQ-123456"
                className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm uppercase text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="track-phone"
                className="block text-sm font-medium text-forest"
              >
                মোবাইল নম্বর *
              </label>
              <input
                id="track-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="017XXXXXXXX"
                className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted tabular-nums focus:border-forest focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <div className="mt-4 rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
              {error}
            </div>
          )}

          <div className="mt-5 flex justify-end">
            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-terracotta px-7 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60 sm:w-auto"
            >
              <Search className="h-4 w-4" />
              <span>{isPending ? "খোঁজা হচ্ছে..." : "স্ট্যাটাস দেখুন"}</span>
            </button>
          </div>
        </form>

        {order && (
          <div className="mt-6 space-y-6 rounded-2xl border border-sand bg-ivory p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-sand pb-4">
              <div>
                <p className="text-xs text-espresso-muted">অর্ডার কোড</p>
                <p className="font-mono text-xl font-bold text-forest">
                  {order.order_code}
                </p>
                <p className="mt-0.5 text-xs text-espresso-muted">
                  {order.customer_name} · {order.phone}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                  order.status === "cancelled"
                    ? "bg-terracotta/15 text-terracotta-dark"
                    : "bg-forest/10 text-forest"
                }`}
              >
                {order.status === "cancelled" ? (
                  <>
                    <XCircle className="h-3.5 w-3.5" />
                    <span>বাতিল হয়েছে</span>
                  </>
                ) : (
                  <>
                    <PackageCheck className="h-3.5 w-3.5" />
                    <span>{STEPS[currentIdx]?.label}</span>
                  </>
                )}
              </span>
            </div>

            {order.status !== "cancelled" && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {STEPS.map((step, idx) => {
                  const done = idx <= currentIdx;
                  return (
                    <div
                      key={step.key}
                      className={`rounded-xl border p-3 text-center ${
                        done
                          ? "border-forest bg-forest text-cream"
                          : "border-sand bg-linen/60 text-espresso-muted"
                      }`}
                    >
                      <div className="flex justify-center">
                        {idx === 2 ? (
                          <Truck className="h-4 w-4" />
                        ) : (
                          <CheckCircle2 className="h-4 w-4" />
                        )}
                      </div>
                      <p className="mt-1.5 text-xs font-medium">{step.label}</p>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="border-t border-sand pt-4">
              <p className="text-xs font-semibold text-forest">
                ডেলিভারি ঠিকানা
              </p>
              <p className="mt-1 text-sm text-espresso-muted">
                {order.address}
              </p>
            </div>

            <div className="divide-y divide-sand border-t border-sand">
              {order.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-3 text-sm"
                >
                  <div>
                    <p className="font-medium text-forest">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-espresso-muted tabular-nums">
                      ৳{toBn(item.unit_price)} × {toBn(item.quantity)}
                    </p>
                  </div>
                  <span className="font-semibold text-forest tabular-nums">
                    ৳{toBn(item.line_total)}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-1.5 border-t border-sand pt-4 text-sm">
              <div className="flex justify-between text-espresso-muted">
                <span>সাবটোটাল</span>
                <span className="tabular-nums">৳{toBn(order.subtotal)}</span>
              </div>
              {order.discount_amount > 0 && (
                <div className="flex justify-between text-terracotta">
                  <span>কুপন ছাড় ({order.coupon_code})</span>
                  <span className="tabular-nums">
                    -৳{toBn(order.discount_amount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between text-espresso-muted">
                <span>ডেলিভারি চার্জ</span>
                <span className="tabular-nums">
                  {order.delivery_charge === 0
                    ? "ফ্রি"
                    : `৳${toBn(order.delivery_charge)}`}
                </span>
              </div>
              <div className="flex justify-between border-t border-sand pt-2 text-base font-bold text-forest">
                <span>সর্বমোট (COD)</span>
                <span className="tabular-nums">৳{toBn(order.total)}</span>
              </div>
            </div>
          </div>
        )}
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
