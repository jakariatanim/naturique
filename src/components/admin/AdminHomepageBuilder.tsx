"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Eye, EyeOff, RotateCcw, Save } from "lucide-react";
import { saveHomeLayoutAction } from "@/app/actions/cms";
import { updateHeroSettingsAction } from "@/app/actions/settings";
import {
  getDefaultHomeLayout,
  mergeHomeLayout,
  type HomeLayoutConfig,
  type HomeSectionConfig,
} from "@/lib/home-layout";
import { toBn } from "@/lib/format";
import type { Category } from "@/types";

interface AdminHomepageBuilderProps {
  rawLayoutJson?: string;
  settings: Record<string, string>;
  categories: Category[];
  onNotify: (msg: string) => void;
}

export function AdminHomepageBuilder({
  rawLayoutJson,
  settings,
  categories,
  onNotify,
}: AdminHomepageBuilderProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [layout, setLayout] = useState<HomeLayoutConfig>(() =>
    mergeHomeLayout(rawLayoutJson)
  );
  const [heroPreviews, setHeroPreviews] = useState<Record<number, string>>({});

  const moveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= layout.sections.length) return;
    setLayout((prev) => {
      const next = [...prev.sections];
      const temp = next[index];
      next[index] = next[target];
      next[target] = temp;
      return { ...prev, sections: next };
    });
  };

  const updateSection = (
    index: number,
    patch: Partial<HomeSectionConfig>
  ) => {
    setLayout((prev) => ({
      ...prev,
      sections: prev.sections.map((s, idx) =>
        idx === index ? { ...s, ...patch } : s
      ),
    }));
  };

  const toggleCategory = (slug: string) => {
    setLayout((prev) => {
      const exists = prev.hiddenCategorySlugs.includes(slug);
      return {
        ...prev,
        hiddenCategorySlugs: exists
          ? prev.hiddenCategorySlugs.filter((s) => s !== slug)
          : [...prev.hiddenCategorySlugs, slug],
      };
    });
  };

  const handleSave = () => {
    startTransition(async () => {
      const res = await saveHomeLayoutAction(JSON.stringify(layout));
      if (!res.ok) {
        onNotify(res.error || "হোমপেজ সেভ করা যায়নি");
        return;
      }
      onNotify("হোমপেজ লেআউট ও লেখা সফলভাবে সেভ হয়েছে");
      router.refresh();
    });
  };

  return (
    <div className="mt-6 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-sand bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-base font-semibold text-forest">
            হোমপেজ বিল্ডার ও সেকশন কন্ট্রোল
          </h2>
          <p className="mt-0.5 text-xs text-espresso-muted">
            যেকোনো সেকশন উপরে-নিচে সাজান, চালু/বন্ধ করুন, লেখা বদলান বা হোমপেজ থেকে নির্দিষ্ট ক্যাটাগরি লুকিয়ে রাখুন।
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => setLayout(getDefaultHomeLayout())}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sand bg-linen/60 px-3 text-xs font-medium text-espresso transition-colors hover:border-forest hover:text-forest"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            ডিফল্ট
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={handleSave}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            সেভ ও লাইভ করুন
          </button>
        </div>
      </div>

      {/* Section Cards */}
      <div className="space-y-3">
        {layout.sections.map((section, idx) => (
          <div
            key={section.key}
            className={`rounded-xl border p-4 transition-colors ${
              section.visible
                ? "border-sand bg-ivory"
                : "border-sand/70 bg-linen/60 opacity-75"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-forest/10 text-xs font-semibold text-forest tabular-nums">
                  {toBn(idx + 1)}
                </span>
                <span className="font-display text-sm font-semibold text-forest">
                  {section.label}
                </span>
                {!section.visible && (
                  <span className="rounded bg-terracotta/15 px-2 py-0.5 text-[10px] font-medium text-terracotta-dark">
                    লুকানো আছে
                  </span>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveSection(idx, -1)}
                  aria-label="উপরে তুলুন"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-linen/60 text-espresso hover:border-forest hover:text-forest disabled:opacity-40"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={idx === layout.sections.length - 1}
                  onClick={() => moveSection(idx, 1)}
                  aria-label="নিচে নামান"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-linen/60 text-espresso hover:border-forest hover:text-forest disabled:opacity-40"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateSection(idx, { visible: !section.visible })
                  }
                  className={`inline-flex h-8 items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors ${
                    section.visible
                      ? "border-forest/30 bg-forest/10 text-forest hover:bg-terracotta/15 hover:text-terracotta-dark"
                      : "border-terracotta/30 bg-terracotta/10 text-terracotta-dark hover:bg-forest/15 hover:text-forest"
                  }`}
                >
                  {section.visible ? (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      দৃশ্যমান
                    </>
                  ) : (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      লুকানো
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Editable Text Fields (when section has editable copy) */}
            {section.visible && section.key !== "coupons" && section.key !== "hero" && (
              <div className="mt-3 grid grid-cols-1 gap-3 border-t border-sand/60 pt-3 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-medium text-espresso-muted">
                    {section.key === "dual_promo"
                      ? "বাম কার্ড শিরোনাম"
                      : "শিরোনাম"}
                  </label>
                  <input
                    value={section.title || ""}
                    onChange={(e) =>
                      updateSection(idx, { title: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs focus:border-forest focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-espresso-muted">
                    {section.key === "dual_promo"
                      ? "ডান কার্ড শিরোনাম"
                      : "সাব-টাইটেল / বিবরণ"}
                  </label>
                  <input
                    value={section.subtitle || ""}
                    onChange={(e) =>
                      updateSection(idx, { subtitle: e.target.value })
                    }
                    className="mt-1 h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs focus:border-forest focus:outline-none"
                  />
                </div>
                {section.key !== "dual_promo" && (
                  <div>
                    <label className="block text-[11px] font-medium text-espresso-muted">
                      বাটন লেখা
                    </label>
                    <input
                      value={section.ctaText || ""}
                      onChange={(e) =>
                        updateSection(idx, { ctaText: e.target.value })
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs focus:border-forest focus:outline-none"
                    />
                  </div>
                )}
              </div>
            )}

            {section.key === "hero" && section.visible && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  startTransition(async () => {
                    const res = await updateHeroSettingsAction(formData);
                    if (res.ok) {
                      setHeroPreviews({});
                      onNotify("হিরো সেকশন সফলভাবে আপডেট হয়েছে");
                      router.refresh();
                    } else {
                      onNotify(res.error || "হিরো সেকশন সেভ করা যায়নি");
                    }
                  });
                }}
                className="mt-4 space-y-4 border-t border-sand/60 pt-4"
              >
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div>
                    <label className="block text-[11px] font-medium text-espresso-muted">
                      ট্যাগলাইন / স্লোগান (উপরের ছোট লেখা)
                    </label>
                    <input
                      name="hero_eyebrow"
                      defaultValue={
                        settings.hero_eyebrow || "প্রকৃতি থেকে সরাসরি আপনার ঘরে"
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-espresso-muted">
                      শিরোনাম প্রথম অংশ (ক্রিম রঙ)
                    </label>
                    <input
                      name="hero_title_line1"
                      defaultValue={
                        settings.hero_title_line1 || "ঘরের খাবারে ভেজাল নয়, "
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs focus:border-forest focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-espresso-muted">
                      শিরোনাম দ্বিতীয় অংশ (গোল্ড/হানি রঙ)
                    </label>
                    <input
                      name="hero_title_line2"
                      defaultValue={
                        settings.hero_title_line2 || "ফিরুক আসল স্বাদ"
                      }
                      className="mt-1 h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs focus:border-forest focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    {
                      slot: 1,
                      defaultImg: "/images/hero-card-dates.jpg",
                      defaultTitle: "অর্গানিক ফ্রেশ কালমি খেজুর",
                      defaultHref: "/product/62",
                    },
                    {
                      slot: 2,
                      defaultImg: "/images/hero-card-honey.jpg",
                      defaultTitle: "খাঁটি কাঁচা মধু",
                      defaultHref: "/product/38",
                    },
                    {
                      slot: 3,
                      defaultImg: "/images/hero-card-spices.jpg",
                      defaultTitle: "খাঁটি আস্ত মসলা",
                      defaultHref: "/shop?category=spices",
                    },
                    {
                      slot: 4,
                      defaultImg: "/images/hero-card-ghee.jpg",
                      defaultTitle: "পাবনা ডেইরি বিশুদ্ধ ঘি",
                      defaultHref: "/product/1058",
                    },
                  ].map((card) => {
                    const savedImg =
                      settings[`hero_card_${card.slot}_image`] || card.defaultImg;
                    const previewImg = heroPreviews[card.slot] || savedImg;
                    return (
                      <div
                        key={card.slot}
                        className="space-y-2 rounded-lg border border-sand bg-linen/45 p-2.5"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="h-14 w-11 shrink-0 overflow-hidden rounded border border-sand bg-forest-dark">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={previewImg}
                              alt={`হিরো কার্ড ${card.slot}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 space-y-1">
                            <p className="text-[11px] font-semibold text-forest">
                              কার্ড {toBn(card.slot)}
                            </p>
                            <label className="inline-flex cursor-pointer items-center rounded border border-forest/40 bg-ivory px-2 py-0.5 text-[10px] font-medium text-forest hover:bg-forest hover:text-cream">
                              ছবি বদলান
                              <input
                                type="file"
                                name={`hero_card_${card.slot}_file`}
                                accept="image/jpeg,image/png,image/webp"
                                className="sr-only"
                                onChange={(e) => {
                                  const f = e.target.files?.[0];
                                  if (!f) return;
                                  setHeroPreviews((prev) => ({
                                    ...prev,
                                    [card.slot]: URL.createObjectURL(f),
                                  }));
                                }}
                              />
                            </label>
                            <input
                              type="hidden"
                              name={`hero_card_${card.slot}_image`}
                              value={savedImg}
                            />
                          </div>
                        </div>
                        <input
                          name={`hero_card_${card.slot}_title`}
                          defaultValue={
                            settings[`hero_card_${card.slot}_title`] ||
                            card.defaultTitle
                          }
                          placeholder="শিরোনাম"
                          className="h-8 w-full rounded border border-sand bg-ivory px-2 text-[11px] focus:border-forest focus:outline-none"
                        />
                        <input
                          name={`hero_card_${card.slot}_href`}
                          defaultValue={
                            settings[`hero_card_${card.slot}_href`] ||
                            card.defaultHref
                          }
                          placeholder="/product/..."
                          className="h-8 w-full rounded border border-sand bg-ivory px-2 font-mono text-[10px] focus:border-forest focus:outline-none"
                        />
                      </div>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-3">
                  <span className="text-[11px] text-espresso-muted">
                    JPG, PNG বা WebP (সর্বোচ্চ ৪ MB, ৩:৪ অনুপাত সেরা)
                  </span>
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-forest px-4 text-xs font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    হিরো সেকশন সেভ করুন
                  </button>
                </div>
              </form>
            )}

            {/* Category visibility toggles directly inside Categories card */}
            {section.key === "categories" && section.visible && (
              <div className="mt-3 border-t border-sand/60 pt-3">
                <p className="mb-2 text-[11px] font-medium text-espresso-muted">
                  হোমপেজে যে ক্যাটাগরিগুলো দেখাবেন (ক্লিক করে চালু/বন্ধ করুন):
                </p>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const isHidden = layout.hiddenCategorySlugs.includes(cat.slug);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.slug)}
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                          isHidden
                            ? "border-terracotta/30 bg-terracotta/10 text-terracotta-dark line-through"
                            : "border-forest/30 bg-forest/10 text-forest"
                        }`}
                      >
                        {isHidden ? (
                          <EyeOff className="h-3 w-3" />
                        ) : (
                          <Eye className="h-3 w-3" />
                        )}
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
