import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import sharp from "sharp";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = path.join(DATA_DIR, "naturique.sqlite");
const SCHEMA_PATH = path.join(ROOT, "db", "schema.sql");
const OUT_IMG_DIR = path.join(ROOT, "public", "images", "catalog");

fs.mkdirSync(OUT_IMG_DIR, { recursive: true });

// 8 balanced categories aligned with Ghorer Bazar, Khaas Food, Organic Online BD, Jimmadar, Asol Food
const CATEGORIES = [
  { id: 19, name: "ঘি", slug: "ghee", count: 5, image: "/images/sq/ghee-main.jpg" },
  { id: 15, name: "মধু", slug: "honey", count: 6, image: "/images/sq/honey-main.jpg" },
  { id: 20, name: "তেল", slug: "oil", count: 5, image: "/images/sq/oil-main.jpg" },
  { id: 21, name: "খেজুর", slug: "dates", count: 5, image: "/images/sq/dates-main.jpg" },
  { id: 23, name: "বাদাম", slug: "nuts", count: 5, image: "/images/sq/almonds.jpg" },
  { id: 22, name: "মসলা", slug: "spices", count: 6, image: "/images/sq/turmeric.jpg" },
  { id: 24, name: "চা ও ভেষজ", slug: "herbs", count: 4, image: "/images/sq/tea.jpg" },
  { id: 25, name: "সুপারফুড ও গুড়", slug: "wellness", count: 6, image: "/images/sq/cashews.jpg" },
];

