"use client";

import Image from "next/image";
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ImagePlus, Pin, Plus, Trash2 } from "lucide-react";
import {
  saveOffersBannerAction,
  setFeaturedOfferProductAction,
  updateOfferProductAction,
} from "@/app/actions/cms";
import { CustomSelect } from "@/components/common/CustomSelect";
import { toBn } from "@/lib/format";
import type { Product } from "@/types";

interface AdminOffersManagerProps {
  settings: Record<string, string>;
  products: Product[];
  onNotify: (msg: string) => void;
}

export function AdminOffersManager({
  settings,
  products,
  onNotify,
}: AdminOffersManagerProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [bannerPreview, setBannerPreview] = useState("");
  const [bannerFileName, setBannerFileName] = useState("");
  const [bannerActive, setBannerActive] = useState(
    settings.offers_banner_active || "1"
  );
  const [selectedAddId, setSelectedAddId] = useState<string>("");
  const [featuredId, setFeaturedId] = useState<string>(
    settings.featured_offer_product_id || ""
  );

  const saleProducts = [...products]
    .filter((p) => p.on_sale && p.discount_percent > 0)
    .sort((a, b) => {
      const f = Number(featuredId || 0);
      if (f > 0) {
        if (a.id === f) return -1;
        if (b.id === f) return 1;
      }
      return b.discount_percent - a.discount_percent;
    });

  const nonSaleProducts = products.filter(
    (p) => !p.on_sale || p.discount_percent <= 0
  );

  const currentBannerImg =
    bannerPreview ||
    settings.offers_banner_image ||
    "/images/naturique-collection.jpg";

  const handlePinProduct = (nextIdStr: string) => {
    setFeaturedId(nextIdStr);
    const nextId = Number(nextIdStr || 0);
    startTransition(async () => {
      const res = await setFeaturedOfferProductAction(nextId);
      if (!res.ok) {
        onNotify(res.error || "পিন করা যায়নি");
        return;
      }
      const found = saleProducts.find((p) => p.id === nextId);
      onNotify(
        found
          ? `"${found.name}" সবার উপরে (স্পটলাইট) পিন করা হয়েছে`
          : "অটোমেটিক সর্বোচ্চ ছাড়ের পণ্য সবার উপরে থাকবে"
      );
      router.refresh();
    });
  };

  return (
    <div className="mt-6 space-y-6">
      {/* 1. Top Big Banner Editor */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const formData = new FormData(e.currentTarget);
          formData.set("offers_banner_active", bannerActive);
          startTransition(async () => {
            const res = await saveOffersBannerAction(formData);
            if (!res.ok) {
              onNotify(res.error || "ব্যানার সেভ করা যায়নি");
              return;
            }
            setBannerPreview("");
            setBannerFileName("");
            onNotify("বিশেষ ছাড়ের বড় ব্যানার আপডেট হয়েছে");
            router.refresh();
          });
        }}
        className="space-y-4 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-base font-semibold text-forest">
              বিশেষ ছাড় পেজের বড় ব্যানার ও বাটন
            </h2>
            <p className="mt-0.5 text-xs text-espresso-muted">
              বিশেষ ছাড় পেজের উপরের বড় ছবি, শিরোনাম, বাটনের লেখা ও লিংক এখান থেকে পরিবর্তন করুন।
            </p>
          </div>
          <CustomSelect
            value={bannerActive}
            onChange={setBannerActive}
            options={[
              { value: "1", label: "ব্যানার দেখান" },
              { value: "0", label: "ব্যানার লুকান" },
            ]}
            wrapperClassName="w-40"
            className="h-9 rounded-lg border border-sand bg-linen/60 px-3 text-xs font-medium text-espresso focus:border-forest focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="space-y-2 lg:col-span-5">
            <div className="relative aspect-[16/9] overflow-hidden rounded-xl border border-sand bg-forest-dark">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={currentBannerImg}
                alt="বিশেষ ছাড় ব্যানার"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-forest/40 bg-linen/60 px-3 py-1.5 text-xs font-medium text-forest hover:bg-forest hover:text-cream">
                <ImagePlus className="h-3.5 w-3.5" />
                বড় ছবি পরিবর্তন করুন
                <input
                  type="file"
                  name="offers_banner_file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    setBannerFileName(f.name);
                    setBannerPreview(URL.createObjectURL(f));
                  }}
                />
              </label>
              <input
                type="hidden"
                name="offers_banner_image"
                value={
                  settings.offers_banner_image ||
                  "/images/naturique-collection.jpg"
                }
              />
              {bannerFileName && (
                <span className="truncate text-[11px] text-espresso-muted">
                  {bannerFileName}
                </span>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-espresso-muted">
                ব্যানার শিরোনাম
              </label>
              <input
                name="offers_banner_title"
                defaultValue={
                  settings.offers_banner_title ||
                  "পরিবারের প্রতিদিনের খাঁটি বাজারে বিশেষ ছাড়"
                }
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-espresso-muted">
                ব্যানার সাব-টাইটেল
              </label>
              <input
                name="offers_banner_subtitle"
                defaultValue={
                  settings.offers_banner_subtitle ||
                  "সীমিত সময়ের জন্য বাছাইকৃত খাঁটি পণ্যে সর্বোচ্চ ছাড় উপভোগ করুন"
                }
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-espresso-muted">
                বাটনের লেখা
              </label>
              <input
                name="offers_banner_cta"
                defaultValue={
                  settings.offers_banner_cta || "কম্বো অফারে আরও সাশ্রয় করুন"
                }
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-espresso-muted">
                বাটনের লিংক
              </label>
              <input
                name="offers_banner_href"
                defaultValue={settings.offers_banner_href || "/pantry"}
                placeholder="/pantry বা /shop"
                className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 font-mono text-xs focus:border-forest focus:outline-none"
              />
            </div>
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
              >
                ব্যানার সেভ করুন
              </button>
            </div>
          </div>
        </div>
      </form>

      {/* 2. Pin Spotlight Product + Add Product to Special Offers */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Pin Spotlight Dropdown */}
        <div className="space-y-2 rounded-xl border border-sand bg-ivory p-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-forest">
            <Pin className="h-3.5 w-3.5 text-terracotta" />
            <span>সবার উপরে (বড় স্পটলাইট কার্ডে) কোন পণ্যটি থাকবে?</span>
          </div>
          <CustomSelect
            value={featuredId}
            disabled={isPending}
            onChange={handlePinProduct}
            placeholder="অটোমেটিক (সর্বোচ্চ ছাড়ের পণ্য)"
            options={[
              { value: "", label: "অটোমেটিক (সর্বোচ্চ ছাড়ের পণ্য)" },
              ...saleProducts.map((p) => ({
                value: String(p.id),
                label: `${p.name} (-${toBn(p.discount_percent)}%)`,
              })),
            ]}
            className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
          />
        </div>

        {/* Add Product to Offers */}
        <div className="space-y-2 rounded-xl border border-sand bg-ivory p-4">
          <p className="text-xs font-semibold text-forest">
            নতুন পণ্য বিশেষ ছাড়ে যুক্ত করুন
          </p>
          <div className="flex gap-2">
            <CustomSelect
              value={selectedAddId}
              onChange={setSelectedAddId}
              placeholder="একটি পণ্য বেছে নিন..."
              options={nonSaleProducts.map((p) => ({
                value: String(p.id),
                label: `${p.name} (৳${toBn(p.price)})`,
              }))}
              wrapperClassName="flex-1 min-w-0"
              className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
            />
            <button
              type="button"
              disabled={!selectedAddId || isPending}
              onClick={() => {
                const p = nonSaleProducts.find(
                  (item) => String(item.id) === selectedAddId
                );
                if (!p) return;
                const discounted = Math.max(1, Math.round(p.price * 0.85));
                startTransition(async () => {
                  const res = await updateOfferProductAction(
                    p.id,
                    discounted,
                    p.price
                  );
                  if (res.ok) {
                    setSelectedAddId("");
                    onNotify(`"${p.name}" বিশেষ ছাড়ে যুক্ত হয়েছে (১৫% ছাড়)`);
                    router.refresh();
                  } else {
                    onNotify(res.error || "যুক্ত করা যায়নি");
                  }
                });
              }}
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-forest px-4 text-xs font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-50"
            >
              <Plus className="h-4 w-4" />
              যুক্ত করুন
            </button>
          </div>
        </div>
      </div>

      {/* 3. Current Sale Products Table (with % editor & Pin button) */}
      <section className="overflow-hidden rounded-xl border border-sand bg-ivory">
        <div className="border-b border-sand px-5 py-4">
          <h3 className="font-display text-base font-semibold text-forest">
            বর্তমানে বিশেষ ছাড়ে থাকা পণ্য ({toBn(saleProducts.length)}টি)
          </h3>
          <p className="mt-0.5 text-xs text-espresso-muted">
            আসল দাম, অফার দাম বা ছাড় (%) যেকোনোটি বদলালে অন্যটি স্বয়ংক্রিয়ভাবে হিসাব হয়ে সেভ হবে।
          </p>
        </div>
        {/* Mobile Offer Cards */}
        <div className="divide-y divide-sand lg:hidden">
          {saleProducts.map((p) => {
            const isPinned = Number(featuredId || 0) === p.id;
            return (
              <div
                key={`mob-${p.id}-${p.price}-${p.regular_price}`}
                className={`space-y-2.5 p-3.5 ${isPinned ? "bg-honey/10" : ""}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-sand bg-photo-tile">
                      <Image
                        src={p.thumbnail}
                        alt={p.name}
                        fill
                        sizes="40px"
                        className="object-contain p-0.5 mix-blend-multiply"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-espresso">{p.name}</p>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-terracotta/15 px-1.5 py-0.5 text-[10px] font-semibold text-terracotta-dark tabular-nums">
                          সাশ্রয় ৳{toBn(Math.max(0, p.regular_price - p.price))}
                        </span>
                        {isPinned && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-terracotta px-1.5 py-0.5 text-[10px] font-semibold text-[#FFFDF8]">
                            <Pin className="h-2.5 w-2.5" />
                            সবার উপরে
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="inline-flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={isPending}
                      title={isPinned ? "পিন সরান" : "সবার উপরে পিন করুন"}
                      onClick={() => handlePinProduct(isPinned ? "" : String(p.id))}
                      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                        isPinned
                          ? "border-terracotta bg-terracotta text-[#FFFDF8]"
                          : "border-sand text-espresso-muted hover:border-forest hover:text-forest"
                      }`}
                    >
                      <Pin className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      aria-label="ছাড় থেকে সরান"
                      onClick={() => {
                        startTransition(async () => {
                          await updateOfferProductAction(p.id, p.regular_price, p.regular_price);
                          onNotify(`"${p.name}" বিশেষ ছাড় থেকে সরানো হয়েছে`);
                          router.refresh();
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted hover:border-terracotta hover:text-terracotta"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <label className="space-y-0.5 text-[10px] text-espresso-muted">
                    <span>আসল দাম (৳)</span>
                    <input
                      type="number"
                      min={1}
                      defaultValue={p.regular_price}
                      onBlur={(e) => {
                        const nextReg = Number(e.target.value);
                        if (nextReg > 0 && nextReg !== p.regular_price) {
                          startTransition(async () => {
                            await updateOfferProductAction(p.id, Math.min(p.price, nextReg), nextReg);
                            onNotify("আসল দাম আপডেট হয়েছে");
                            router.refresh();
                          });
                        }
                      }}
                      className="h-8 w-full rounded border border-sand bg-linen/50 px-2 text-xs text-espresso tabular-nums focus:border-forest focus:outline-none"
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-espresso-muted">
                    <span>ছাড় (%)</span>
                    <input
                      type="number"
                      min={0}
                      max={90}
                      defaultValue={p.discount_percent}
                      onBlur={(e) => {
                        const pct = Math.min(90, Math.max(0, Number(e.target.value)));
                        if (Number.isFinite(pct) && pct !== p.discount_percent) {
                          const nextSale = Math.max(1, Math.round(p.regular_price * (1 - pct / 100)));
                          startTransition(async () => {
                            await updateOfferProductAction(p.id, nextSale, p.regular_price);
                            onNotify(`"${p.name}" — ছাড় ${toBn(pct)}% (অফার দাম ৳${toBn(nextSale)}) আপডেট হয়েছে`);
                            router.refresh();
                          });
                        }
                      }}
                      className="h-8 w-full rounded border border-sand bg-linen/50 px-2 text-xs font-semibold text-terracotta-dark tabular-nums focus:border-forest focus:outline-none"
                    />
                  </label>
                  <label className="space-y-0.5 text-[10px] text-espresso-muted">
                    <span>অফার দাম (৳)</span>
                    <input
                      type="number"
                      min={1}
                      defaultValue={p.price}
                      onBlur={(e) => {
                        const nextPrice = Number(e.target.value);
                        if (nextPrice > 0 && nextPrice !== p.price) {
                          startTransition(async () => {
                            await updateOfferProductAction(p.id, nextPrice, Math.max(p.regular_price, nextPrice));
                            onNotify("অফার দাম আপডেট হয়েছে");
                            router.refresh();
                          });
                        }
                      }}
                      className="h-8 w-full rounded border border-sand bg-linen/50 px-2 text-xs text-espresso tabular-nums focus:border-forest focus:outline-none"
                    />
                  </label>
                </div>
              </div>
            );
          })}
        </div>

        {/* Desktop Offer Table */}
        <div className="hidden overflow-x-auto lg:block">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="border-b border-sand bg-linen/70 text-xs font-medium text-espresso-muted">
              <tr>
                <th className="px-4 py-3">পণ্য</th>
                <th className="px-4 py-3">আসল দাম (৳)</th>
                <th className="px-4 py-3">ছাড় (%)</th>
                <th className="px-4 py-3">অফার দাম (৳)</th>
                <th className="px-4 py-3">সাশ্রয়</th>
                <th className="px-4 py-3 text-right">পিন / সরান</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sand/70">
              {saleProducts.map((p) => {
                const isPinned = Number(featuredId || 0) === p.id;
                return (
                  <tr
                    key={`${p.id}-${p.price}-${p.regular_price}`}
                    className={isPinned ? "bg-honey/10" : ""}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-sand bg-photo-tile">
                          <Image
                            src={p.thumbnail}
                            alt={p.name}
                            fill
                            sizes="40px"
                            className="object-contain p-0.5 mix-blend-multiply"
                          />
                        </div>
                        <div className="min-w-0">
                          <span className="font-medium text-espresso">
                            {p.name}
                          </span>
                          {isPinned && (
                            <span className="ml-2 inline-flex items-center gap-1 rounded bg-terracotta px-1.5 py-0.5 text-[10px] font-semibold text-[#FFFDF8]">
                              <Pin className="h-2.5 w-2.5" />
                              সবার উপরে
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        defaultValue={p.regular_price}
                        onBlur={(e) => {
                          const nextReg = Number(e.target.value);
                          if (nextReg > 0 && nextReg !== p.regular_price) {
                            startTransition(async () => {
                              await updateOfferProductAction(
                                p.id,
                                Math.min(p.price, nextReg),
                                nextReg
                              );
                              onNotify("আসল দাম আপডেট হয়েছে");
                              router.refresh();
                            });
                          }
                        }}
                        className="h-8 w-24 rounded border border-sand bg-linen/50 px-2 text-xs tabular-nums focus:border-forest focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={0}
                        max={90}
                        defaultValue={p.discount_percent}
                        onBlur={(e) => {
                          const pct = Math.min(
                            90,
                            Math.max(0, Number(e.target.value))
                          );
                          if (Number.isFinite(pct) && pct !== p.discount_percent) {
                            const nextSale = Math.max(
                              1,
                              Math.round(p.regular_price * (1 - pct / 100))
                            );
                            startTransition(async () => {
                              await updateOfferProductAction(
                                p.id,
                                nextSale,
                                p.regular_price
                              );
                              onNotify(
                                `"${p.name}" — ছাড় ${toBn(pct)}% (অফার দাম ৳${toBn(nextSale)}) আপডেট হয়েছে`
                              );
                              router.refresh();
                            });
                          }
                        }}
                        className="h-8 w-20 rounded border border-sand bg-linen/50 px-2 text-xs font-semibold text-terracotta-dark tabular-nums focus:border-forest focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <input
                        type="number"
                        min={1}
                        defaultValue={p.price}
                        onBlur={(e) => {
                          const nextPrice = Number(e.target.value);
                          if (nextPrice > 0 && nextPrice !== p.price) {
                            startTransition(async () => {
                              await updateOfferProductAction(
                                p.id,
                                nextPrice,
                                Math.max(p.regular_price, nextPrice)
                              );
                              onNotify("অফার দাম আপডেট হয়েছে");
                              router.refresh();
                            });
                          }
                        }}
                        className="h-8 w-24 rounded border border-sand bg-linen/50 px-2 text-xs tabular-nums focus:border-forest focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-3">
                      <span className="rounded bg-terracotta/15 px-2 py-0.5 text-xs font-semibold text-terracotta-dark tabular-nums">
                        ৳{toBn(Math.max(0, p.regular_price - p.price))}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={isPending}
                          title={
                            isPinned
                              ? "পিন সরান"
                              : "সবার উপরে (স্পটলাইট) পিন করুন"
                          }
                          onClick={() =>
                            handlePinProduct(isPinned ? "" : String(p.id))
                          }
                          className={`inline-flex h-8 w-8 items-center justify-center rounded-lg border transition-colors ${
                            isPinned
                              ? "border-terracotta bg-terracotta text-[#FFFDF8]"
                              : "border-sand text-espresso-muted hover:border-forest hover:text-forest"
                          }`}
                        >
                          <Pin className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          aria-label="ছাড় থেকে সরান"
                          onClick={() => {
                            startTransition(async () => {
                              await updateOfferProductAction(
                                p.id,
                                p.regular_price,
                                p.regular_price
                              );
                              onNotify(`"${p.name}" বিশেষ ছাড় থেকে সরানো হয়েছে`);
                              router.refresh();
                            });
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted hover:border-terracotta hover:text-terracotta"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
