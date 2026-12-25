export type HomeSectionKey =
  | "hero"
  | "categories"
  | "story"
  | "best_sellers"
  | "coupons"
  | "dual_promo"
  | "family_combo"
  | "reviews"
  | "faq";

export interface HomeSectionConfig {
  key: HomeSectionKey;
  label: string;
  visible: boolean;
  title?: string;
  subtitle?: string;
  ctaText?: string;
}

export interface HomeLayoutConfig {
  sections: HomeSectionConfig[];
  hiddenCategorySlugs: string[];
}

export const DEFAULT_HOME_SECTIONS: HomeSectionConfig[] = [
  {
    key: "hero",
    label: "হিরো সেকশন (৪টি বড় ছবি ও শিরোনাম)",
    visible: true,
    title: "ঘরের খাবারে ভেজাল নয়, ফিরুক আসল স্বাদ",
    subtitle: "প্রকৃতি থেকে সরাসরি আপনার ঘরে",
  },
  {
    key: "categories",
    label: "ক্যাটাগরি অনুযায়ী দেখুন",
    visible: true,
    title: "ক্যাটাগরি অনুযায়ী দেখুন",
    subtitle: "পরিবারের প্রতিদিনের রান্না ও সুস্থতার খাঁটি উপাদান",
    ctaText: "সব পণ্য",
  },
  {
    key: "story",
    label: "আমাদের গল্প / সরাসরি উৎস থেকে",
    visible: true,
    title: "সরাসরি উৎস থেকে, কোনো মধ্যস্বত্বভোগী ছাড়াই আপনার ঘরে",
    subtitle:
      "পাবনার খাঁটি গাওয়া ঘি, সুন্দরবনের কাঁচা মধু, কাঠের ঘানিতে ভাঙানো তেল এবং বাছাইকৃত খেজুর—প্রতিটি পণ্য ছোট ব্যাচে মান যাচাইয়ের পর নিরাপদ প্যাকেজিংয়ে পৌঁছে দেওয়া হয়",
    ctaText: "সকল পণ্য দেখুন",
  },
  {
    key: "best_sellers",
    label: "সবচেয়ে বেশি পছন্দ করা পণ্য",
    visible: true,
    title: "সবচেয়ে বেশি পছন্দ করা পণ্য",
    subtitle: "ক্রেতাদের নিয়মিত তালিকায় থাকা জনপ্রিয় পণ্যসমূহ",
    ctaText: "আরও দেখুন",
  },
  {
    key: "coupons",
    label: "কুপন ও ফ্রি ডেলিভারি স্ট্রিপ",
    visible: true,
  },
  {
    key: "dual_promo",
    label: "ডুয়াল প্রমো কার্ড (কাস্টম কম্বো ও বিশেষ ছাড়)",
    visible: true,
    title: "নিজের মতো কম্বো সাজান",
    subtitle: "বিশেষ মূল্য ছাড়ের পণ্য",
  },
  {
    key: "family_combo",
    label: "পরিবারের আকার অনুযায়ী কম্বো ব্যানার",
    visible: true,
    title: "পরিবারের আকার অনুযায়ী খাঁটি কম্বো প্যাক",
    subtitle:
      "২ জন, ৩ জন, ৪ জন এবং যৌথ পরিবারের জন্য আলাদা কম্বো প্যাকেজ। এক সাথে কিনলে ২০% থেকে ২৫% পর্যন্ত বিশেষ সাশ্রয়",
    ctaText: "কম্বো প্যাক দেখুন",
  },
  {
    key: "reviews",
    label: "গ্রাহকদের অভিজ্ঞতা (রিভিউ)",
    visible: true,
    title: "গ্রাহকদের অভিজ্ঞতা",
    subtitle: "আমাদের পণ্য নিয়ে পরিবারের সদস্যদের বাস্তব মতামত",
    ctaText: "আপনার অভিজ্ঞতা জানান",
  },
  {
    key: "faq",
    label: "সাধারণ কিছু প্রশ্ন (FAQ)",
    visible: true,
    title: "সাধারণ কিছু প্রশ্ন",
    subtitle: "অর্ডার ও ডেলিভারি নিয়ে সবচেয়ে বেশি জিজ্ঞাসিত প্রশ্নসমূহ",
    ctaText: "আরও প্রশ্নের উত্তর জানুন",
  },
];

export function getDefaultHomeLayout(): HomeLayoutConfig {
  return {
    sections: DEFAULT_HOME_SECTIONS.map((s) => ({ ...s })),
    hiddenCategorySlugs: [],
  };
}

export function mergeHomeLayout(rawJson?: string | null): HomeLayoutConfig {
  const defaults = getDefaultHomeLayout();
  if (!rawJson) return defaults;
  try {
    const parsed = JSON.parse(rawJson) as Partial<HomeLayoutConfig>;
    if (!parsed || typeof parsed !== "object") return defaults;

    const defaultMap = new Map<HomeSectionKey, HomeSectionConfig>(
      DEFAULT_HOME_SECTIONS.map((s) => [s.key, s])
    );

    const seen = new Set<HomeSectionKey>();
    const ordered: HomeSectionConfig[] = [];
    if (Array.isArray(parsed.sections)) {
      for (const item of parsed.sections) {
        if (!item || typeof item !== "object") continue;
        const key = item.key as HomeSectionKey;
        const def = defaultMap.get(key);
        if (!def || seen.has(key)) continue;
        seen.add(key);
        ordered.push({
          key,
          label: def.label,
          visible: typeof item.visible === "boolean" ? item.visible : def.visible,
          title:
            typeof item.title === "string" && item.title.trim()
              ? item.title.trim()
              : def.title,
          subtitle:
            typeof item.subtitle === "string" && item.subtitle.trim()
              ? item.subtitle.trim()
              : def.subtitle,
          ctaText:
            typeof item.ctaText === "string" && item.ctaText.trim()
              ? item.ctaText.trim()
              : def.ctaText,
        });
      }
    }

    for (const def of DEFAULT_HOME_SECTIONS) {
      if (!seen.has(def.key)) ordered.push({ ...def });
    }

    const hiddenCategorySlugs = Array.isArray(parsed.hiddenCategorySlugs)
      ? parsed.hiddenCategorySlugs.map((v) => String(v)).filter(Boolean)
      : [];

    return { sections: ordered, hiddenCategorySlugs };
  } catch {
    return defaults;
  }
}
