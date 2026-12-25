export interface ComboComponentInput {
  productId: number;
  quantity: number;
}

export interface ReadyComboItemSpec {
  keyword: string;
  fallbackName: string;
  qty: string;
  regular: number;
}

export interface ReadyComboSpec {
  id: number;
  slug: string;
  level: 2 | 3 | 4 | 6;
  title: string;
  subtitle: string;
  discountPercent: number;
  widthClass: string;
  items: ReadyComboItemSpec[];
}

export const READY_COMBO_SPECS: ReadyComboSpec[] = [
  {
    id: 9002,
    slug: "combo-2-person",
    level: 2,
    title: "২ জনের পরিবার কম্বো",
    subtitle: "ছোট পরিবারের ১৫ দিনের খাঁটি বাজার",
    discountPercent: 20,
    widthClass: "lg:max-w-3xl",
    items: [
      { keyword: "ঘি", fallbackName: "খাঁটি গাওয়া ঘি", qty: "২৫০ গ্রাম", regular: 560 },
      { keyword: "মধু", fallbackName: "সুন্দরবনের মধু", qty: "২৫০ গ্রাম", regular: 380 },
      { keyword: "চা", fallbackName: "প্রিমিয়াম চা", qty: "২০০ গ্রাম", regular: 260 },
    ],
  },
  {
    id: 9003,
    slug: "combo-3-person",
    level: 3,
    title: "৩ জনের পরিবার কম্বো",
    subtitle: "মাঝারি পরিবারের সাশ্রয়ী মাসিক প্যাক",
    discountPercent: 22,
    widthClass: "lg:max-w-4xl",
    items: [
      { keyword: "ঘি", fallbackName: "খাঁটি গাওয়া ঘি", qty: "৫০০ গ্রাম", regular: 1050 },
      { keyword: "মধু", fallbackName: "সুন্দরবনের মধু", qty: "৫০০ গ্রাম", regular: 650 },
      { keyword: "খেজুর", fallbackName: "কালমি খেজুর", qty: "৫০০ গ্রাম", regular: 520 },
      { keyword: "চা", fallbackName: "প্রিমিয়াম চা", qty: "৪০০ গ্রাম", regular: 480 },
    ],
  },
  {
    id: 9004,
    slug: "combo-4-person",
    level: 4,
    title: "৪ জনের পরিবার কম্বো",
    subtitle: "সবচেয়ে জনপ্রিয় মাসিক পারিবারিক প্যাক",
    discountPercent: 24,
    widthClass: "lg:max-w-5xl",
    items: [
      { keyword: "ঘি", fallbackName: "খাঁটি গাওয়া ঘি", qty: "৫০০ গ্রাম", regular: 1050 },
      { keyword: "মধু", fallbackName: "সুন্দরবনের মধু", qty: "৫০০ গ্রাম", regular: 650 },
      { keyword: "তেল", fallbackName: "ঘানি ভাঙা সরিষার তেল", qty: "২ লিটার", regular: 720 },
      { keyword: "খেজুর", fallbackName: "কালমি খেজুর", qty: "১ কেজি", regular: 850 },
      { keyword: "চা", fallbackName: "প্রিমিয়াম চা", qty: "৫০০ গ্রাম", regular: 500 },
    ],
  },
  {
    id: 9006,
    slug: "combo-6-person",
    level: 6,
    title: "যৌথ পরিবার মেগা কম্বো (৬+ জন)",
    subtitle: "বড় পরিবারের জন্য সর্বোচ্চ সাশ্রয়ী পূর্ণাঙ্গ বাজার",
    discountPercent: 25,
    widthClass: "lg:max-w-7xl",
    items: [
      { keyword: "ঘি", fallbackName: "খাঁটি গাওয়া ঘি", qty: "১ কেজি", regular: 1980 },
      { keyword: "মধু", fallbackName: "সুন্দরবনের মধু", qty: "১ কেজি", regular: 1250 },
      { keyword: "তেল", fallbackName: "ঘানি ভাঙা সরিষার তেল", qty: "৫ লিটার", regular: 1750 },
      { keyword: "খেজুর", fallbackName: "কালমি খেজুর", qty: "১.৫ কেজি", regular: 1250 },
      { keyword: "বাদাম", fallbackName: "কাঠবাদাম ও কাজু", qty: "৫০০ গ্রাম", regular: 780 },
      { keyword: "চা", fallbackName: "প্রিমিয়াম চা", qty: "১ কেজি", regular: 920 },
    ],
  },
];