// 42 authentic single-item products (preserving hero IDs: 1058 Ghee, 38 Honey, 62 Dates, 1271 Tea)
const PRODUCT_DEFS = [
  // 1. GHEE (5)
  {
    id: 1058, cat: "ghee", name: "পাবনা ডেইরি বিশুদ্ধ ঘি", price: 560, regular: 660,
    short: "পাবনার খাঁটি গরুর দুধ থেকে ঐতিহ্যবাহী পদ্ধতিতে তৈরি সুগন্ধি গাওয়া ঘি।",
    queries: ["ghee jar", "clarified butter jar", "indian ghee"],
    wikiCats: ["Ghee"],
  },
  {
    id: 201, cat: "ghee", name: "দানাদার দেশি গাওয়া ঘি", price: 680, regular: 750,
    short: "বিলোনা পদ্ধতিতে ধীর আঁচে প্রস্তুত দানাদার ও সমৃদ্ধ দেশি গরুর ঘি।",
    queries: ["desi ghee spoon", "pure ghee bowl", "melted ghee butter"],
    wikiCats: ["Ghee"],
  },
  {
    id: 202, cat: "ghee", name: "প্রিমিয়াম মালাই ঘি", price: 720, regular: 720,
    short: "খাঁটি দুধের সর থেকে তৈরি মোলায়েম স্বাদ ও মনোমুগ্ধকর ঘ্রাণের মালাই ঘি।",
    queries: ["clarified butter bowl", "golden ghee", "butter jar homemade"],
    wikiCats: ["Ghee"],
  },
  {
    id: 203, cat: "ghee", name: "A2 দেশি গরুর ঘি", price: 1045, regular: 1150,
    short: "বাছাইকৃত দেশি গরুর দুধ থেকে ছোট ব্যাচে প্রস্তুত উচ্চমানের A2 ঘি।",
    queries: ["cow ghee jar", "organic ghee glass jar", "artisan ghee"],
    wikiCats: ["Ghee", "Clarified_butter"],
  },
  {
    id: 204, cat: "ghee", name: "সিরাজগঞ্জ স্পেশাল গাওয়া ঘি", price: 690, regular: 690,
    short: "সিরাজগঞ্জের বিশ্বস্ত খামারের দুধ থেকে প্রস্তুত খাঁটি সুগন্ধি ঘি।",
    queries: ["homemade ghee", "ghee butter cooking", "clarified butter spoon"],
    wikiCats: ["Ghee", "Clarified_butter"],
  },

  // 2. HONEY (6) — Honey Nuts strictly inside Honey!
  {
    id: 38, cat: "honey", name: "সুন্দরবনের খাঁটি কাঁচা মধু", price: 650, regular: 720,
    short: "সুন্দরবনের গভীর প্রান্ত থেকে সংগৃহীত কাঁচা ও অপরিশোধিত প্রাকৃতিক মধু।",
    queries: ["raw honey jar dipper", "forest honey jar", "pure honey glass jar"],
    wikiCats: ["Honey"],
  },
  {
    id: 206, cat: "honey", name: "কালোজিরা ফুলের মধু", price: 850, regular: 950,
    short: "রোগ প্রতিরোধ ক্ষমতা ও প্রতিদিনের শক্তির জন্য খাঁটি কালোজিরা ফুলের মধু।",
    queries: ["dark raw honey jar", "black seed honey", "organic honey jar spoon"],
    wikiCats: ["Honey"],
  },
  {
    id: 207, cat: "honey", name: "লিচু ফুলের খাঁটি মধু", price: 520, regular: 520,
    short: "দিনাজপুরের লিচু বাগান থেকে সংগৃহীত সুগন্ধি ও সুস্বাদু মধু।",
    queries: ["golden honey jar", "floral honey glass jar", "honey pouring spoon"],
    wikiCats: ["Honey"],
  },
  {
    id: 208, cat: "honey", name: "সরিষা ফুলের প্রাকৃতিক মধু", price: 480, regular: 520,
    short: "হালকা মিষ্টি ও মোলায়েম ঘ্রাণের খাঁটি সরিষা ফুলের মধু।",
    queries: ["creamed honey jar", "light honey dipper", "yellow flower honey"],
    wikiCats: ["Honey"],
  },
  {
    id: 209, cat: "honey", name: "মৌচাকসহ কাঁচা মধু (হানিকম্ব)", price: 920, regular: 1050,
    short: "প্রাকৃতিক মৌচাকসহ অপরিশোধিত, ঘন ও পুষ্টিগুণে ভরপুর খাঁটি মধু।",
    queries: ["honeycomb raw honey", "beeswax honeycomb jar", "fresh honeycomb"],
    wikiCats: ["Honeycomb"],
  },
  {
    id: 210, cat: "honey", name: "হানি নাটস (মধু ও বাদাম)", price: 890, regular: 980,
    short: "খাঁটি কাঁচা মধুতে ভেজানো বাছাইকৃত বাদামের পুষ্টিকর ও জনপ্রিয় মিশ্রণ।",
    queries: ["honey nuts jar", "nuts in honey glass jar", "walnuts almonds honey"],
    wikiCats: ["Honey"],
  },

  // 3. OIL (5) — 100% edible cold-pressed cooking oils
  {
    id: 211, cat: "oil", name: "কাঠের ঘানি ভাঙা সরিষার তেল", price: 380, regular: 420,
    short: "ঝাঁঝালো আসল ঘ্রাণযুক্ত ১০০% খাঁটি কাঠের ঘানি ভাঙা সরিষার তেল।",
    queries: ["mustard oil bottle", "mustard oil seeds", "yellow mustard oil"],
    wikiCats: ["Mustard_oil"],
  },
  {
    id: 212, cat: "oil", name: "এক্সট্রা ভার্জিন নারিকেল তেল", price: 540, regular: 590,
    short: "খাঁটি শুকনো নারিকেল থেকে তাপ ছাড়াই প্রস্তুত খাবার উপযোগী ভার্জিন নারিকেল তেল।",
    queries: ["coconut oil jar", "virgin coconut oil", "coconut oil bowl"],
    wikiCats: ["Coconut_oil"],
  },
  {
    id: 213, cat: "oil", name: "বিশুদ্ধ কালোজিরা তেল", price: 620, regular: 690,
    short: "বাছাইকৃত কালোজিরা বীজ থেকে কোল্ড-প্রেসড পদ্ধতিতে নিষ্কাশিত তেল।",
    queries: ["black seed oil bottle", "nigella sativa oil", "essential oil amber bottle seeds"],
    wikiCats: ["Nigella_sativa"],
  },
  {
    id: 214, cat: "oil", name: "এক্সট্রা ভার্জিন অলিভ অয়েল", price: 750, regular: 820,
    short: "স্বাস্থ্যকর রান্না ও সালাদের জন্য উচ্চমানের এক্সট্রা ভার্জিন অলিভ অয়েল।",
    queries: ["extra virgin olive oil bottle", "olive oil olives bowl", "olive oil glass bottle"],
    wikiCats: ["Olive_oil"],
  },
  {
    id: 215, cat: "oil", name: "খাঁটি তিলের তেল", price: 490, regular: 490,
    short: "ঐতিহ্যবাহী রান্না ও ভর্তার জন্য হালকা ও সুগন্ধি খাঁটি তিলের তেল।",
    queries: ["sesame oil bottle", "sesame oil bowl seeds", "toasted sesame oil"],
    wikiCats: ["Sesame_oil"],
  },

  // 4. DATES (5) — strictly SINGLE dates only!
  {
    id: 62, cat: "dates", name: "অর্গানিক ফ্রেশ কালমি খেজুর", price: 850, regular: 920,
    short: "নরম, মিষ্টি ও রসালো বাছাইকৃত প্রিমিয়াম কালমি খেজুর।",
    queries: ["fresh dates fruit", "kalmi dates", "dark dates bowl"],
    wikiCats: ["Dates"],
  },
  {
    id: 217, cat: "dates", name: "প্রিমিয়াম আজওয়া খেজুর", price: 1180, regular: 1290,
    short: "মদিনার ঐতিহ্যবাহী নরম ও পুষ্টিকর প্রিমিয়াম আজওয়া খেজুর।",
    queries: ["ajwa dates", "madinah dates", "black dried dates"],
    wikiCats: ["Dates"],
  },
  {
    id: 218, cat: "dates", name: "ইজিপশিয়ান মেদজুল জাম্বো খেজুর", price: 1250, regular: 1350,
    short: "বড় আকারের ক্যারামেল স্বাদের প্রিমিয়াম মেদজুল জাম্বো খেজুর।",
    queries: ["medjool dates", "jumbo dates fruit", "brown dates closeup"],
    wikiCats: ["Medjool_dates", "Dates"],
  },
  {
    id: 219, cat: "dates", name: "সুক্কারি মুফাত্তাল খেজুর", price: 760, regular: 820,
    short: "মুখে দিলেই গলে যাওয়া প্রাকৃতিক মিষ্টতার তাজা সুক্কারি খেজুর।",
    queries: ["sukkari dates", "golden dates fruit", "sweet dried dates"],
    wikiCats: ["Dates"],
  },
  {
    id: 220, cat: "dates", name: "মরিয়ম প্রিমিয়াম খেজুর", price: 790, regular: 790,
    short: "নরম ও ফাইবারসমৃদ্ধ প্রতিদিনের নাস্তার জন্য আদর্শ মরিয়ম খেজুর।",
    queries: ["dried dates plate", "palm dates fruit", "deglet noor dates"],
    wikiCats: ["Dates"],
  },

  // 5. NUTS (5) — strictly SINGLE nut items only!
  {
    id: 222, cat: "nuts", name: "কাঁচা কাঠবাদাম (আমন্ড)", price: 340, regular: 380,
    short: "প্রোটিন ও ভিটামিন-ই সমৃদ্ধ তাজা ও বাছাইকৃত কাঁচা কাঠবাদাম।",
    queries: ["raw almonds bowl", "almonds nuts closeup", "whole almonds"],
    wikiCats: ["Almonds"],
  },
  {
    id: 223, cat: "nuts", name: "প্রিমিয়াম কাজু বাদাম", price: 390, regular: 440,
    short: "বড় দানার তাজা ও মুচমুচে বাছাইকৃত প্রিমিয়াম কাজু বাদাম।",
    queries: ["cashew nuts bowl", "raw cashews closeup", "whole cashew nuts"],
    wikiCats: ["Cashew_nuts"],
  },
  {
    id: 224, cat: "nuts", name: "পেস্তা বাদাম (পিস্টাচিও)", price: 740, regular: 790,
    short: "প্রিমিয়াম মানের তাজা ও সুস্বাদু পেস্তা বাদাম।",
    queries: ["pistachio nuts bowl", "pistachios shell closeup", "roasted pistachios"],
    wikiCats: ["Pistachio_nuts", "Pistachios"],
  },
  {
    id: 225, cat: "nuts", name: "আখরোট (ওয়ালনাট)", price: 460, regular: 510,
    short: "মস্তিষ্কের পুষ্টি ও হার্টের যত্নে বাছাইকৃত তাজা আখরোট।",
    queries: ["walnuts nuts bowl", "walnut kernels closeup", "shelled walnuts"],
    wikiCats: ["Walnuts"],
  },
  {
    id: 226, cat: "nuts", name: "গোল্ডেন কিশমিশ", price: 260, regular: 260,
    short: "মিষ্টি ও রসালো প্রাকৃতিক গোল্ডেন কিশমিশ।",
    queries: ["golden raisins bowl", "yellow raisins closeup", "dried raisins"],
    wikiCats: ["Raisins"],
  },

  // 6. SPICES (6) — single pure whole & ground spices!
  {
    id: 228, cat: "spices", name: "খাঁটি হলুদ গুঁড়া", price: 180, regular: 210,
    short: "কৃত্রিম রং ও প্রিজারভেটিভ মুক্ত নিজস্ব বাছাইকৃত হলুদের গুঁড়া।",
    queries: ["turmeric powder bowl", "turmeric spice root", "yellow turmeric powder"],
    wikiCats: ["Turmeric_powder", "Turmeric"],
  },
  {
    id: 229, cat: "spices", name: "খাঁটি লাল মরিচ গুঁড়া", price: 220, regular: 220,
    short: "আসল ঝাল ও প্রাকৃতিক লাল রঙের খাঁটি শুকনো মরিচের গুঁড়া।",
    queries: ["red chili powder bowl", "paprika chili spice powder", "cayenne powder"],
    wikiCats: ["Chili_powder"],
  },
  {
    id: 230, cat: "spices", name: "আস্ত লবঙ্গ", price: 195, regular: 220,
    short: "তীব্র ঘ্রাণযুক্ত বাছাইকৃত প্রিমিয়াম আস্ত লবঙ্গ।",
    queries: ["whole cloves spice", "cloves bowl closeup", "dried cloves"],
    wikiCats: ["Cloves"],
  },
  {
    id: 231, cat: "spices", name: "সবুজ এলাচ (আস্ত)", price: 235, regular: 260,
    short: "মিষ্টি ঘ্রাণ ও আসল মানের বাছাইকৃত সবুজ এলাচ।",
    queries: ["green cardamom pods", "cardamom spice bowl", "whole cardamom"],
    wikiCats: ["Cardamom"],
  },
  {
    id: 232, cat: "spices", name: "শ্রীলঙ্কান দারুচিনি", price: 340, regular: 340,
    short: "মিহি সুগন্ধযুক্ত আসল সিলন দারুচিনি কাঠি।",
    queries: ["cinnamon sticks spice", "ceylon cinnamon bark", "rolled cinnamon sticks"],
    wikiCats: ["Cinnamon_sticks", "Cinnamon"],
  },
  {
    id: 233, cat: "spices", name: "জিরা গুঁড়া (খাঁটি)", price: 240, regular: 270,
    short: "সুগন্ধি আস্ত জিরা ভেজে তৈরি খাঁটি ও বিশুদ্ধ জিরা গুঁড়া।",
    queries: ["cumin powder bowl", "ground cumin spice", "cumin seeds powder"],
    wikiCats: ["Cumin"],
  },

  // 7. HERBS & TEA (4) — preserves id 1271
  {
    id: 1271, cat: "herbs", name: "শ্রীমঙ্গল প্রিমিয়াম ব্ল্যাক টি", price: 500, regular: 560,
    short: "শ্রীমঙ্গলের বাছাই করা উন্নতমানের চা পাতা দিয়ে তৈরি সমৃদ্ধ ঘ্রাণের ব্ল্যাক টি।",
    queries: ["black tea loose leaf", "black tea cup teapot", "assam black tea leaves"],
    wikiCats: ["Black_tea"],
  },
  {
    id: 234, cat: "herbs", name: "অর্গানিক গ্রিন টি", price: 300, regular: 340,
    short: "অ্যান্টিঅক্সিডেন্ট সমৃদ্ধ প্রাকৃতিক গ্রিন টি পাতা।",
    queries: ["green tea leaves cup", "loose leaf green tea", "organic green tea bowl"],
    wikiCats: ["Green_tea"],
  },
  {
    id: 235, cat: "herbs", name: "তুলসী পাতা চা", price: 225, regular: 225,
    short: "সর্দি-কাশি ও প্রতিদিনের সতেজতার জন্য প্রাকৃতিক তুলসী চা।",
    queries: ["herbal tea cup fresh leaves", "tulsi basil tea", "mint herbal tea cup"],
    wikiCats: ["Ocimum_tenuiflorum", "Herbal_tea"],
  },
  {
    id: 236, cat: "herbs", name: "অর্গানিক মোরিঙ্গা পাউডার", price: 350, regular: 390,
    short: "সজিনা পাতার পুষ্টিগুণসমৃদ্ধ খাঁটি সবুজ মোরিঙ্গা গুঁড়া।",
    queries: ["moringa powder bowl", "matcha green powder spoon", "green superfood powder"],
    wikiCats: ["Moringa_oleifera"],
  },

  // 8. WELLNESS / SUPERFOOD & GUR (6)
  {
    id: 239, cat: "wellness", name: "অর্গানিক চিয়া সিড", price: 220, regular: 260,
    short: "ফাইবার ও ওমেগা-৩ সমৃদ্ধ প্রতিদিনের সুপারফুড চিয়া সিড।",
    queries: ["chia seeds bowl", "organic chia seeds spoon", "chia seeds closeup"],
    wikiCats: ["Chia_seeds"],
  },
  {
    id: 240, cat: "wellness", name: "পাম্পকিন সিড (কুমড়া বীজ)", price: 260, regular: 295,
    short: "জিংক ও প্রোটিনসমৃদ্ধ তাজা ও বাছাইকৃত কুমড়া বীজ।",
    queries: ["pumpkin seeds bowl", "pepitas green seeds", "shelled pumpkin seeds"],
    wikiCats: ["Pumpkin_seeds"],
  },
  {
    id: 241, cat: "wellness", name: "খাঁটি ইসবগুলের ভুসি", price: 250, regular: 290,
    short: "প্রাকৃতিক ফাইবারসমৃদ্ধ হজমের জন্য বিশুদ্ধ ইসবগুলের ভুসি।",
    queries: ["psyllium husk bowl", "oat bran fiber bowl", "psyllium seeds"],
    wikiCats: ["Plantago_ovata"],
  },
  {
    id: 242, cat: "wellness", name: "কালোজিরা বীজ", price: 140, regular: 160,
    short: "বাছাইকৃত তাজা ও পরিষ্কার খাঁটি কালোজিরা বীজ।",
    queries: ["nigella seeds bowl", "black cumin seeds", "kalonji seeds closeup"],
    wikiCats: ["Nigella_sativa"],
  },
  {
    id: 244, cat: "wellness", name: "হিমালয়ান পিঙ্ক সল্ট", price: 210, regular: 240,
    short: "খনিজসমৃদ্ধ প্রাকৃতিক হিমালয়ান গোলাপি লবণ।",
    queries: ["himalayan pink salt bowl", "pink salt crystals", "himalayan salt rocks"],
    wikiCats: ["Himalayan_salt"],
  },
  {
    id: 245, cat: "wellness", name: "খেজুরের পাটালি গুড়", price: 420, regular: 480,
    short: "প্রাকৃতিক খেজুরের রস থেকে ঐতিহ্যবাহী পদ্ধতিতে তৈরি খাঁটি পাটালি গুড়।",
    queries: ["jaggery blocks", "palm sugar blocks", "brown jaggery gur"],
    wikiCats: ["Jaggery"],
  },
];

