"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import {
  CheckCircle2,
  ImagePlus,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldAlert,
  Truck,
  X,
} from "lucide-react";
import { toBn } from "@/lib/format";
import { submitContactMessageAction } from "@/app/actions/support";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { HoneypotField } from "@/components/security/HoneypotField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { CustomSelect } from "@/components/common/CustomSelect";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import type { Category, Product, SiteConfig } from "@/types";

interface ContactClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  settings?: Record<string, string>;
}

const SUBJECT_OPTIONS = [
  "পণ্য সম্পর্কে তথ্য",
  "বড় বা কর্পোরেট অর্ডার",
  "ডেলিভারি সহায়তা",
  "অন্যান্য",
];

export function ContactClient({
  config,
  categories,
  products,
  settings = {},
}: ContactClientProps) {
  const businessHours = settings.business_hours || "প্রতিদিন সকাল ৯টা – রাত ১০টা";
  const officeAddress =
    settings.address || config.address || "বাড়ি ১৪, রোড ৬, ব্লক বি, বনানী, ঢাকা-১২১৩";
  const deliveryInside = Number(
    settings.delivery_inside_dhaka || config.delivery_inside_dhaka || 80
  );
  const deliveryOutside = Number(
    settings.delivery_outside_dhaka || config.delivery_outside_dhaka || 150
  );
  const deliveryTimeInside = settings.delivery_time_inside || "২৪ ঘণ্টা";
  const deliveryTimeOutside = settings.delivery_time_outside || "৪৮–৭২ ঘণ্টা";
  const freeThreshold = Number(
    settings.free_delivery_threshold || config.free_delivery_threshold || 1500
  );
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [previewUrl, setPreviewUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const formData = new FormData(form);
    formData.set("cf-turnstile-response", turnstileToken);

    startTransition(async () => {
      const res = await submitContactMessageAction(formData);
      if (!res.ok) {
        setError(res.error || "বার্তা পাঠানো যায়নি");
        setTurnstileResetKey((k) => k + 1);
        return;
      }
      form.reset();
      setPreviewUrl("");
      setFileName("");
      setTurnstileResetKey((k) => k + 1);
      setSubmitted(true);
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-forest">
      <Header config={config} products={products} categories={categories} />

      {/* Clean Editorial Header */}
      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 lg:px-8 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            যোগাযোগ
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">
            অর্ডার সহায়তা, কর্পোরেট গিফট কিংবা পরামর্শের জন্য যেকোনো সময় পাশে আছি
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-stretch">
          {/* Left: 4 Separate Contact Cards */}
          <div className="space-y-4 lg:col-span-5">
            {/* Box 1: হটলাইন */}
            <div className="flex items-start gap-3.5 rounded-xl border border-sand bg-ivory p-5 transition-colors hover:border-forest">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-photo-tile">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="#1A73E8"
                  aria-hidden="true"
                >
                  <path d="M6.62 10.79a15.053 15.053 0 0 0 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2Z" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-forest">হটলাইন</h2>
                <a
                  href={`tel:${config.phone || "01738625136"}`}
                  className="mt-1 block text-base font-semibold text-terracotta tabular-nums hover:underline"
                >
                  {config.phone || "01738625136"}
                </a>
                <p className="mt-0.5 text-xs text-espresso-muted">
                  {businessHours}
                </p>
              </div>
            </div>

            {/* Box 2: WhatsApp চ্যাট */}
            <div className="flex items-start gap-3.5 rounded-xl border border-sand bg-ivory p-5 transition-colors hover:border-forest">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-photo-tile">
                <svg
                  viewBox="0 0 24 24"
                  className="h-5 w-5"
                  fill="#25D366"
                  aria-hidden="true"
                >
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2Zm5.78 14.01c-.24.68-1.41 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.91-1.26-4.81-4.2-4.96-4.4-.14-.2-1.18-1.57-1.18-3 0-1.43.75-2.13 1.02-2.42.27-.29.59-.36.79-.36.2 0 .4 0 .57.01.18.01.43-.07.67.51.24.59.82 2.02.89 2.17.07.15.12.33.02.53-.1.2-.15.33-.3.5-.15.17-.31.38-.44.51-.15.15-.3.31-.13.61.17.3.76 1.25 1.63 2.02 1.12 1 2.06 1.31 2.36 1.46.3.15.47.13.64-.08.17-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.72.81 2.02.96.3.15.5.22.57.34.07.12.07.7-.17 1.38Z" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-forest">
                  WhatsApp চ্যাট
                </h2>
                <p className="mt-0.5 text-xs text-espresso-muted">
                  সাধারণত ৫–১০ মিনিটে রিপ্লাই
                </p>
                <a
                  href={config.whatsapp_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-[#1EBE5D]"
                >
                  WhatsApp-এ চ্যাট করুন
                </a>
              </div>
            </div>

            {/* Box 3: ইমেইল */}
            <div className="flex items-start gap-3.5 rounded-xl border border-sand bg-ivory p-5 transition-colors hover:border-forest">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-photo-tile">
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22 6.25v11.5c0 .97-.78 1.75-1.75 1.75H17.5V10.6L22 7.25V6.25Z"
                  />
                  <path
                    fill="#34A853"
                    d="M6.5 19.5H3.75C2.78 19.5 2 18.72 2 17.75V7.25l4.5 3.35v8.9Z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M17.5 10.6V6.25c0-1.42 1.63-2.23 2.77-1.38L22 6.25v1l-4.5 3.35Z"
                  />
                  <path
                    fill="#EA4335"
                    d="M6.5 10.6V6.25l5.5 4.1 5.5-4.1v4.35l-5.5 4.1-5.5-4.1Z"
                  />
                  <path
                    fill="#C5221F"
                    d="M2 7.25v-1l1.73-1.38C4.87 4.02 6.5 4.83 6.5 6.25v4.35L2 7.25Z"
                  />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-forest">ইমেইল</h2>
                <a
                  href={`mailto:${config.email || "support@naturique.com.bd"}`}
                  className="mt-1 block text-sm font-medium text-forest hover:underline"
                >
                  {config.email || "support@naturique.com.bd"}
                </a>
                <p className="mt-0.5 text-xs text-espresso-muted">
                  কর্পোরেট ও পাইকারি অর্ডার
                </p>
              </div>
            </div>

            {/* Box 4: অফিসের ঠিকানা ও সময় */}
            <div className="flex items-start gap-3.5 rounded-xl border border-sand bg-ivory p-5 transition-colors hover:border-forest">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-photo-tile">
                <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
                  <defs>
                    <clipPath id="gmap-pin-clip">
                      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7Z" />
                    </clipPath>
                  </defs>
                  <g clipPath="url(#gmap-pin-clip)">
                    <rect x="4" y="1" width="8" height="8" fill="#EA4335" />
                    <rect x="12" y="1" width="8" height="8" fill="#4285F4" />
                    <rect x="4" y="9" width="8" height="14" fill="#FBBC04" />
                    <rect x="12" y="9" width="8" height="14" fill="#34A853" />
                  </g>
                  <circle cx="12" cy="9" r="2.7" fill="#FFFFFF" />
                </svg>
              </span>
              <div>
                <h2 className="text-sm font-semibold text-forest">
                  অফিসের ঠিকানা ও সময়
                </h2>
                <p className="mt-1 text-sm text-espresso-muted">
                  {officeAddress}
                </p>
                <p className="mt-0.5 text-xs text-espresso-muted">
                  খোলা থাকে: {businessHours}
                </p>
              </div>
            </div>

            {/* Box 5: ডেলিভারি তথ্য */}
            <div className="flex items-start gap-3.5 rounded-xl border border-sand bg-ivory p-5 transition-colors hover:border-forest">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-photo-tile text-terracotta">
                <Truck className="h-5 w-5" strokeWidth={1.9} />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-forest">
                  ডেলিভারি তথ্য
                </h2>
                <p className="mt-1 text-sm text-espresso-muted tabular-nums">
                  ঢাকায় ৳{toBn(deliveryInside)} ({deliveryTimeInside}) · বাইরে ৳{toBn(deliveryOutside)} ({deliveryTimeOutside})
                </p>
                <p className="mt-0.5 text-xs font-medium text-forest tabular-nums">
                  ৳{toBn(freeThreshold)} বা বেশি অর্ডারে সারা দেশে ফ্রি ডেলিভারি
                </p>
              </div>
            </div>
          </div>

          {/* Right: Database-Backed Message Form */}
          <div className="lg:col-span-7">
            <div className="h-full rounded-xl border border-sand bg-ivory p-5 sm:p-6">
              <h2 className="font-display text-xl font-semibold text-forest">
                বার্তা পাঠান
              </h2>
              <p className="mt-1 text-sm text-espresso-muted">
                আপনার প্রশ্ন বা মতামত লিখে পাঠালে আমাদের টিম দ্রুত আপনার সাথে যোগাযোগ করবে
              </p>

              {submitted ? (
                <div className="mt-6 rounded-xl border border-forest/25 bg-photo-tile/60 p-6">
                  <div className="flex items-center gap-2.5 text-forest">
                    <CheckCircle2 className="h-5 w-5 text-[#1F6E4A]" />
                    <h3 className="font-display text-lg font-semibold">
                      আপনার বার্তাটি সফলভাবে পৌঁছেছে
                    </h3>
                  </div>
                  <p className="mt-2 text-sm text-espresso-muted">
                    আমাদের টিম বার্তাটি পেয়েছে এবং খুব দ্রুত আপনার মোবাইল নম্বরে যোগাযোগ করবে
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmitted(false)}
                    className="mt-4 inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-xs font-medium text-cream hover:bg-terracotta hover:text-[#FFFDF8]"
                  >
                    আরেকটি বার্তা পাঠান
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
                  <HoneypotField />
                  {error && (
                    <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-4 py-2.5 text-sm text-terracotta-dark">
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="block text-sm font-medium text-forest"
                      >
                        আপনার নাম *
                      </label>
                      <input
                        id="contact-name"
                        name="name"
                        type="text"
                        required
                        placeholder="পূর্ণ নাম লিখুন"
                        className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="block text-sm font-medium text-forest"
                      >
                        মোবাইল নম্বর *
                      </label>
                      <input
                        id="contact-phone"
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
                        htmlFor="contact-email"
                        className="block text-sm font-medium text-forest"
                      >
                        ইমেইল (ঐচ্ছিক)
                      </label>
                      <input
                        id="contact-email"
                        name="email"
                        type="email"
                        placeholder="name@example.com"
                        className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-subject"
                        className="block text-sm font-medium text-forest"
                      >
                        বিষয় *
                      </label>
                      <CustomSelect
                        id="contact-subject"
                        name="subject"
                        options={SUBJECT_OPTIONS.map((opt) => ({
                          value: opt,
                          label: opt,
                        }))}
                        defaultValue={SUBJECT_OPTIONS[0]}
                        wrapperClassName="mt-1.5"
                        className="h-11 rounded-lg border border-sand bg-photo-tile/50 px-3 text-sm text-forest focus:border-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="block text-sm font-medium text-forest"
                    >
                      আপনার বার্তা *
                    </label>
                    <textarea
                      id="contact-message"
                      name="message"
                      rows={4}
                      required
                      placeholder="আপনার প্রশ্ন বা অর্ডারের বিস্তারিত লিখুন"
                      className="mt-1.5 w-full rounded-lg border border-sand bg-photo-tile/50 px-3.5 py-2.5 text-sm text-forest placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-forest">
                      ছবি / স্ক্রিনশট যুক্ত করুন (ঐচ্ছিক)
                    </label>
                    <div className="mt-1.5 flex flex-wrap items-center gap-3">
                      <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg border border-dashed border-forest/50 bg-photo-tile/40 px-4 py-2 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream">
                        <ImagePlus className="h-4 w-4" strokeWidth={1.7} />
                        <span>ছবি বেছে নিন</span>
                        <input
                          name="image"
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          className="sr-only"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) {
                              setPreviewUrl("");
                              setFileName("");
                              return;
                            }
                            if (f.size > 1024 * 1024) {
                              setError("ছবির সাইজ সর্বোচ্চ ১ মেগাবাইটের মধ্যে হতে হবে");
                              e.target.value = "";
                              setPreviewUrl("");
                              setFileName("");
                              return;
                            }
                            setError("");
                            setFileName(f.name);
                            setPreviewUrl(URL.createObjectURL(f));
                          }}
                        />
                      </label>
                      {fileName && (
                        <span className="max-w-[200px] truncate text-xs text-espresso-muted">
                          {fileName}
                        </span>
                      )}
                      {previewUrl && (
                        <div className="relative h-12 w-12 overflow-hidden rounded-lg border border-sand">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={previewUrl}
                            alt="প্রিভিউ"
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            aria-label="ছবি বাদ দিন"
                            onClick={() => {
                              setPreviewUrl("");
                              setFileName("");
                            }}
                            className="absolute right-0.5 top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full bg-espresso/80 text-white"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] text-espresso-muted">
                      JPG, PNG বা WebP (সর্বোচ্চ ১ MB)
                    </p>
                  </div>

                  <TurnstileWidget onToken={setTurnstileToken} resetKey={turnstileResetKey} />

                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-forest px-7 text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60 sm:w-auto"
                    >
                      {isPending ? "পাঠানো হচ্ছে..." : "বার্তা পাঠান"}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Centered Support & Complaint Center Link Below Both Columns */}
        <div className="mt-10 flex justify-center">
          <Link
            href="/complaint"
            className="inline-flex h-11 items-center gap-2 rounded-lg border border-terracotta bg-ivory px-6 text-sm font-medium text-terracotta transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
          >
            <ShieldAlert className="h-4 w-4" strokeWidth={1.7} />
            <span>সহায়তা ও অভিযোগ কেন্দ্র</span>
          </Link>
        </div>
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