export const CUSTOM_COMBO_IDS = new Set([9901, 9902]);

export const COMBO_THUMBNAIL = "/images/combo-box.jpg";

export function getReadyComboById(
  id: number,
  customList?: ReadyComboSpec[]
): ReadyComboSpec | undefined {
  const source = customList && customList.length > 0 ? customList : READY_COMBO_SPECS;
  return source.find((c) => c.id === id);
}

export function mergeReadyCombos(rawJson?: string | null): ReadyComboSpec[] {
  if (!rawJson) return READY_COMBO_SPECS;
  try {
    const parsed = JSON.parse(rawJson);
    if (!Array.isArray(parsed) || parsed.length === 0) return READY_COMBO_SPECS;
    const cleaned: ReadyComboSpec[] = parsed
      .filter((c) => c && Number(c.id) > 0 && String(c.title || "").trim())
      .map((c) => {
        const lvl = Number(c.level);
        const safeLevel: 2 | 3 | 4 | 6 =
          lvl === 2 || lvl === 3 || lvl === 4 || lvl === 6 ? lvl : 4;
        const widthMap: Record<2 | 3 | 4 | 6, string> = {
          2: "lg:max-w-3xl",
          3: "lg:max-w-4xl",
          4: "lg:max-w-5xl",
          6: "lg:max-w-7xl",
        };
        return {
          id: Math.floor(Number(c.id)),
          slug: String(c.slug || `combo-${c.id}`),
          level: safeLevel,
          title: String(c.title).trim(),
          subtitle: String(c.subtitle || "").trim(),
          discountPercent: Math.min(
            80,
            Math.max(0, Math.round(Number(c.discountPercent || 0)))
          ),
          widthClass: widthMap[safeLevel],
          items: Array.isArray(c.items)
            ? c.items
                .filter((it: Record<string, unknown>) => it && String(it.fallbackName || it.keyword || "").trim())
                .map((it: Record<string, unknown>) => ({
                  keyword: String(it.keyword || it.fallbackName || "").trim(),
                  fallbackName: String(it.fallbackName || it.keyword || "").trim(),
                  qty: String(it.qty || "১ প্যাক").trim(),
                  regular: Math.max(0, Math.round(Number(it.regular || 0))),
                }))
            : [],
        };
      });
    return cleaned.length > 0 ? cleaned : READY_COMBO_SPECS;
  } catch {
    return READY_COMBO_SPECS;
  }
}

export function computeReadyComboPricing(spec: {
  discountPercent: number;
  items: { regular: number }[];
}): {
  regularTotal: number;
  finalPrice: number;
  savings: number;
} {
  const regularTotal = spec.items.reduce((sum, item) => sum + item.regular, 0);
  const finalPrice = Math.round(
    regularTotal * (1 - spec.discountPercent / 100)
  );
  return {
    regularTotal,
    finalPrice,
    savings: regularTotal - finalPrice,
  };
}

export const CUSTOM_COMBO_TIERS = [
  { minItems: 3, minSubtotal: 1000, discount: 100 },
  { minItems: 5, minSubtotal: 1800, discount: 250 },
] as const;

export function computeCustomComboDiscountAmount(
  totalCount: number,
  regularTotal: number
): number {
  if (totalCount >= 5 && regularTotal >= 1800) {
    return Math.min(250, regularTotal);
  }
  if (totalCount >= 3 && regularTotal >= 1000) {
    return Math.min(100, regularTotal);
  }
  return 0;
}

export function computeCustomComboDiscountPercent(totalCount: number): number {
  if (totalCount >= 5) return 25;
  if (totalCount >= 3) return 20;
  if (totalCount >= 1) return 15;
  return 0;
}

export function isComboProductId(id: number): boolean {
  return Boolean(getReadyComboById(id)) || CUSTOM_COMBO_IDS.has(id);
}