const BAD_TITLE_RE = /\b(logo|icon|diagram|chart|map|poster|flyer|infographic|label|nutrition|wikipedia|flag|stamp|menu|brochure|screenshot|illustration|drawing|painting|cartoon|vector|svg|watermark|ad|banner|badge|graph|table|plan|blueprint|patent|book|cover|magazine|newspaper|coin|bill)\b/i;

const usedUrls = new Set();
const usedHashes = new Set();
const queryCache = new Map();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function searchOpenverse(query) {
  if (queryCache.has(query)) return queryCache.get(query);
  const candidates = [];
  for (const extra of ["&extension=jpg&page_size=20", "&page_size=20"]) {
    try {
      await sleep(220);
      const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}${extra}`;
      const res = await fetch(url, {
        headers: { "User-Agent": "NaturiqueOrganicCatalog/1.0" },
        signal: AbortSignal.timeout(10000),
      });
      if (!res.ok) continue;
      const data = await res.json();
      for (const item of data.results || []) {
        if (!item.url) continue;
        if (item.title && BAD_TITLE_RE.test(item.title)) continue;
        if (item.width && item.height) {
          if (item.width < 500 || item.height < 500) continue;
          const ratio = Math.max(item.width / item.height, item.height / item.width);
          if (ratio > 2.2) continue;
        }
        candidates.push({ url: item.url, title: item.title || "", source: item.source || "openverse" });
      }
      if (candidates.length >= 10) break;
    } catch {
      // ignore timeout/network error for single query
    }
  }
  queryCache.set(query, candidates);
  return candidates;
}

async function searchWikiCategory(catName) {
  const key = `wiki:${catName}`;
  if (queryCache.has(key)) return queryCache.get(key);
  const candidates = [];
  try {
    await sleep(180);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Category:${encodeURIComponent(catName)}&gcmtype=file&gcmlimit=30&prop=imageinfo&iiprop=url|size|mime&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "NaturiqueOrganicCatalog/1.0" },
      signal: AbortSignal.timeout(10000),
    });
    if (res.ok) {
      const data = await res.json();
      for (const p of Object.values(data.query?.pages || {})) {
        const info = p.imageinfo?.[0];
        if (!info || !info.url) continue;
        if (!/^image\/(jpeg|png|webp)$/.test(info.mime || "")) continue;
        if (info.width < 500 || info.height < 500) continue;
        const ratio = Math.max(info.width / info.height, info.height / info.width);
        if (ratio > 2.2) continue;
        if (p.title && BAD_TITLE_RE.test(p.title)) continue;
        candidates.push({ url: info.url, title: p.title || "", source: "wikimedia" });
      }
    }
  } catch {
    // ignore
  }
  queryCache.set(key, candidates);
  return candidates;
}

async function downloadAndCrop(candidateUrl, outPath) {
  if (usedUrls.has(candidateUrl)) return false;
  usedUrls.add(candidateUrl);

  try {
    const res = await fetch(candidateUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; NaturiqueOrganicBot/1.0)",
        Accept: "image/*",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(12000),
    });
    if (!res.ok) return false;
    const ctype = res.headers.get("content-type") || "";
    if (!ctype.startsWith("image/") || ctype.includes("svg") || ctype.includes("gif")) return false;

    const ab = await res.arrayBuffer();
    const buf = Buffer.from(ab);
    if (buf.length < 15000) return false;

    const rawHash = crypto.createHash("sha256").update(buf).digest("hex");
    if (usedHashes.has(rawHash)) return false;

    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) return false;
    if (meta.width < 500 || meta.height < 500) return false;
    const ratio = Math.max(meta.width / meta.height, meta.height / meta.width);
    if (ratio > 2.2) return false;

    const outBuf = await sharp(buf)
      .rotate()
      .resize(800, 800, { fit: "cover", position: "attention" })
      .jpeg({ quality: 86, mozjpeg: true })
      .toBuffer();

    const outHash = crypto.createHash("sha256").update(outBuf).digest("hex");
    if (usedHashes.has(outHash)) return false;

    usedHashes.add(rawHash);
    usedHashes.add(outHash);
    fs.writeFileSync(outPath, outBuf);
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const TARGET_PER_PRODUCT = 2;
  const products = [];
  let totalSaved = 0;
  let failedProducts = [];

  for (let i = 0; i < PRODUCT_DEFS.length; i++) {
    const def = PRODUCT_DEFS[i];
    const slug = `${def.cat}-${def.id}`;
    const cat = CATEGORIES.find((c) => c.slug === def.cat);
    const savedPaths = [];

    // Gather candidates from Openverse queries first, then Wikimedia categories
    const allCandidates = [];
    for (const q of def.queries) {
      const res = await searchOpenverse(q);
      allCandidates.push(...res);
    }
    for (const wc of def.wikiCats) {
      const res = await searchWikiCategory(wc);
      allCandidates.push(...res);
    }

    // Try downloading until we have TARGET_PER_PRODUCT unique 800x800 images
    for (const cand of allCandidates) {
      if (savedPaths.length >= TARGET_PER_PRODUCT) break;
      const idx = savedPaths.length + 1;
      const fileName = `${slug}-${idx}.jpg`;
      const absPath = path.join(OUT_IMG_DIR, fileName);
      const ok = await downloadAndCrop(cand.url, absPath);
      if (ok) {
        savedPaths.push(`/images/catalog/${fileName}`);
        totalSaved++;
      }
    }

    if (savedPaths.length < TARGET_PER_PRODUCT) {
      failedProducts.push({ id: def.id, slug, name: def.name, got: savedPaths.length });
    }

    const onSale = def.regular > def.price;
    const discount = onSale ? Math.round(((def.regular - def.price) / def.regular) * 100) : 0;

    products.push({
      id: def.id,
      name: def.name,
      slug,
      price: def.price,
      regular_price: def.regular,
      on_sale: onSale,
      discount_percent: discount,
      categories: [cat.name],
      category_slugs: [cat.slug],
      images: savedPaths,
      thumbnail: savedPaths[0] || "/images/Organic-food-1.png",
      rating: Number((4.6 + ((def.id % 5) * 0.1)).toFixed(1)),
      review_count: 12 + (def.id % 27),
      in_stock: true,
      short_description: def.short,
      description: `${def.short} প্রতিটি ব্যাচ স্বাস্থ্যসম্মত উপায়ে যাচাই করে সিল-প্যাক করা হয় যাতে আসল ঘ্রাণ, রং ও পুষ্টিগুণ অক্ষুণ্ণ থাকে।`,
    });

    console.log(
      `[${String(i + 1).padStart(2, "0")}/${PRODUCT_DEFS.length}] ${slug.padEnd(14)} -> ${savedPaths.length}/${TARGET_PER_PRODUCT} images | ${def.name}`
    );
  }

  // Update category counts dynamically
  for (const c of CATEGORIES) {
    c.count = products.filter((p) => p.category_slugs.includes(c.slug)).length;
  }

  console.log(`\nDownloaded & cropped total: ${totalSaved} unique 800x800 images`);
  if (failedProducts.length > 0) {
    console.warn("Products needing extra images:", JSON.stringify(failedProducts, null, 2));
  }

  // Save JSON files
  fs.writeFileSync(
    path.join(DATA_DIR, "categories.json"),
    JSON.stringify(CATEGORIES, null, 2) + "\n",
    "utf-8"
  );
  fs.writeFileSync(
    path.join(DATA_DIR, "products.json"),
    JSON.stringify(products, null, 2) + "\n",
    "utf-8"
  );

  // Sync SQLite
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf-8"));
  db.exec("DELETE FROM products;");
  db.exec("DELETE FROM categories;");

  const insCat = db.prepare(
    "INSERT INTO categories (id, name, slug, image, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  CATEGORIES.forEach((c, idx) => insCat.run(c.id, c.name, c.slug, c.image, idx));

  const insProd = db.prepare(`
    INSERT INTO products (
      id, name, slug, price, regular_price, on_sale, discount_percent,
      category_slug, category_name, thumbnail, images_json,
      rating, review_count, in_stock, short_description, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  for (const p of products) {
    insProd.run(
      p.id,
      p.name,
      p.slug,
      p.price,
      p.regular_price,
      p.on_sale ? 1 : 0,
      p.discount_percent,
      p.category_slugs[0],
      p.categories[0],
      p.thumbnail,
      JSON.stringify(p.images),
      p.rating,
      p.review_count,
      p.in_stock ? 1 : 0,
      p.short_description,
      p.description
    );
  }
  console.log(
    `SQLite synced: ${db.prepare("SELECT COUNT(*) as c FROM categories").get().c} categories | ${db.prepare("SELECT COUNT(*) as c FROM products").get().c} products`
  );
  db.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
