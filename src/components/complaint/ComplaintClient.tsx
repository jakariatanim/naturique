"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { CheckCircle2, ImagePlus } from "lucide-react";
import { submitComplaintAction } from "@/app/actions/support";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { HoneypotField } from "@/components/security/HoneypotField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { CustomSelect } from "@/components/common/CustomSelect";
import type { Category, Product, SiteConfig } from "@/types";

interface ComplaintClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
}

const COMPLAINT_CATEGORIES = [
  "পণ্যের মান সংক্রান্ত",
  "ভুল বা ক্ষতিগ্রস্ত পণ্য",
  "ডেলিভারি বিলম্ব",
  "ওয়েবসাইট বা অর্ডার সমস্যা",
  "অন্যান্য",
];

export function ComplaintClient({
  config,
  categories,
  products,
}: ComplaintClientProps) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [complaintCode, setComplaintCode] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setPreviewUrl(null);
      return;
    }
    if (file.size > 1024 * 1024) {
      setError("ছবির সাইজ সর্বোচ্চ ১ মেগাবাইটের মধ্যে হতে হবে");
      e.target.value = "";
      setPreviewUrl(null);
      return;
    }
    setError("");
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("cf-turnstile-response", turnstileToken);

    startTransition(async () => {
      const res = await submitComplaintAction(formData);
      if (!res.ok) {
        setError(res.error || "অভিযোগ জমা দেওয়া যায়নি");
        setTurnstileResetKey((k) => k + 1);
        return;
      }
      form.reset();
      setPreviewUrl(null);
      setTurnstileResetKey((k) => k + 1);
      setComplaintCode(res.code || "CMP-RECEIVED");
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-4xl px-4 py-10 text-center sm:px-6 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            সহায়তা ও অভিযোগ কেন্দ্র
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">
            আমাদের পণ্য, ডেলিভারি বা ওয়েবসাইট নিয়ে যেকোনো সমস্যা বা অসন্তুষ্টি ছবিসহ জানান — আমরা বিষয়টি গুরুত্বসহকারে সমাধান করবো
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 lg:py-12">
        <div className="rounded-xl border border-sand bg-ivory p-6 sm:p-8">
          {complaintCode ? (
            <div className="space-y-4 py-4">
              <div className="flex items-center gap-2.5 text-forest">
                <CheckCircle2 className="h-6 w-6 text-[#1F6E4A]" />
                <h2 className="font-display text-2xl font-semibold">
                  আপনার অভিযোগটি গৃহীত হয়েছে
                </h2>
              </div>

              <p className="text-sm leading-relaxed text-espresso-muted sm:text-base">
                আমরা আপনার অভিযোগটি গুরুত্বসহকারে পর্যালোচনা করছি। আমাদের সাপোর্ট টিম খুব দ্রুত আপনার দেওয়া মোবাইল নম্বরে যোগাযোগ করে সমাধানের ব্যবস্থা করবে।
              </p>

              <div className="inline-block rounded-lg border border-sand bg-photo-tile/70 px-4 py-2.5 text-sm">
                <span className="text-espresso-muted">রেফারেন্স নম্বর: </span>
                <strong className="font-mono text-forest">{complaintCode}</strong>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setComplaintCode(null)}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-forest px-5 text-sm font-medium text-forest hover:bg-forest hover:text-cream"
                >
                  আরেকটি অভিযোগ জানান
                </button>
                <Link
                  href="/shop"
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-cream hover:bg-terracotta hover:text-[#FFFDF8]"
                >
                  শপে ফিরে যান
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <HoneypotField />
              {error && (
                <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-3 text-sm text-terracotta-dark">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cmp-name"
                    className="block text-sm font-medium text-forest"
                  >
                    আপনার নাম *
                  </label>
                  <input
                    id="cmp-name"
                    name="name"
                    type="text"
                    required
                    placeholder="পূর্ণ নাম লিখুন"
                    className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cmp-phone"
                    className="block text-sm font-medium text-forest"
                  >
                    মোবাইল নম্বর *
                  </label>
                  <input
                    id="cmp-phone"
                    name="phone"
                    type="tel"
                    required
                    placeholder="017XXXXXXXX"
                    className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted tabular-nums focus:border-forest focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="cmp-order"
                    className="block text-sm font-medium text-forest"
                  >
                    অর্ডার আইডি (যদি থাকে)
                  </label>
                  <input
                    id="cmp-order"
                    name="order_code"
                    type="text"
                    placeholder="যেমন: NTQ-123456"
                    className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="cmp-category"
                    className="block text-sm font-medium text-forest"
                  >
                    সমস্যার ধরন *
                  </label>
                  <CustomSelect
                    id="cmp-category"
                    name="category"
                    defaultValue={COMPLAINT_CATEGORIES[0]}
                    options={COMPLAINT_CATEGORIES.map((c) => ({
                      value: c,
                      label: c,
                    }))}
                    wrapperClassName="mt-1.5"
                    className="h-11 rounded-lg border border-sand bg-photo-tile/50 px-3 text-sm text-forest focus:border-forest focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cmp-details"
                  className="block text-sm font-medium text-forest"
                >
                  বিস্তারিত বিবরণ *
                </label>
                <textarea
                  id="cmp-details"
                  name="details"
                  rows={5}
                  required
                  placeholder="কী সমস্যা হয়েছে বিস্তারিত লিখুন..."
                  className="mt-1.5 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 py-2.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="cmp-image"
                  className="block text-sm font-medium text-forest"
                >
                  ছবি বা স্ক্রিনশট আপলোড করুন (ঐচ্ছিক, সর্বোচ্চ ১ MB)
                </label>
                <label
                  htmlFor="cmp-image"
                  className="mt-1.5 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-sand bg-photo-tile/40 px-4 py-4 text-sm text-espresso-muted transition-colors hover:border-forest hover:text-forest"
                >
                  <ImagePlus className="h-5 w-5 shrink-0" strokeWidth={1.6} />
                  <span>JPG, PNG অথবা WEBP ছবি বাছাই করুন</span>
                </label>
                <input
                  id="cmp-image"
                  name="image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="sr-only"
                />

                {previewUrl && (
                  <div className="mt-3">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="আপলোড প্রিভিউ"
                      className="h-32 w-auto rounded-lg border border-sand object-contain"
                    />
                  </div>
                )}
              </div>

              <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileResetKey} />

              <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-12 cursor-pointer items-center justify-center rounded-lg bg-terracotta px-7 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest disabled:opacity-60"
                >
                  {isPending ? "জমা হচ্ছে..." : "অভিযোগ জমা দিন"}
                </button>
                <Link
                  href="/contact"
                  className="inline-flex h-12 items-center justify-center rounded-lg border border-sand px-5 text-sm font-medium text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream"
                >
                  ফিরে যান
                </Link>
              </div>
            </form>
          )}
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
