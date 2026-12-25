import type { Product } from "@/types";

export const POPULAR_SEARCH_TERMS = [
  "ঘি",
  "মধু",
  "খেজুর",
  "সরিষার তেল",
  "বাদাম",
  "চা",
];

// Bengali + English + Banglish + Intent Synonym Dictionary
const SYNONYM_GROUPS: string[][] = [
  ["ঘি", "ghee", "ghi", "gawa", "গাওয়া", "গাওয়া", "পাবনা", "pabna", "aarong", "আড়ং", "আড়ং", "milk vita", "মিল্ক ভিটা", "malai", "মালাই", "acme", "butter"],
  ["মধু", "honey", "modhu", "mothu", "honny", "সুন্দরবন", "sundarban", "dabur", "ডাবর", "karukma", "কারকুমা", "raw honey"],
  ["তেল", "oil", "tel", "mustard", "sorisha", "সরিষা", "সরিষার", "radhuni", "রাঁধুনি", "sesame", "তিল", "flaxseed", "soyabean", "সয়াবিন", "সয়াবিন", "marula", "rose oil"],
  ["খেজুর", "dates", "date", "khejur", "khejor", "khajur", "kalmi", "কালমি", "khurma", "খুরমা", "medjool", "নাস্তা", "breakfast", "iftar", "ইফতার"],
  ["বাদাম", "nuts", "nut", "badam", "almond", "almonds", "কাঠবাদাম", "আমন্ড", "cashew", "kaju", "কাজু", "tong garden", "blue diamond", "snack", "নাস্তা"],
  ["মসলা", "spices", "spice", "mosla", "masala", "মশলা", "biryani", "বিরিয়ানি", "বিরিয়ানি", "shan", "শান", "polao", "পোলাও", "cooking", "রান্না"],
  ["চা", "tea", "cha", "chai", "ভেষজ", "herbs", "herb", "herbal", "moringa", "মোরিঙ্গা", "kazi", "কাজী", "kd", "সতেজ", "সকাল"],
  ["সুস্থতা", "wellness", "health", "chia", "চিয়া", "চিয়া", "seed", "weight", "ওজন", "diet", "ডায়েট", "ডায়েট", "immunity", "শক্তি", "energy", "diabetes", "ডায়াবেটিস", "ডায়াবেটিস"],
  ["সিরাম", "serum", "skin", "face", "ত্বক", "স্কিন", "lafz", "লাফজ", "alpha arbutin"],
];

function normalizeBengaliDigits(input: string): string {
  const map: Record<string, string> = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
  };
  return input.replace(/[০-৯]/g, (d) => map[d] || d);
}

function normalizeText(input: string): string {
  return normalizeBengaliDigits(input)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function editDistance(a: string, b: string): number {
  if (Math.abs(a.length - b.length) > 2) return 99;
  const dp: number[][] = Array.from({ length: a.length + 1 }, () =>
    Array(b.length + 1).fill(0)
  );
  for (let i = 0; i <= a.length; i++) dp[i][0] = i;
  for (let j = 0; j <= b.length; j++) dp[0][j] = j;

  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[a.length][b.length];
}

function expandToken(token: string): string[] {
  const expanded = new Set<string>([token]);
  for (const group of SYNONYM_GROUPS) {
    const matched = group.some(
      (term) =>
        term === token ||
        (token.length >= 3 && term.startsWith(token)) ||
        (token.length >= 4 && editDistance(term, token) <= 1)
    );
    if (matched) {
      for (const term of group) expanded.add(term);
    }
  }
  return Array.from(expanded);
}

function extractBudgetCeiling(normalizedQuery: string): number | null {
  const match = normalizedQuery.match(
    /(?:নিচে|মধ্যে|বাজেট|budget|under|below)?\s*(\d{2,5})\s*(?:টাকা|তাকা|tk|taka)?/
  );
  if (!match) return null;
  const val = Number(match[1]);
  if (val >= 50 && val <= 20000) return val;
  return null;
}

export function smartSearchProducts(
  products: Product[],
  rawQuery: string,
  limit?: number
): Product[] {
  const normalized = normalizeText(rawQuery);
  if (!normalized) return products;

  const budgetMax = extractBudgetCeiling(normalized);
  const rawTokens = normalized
    .split(" ")
    .filter((tok) => tok.length >= 1 && !/^\d+$/.test(tok))
    .filter(
      (tok) =>
        ![
          "টাকা",
          "এর",
          "নিচে",
          "মধ্যে",
          "ভালো",
          "খাঁটি",
          "অর্গানিক",
          "বাজেট",
          "চাই",
          "দাও",
          "দেখাও",
          "under",
          "below",
          "budget",
          "best",
          "pure",
          "organic",
          "tk",
          "taka",
        ].includes(tok)
    );

  // If the user only typed a budget (e.g. "500" or "৫০০ টাকা")
  if (rawTokens.length === 0 && budgetMax !== null) {
    const underBudget = products
      .filter((p) => p.price <= budgetMax)
      .sort((a, b) => b.price - a.price);
    return limit ? underBudget.slice(0, limit) : underBudget;
  }

  const scored: { product: Product; score: number }[] = [];

  for (const product of products) {
    if (budgetMax !== null && product.price > budgetMax) {
      continue;
    }

    const nameNorm = normalizeText(product.name);
    const catNorm = normalizeText(
      [...product.categories, ...product.category_slugs].join(" ")
    );
    const descNorm = normalizeText(product.short_description);
    const fullHaystack = `${nameNorm} ${catNorm} ${descNorm}`;
    const words = fullHaystack.split(" ").filter(Boolean);

    let totalScore = 0;

    // Exact phrase bonus
    if (nameNorm.includes(normalized)) totalScore += 100;
    else if (catNorm.includes(normalized)) totalScore += 60;

    for (const tok of rawTokens) {
      const variants = expandToken(tok);
      let tokScore = 0;

      for (const variant of variants) {
        if (nameNorm.includes(variant)) {
          tokScore = Math.max(tokScore, variant === tok ? 45 : 32);
        } else if (catNorm.includes(variant)) {
          tokScore = Math.max(tokScore, variant === tok ? 35 : 24);
        } else if (descNorm.includes(variant)) {
          tokScore = Math.max(tokScore, 14);
        } else if (variant.length >= 4) {
          for (const w of words) {
            if (w.length >= 4 && editDistance(w, variant) <= 1) {
              tokScore = Math.max(tokScore, 12);
              break;
            }
          }
        }
      }

      totalScore += tokScore;
    }

    if (totalScore > 0) {
      scored.push({ product, score: totalScore });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.product.price - b.product.price);
  const results = scored.map((entry) => entry.product);
  return limit ? results.slice(0, limit) : results;
}
