import { toBn } from "@/lib/format";
import type { Product } from "@/types";

export interface ProductVariant {
  id: string;
  label: string;
  price: number;
  regularPrice: number;
  unitValue: number;
  unitType: "weight" | "volume" | "pack";
  bulkDiscountPercent?: number;
}

export interface ProductTrustMeta {
  origin: string;
  process: string;
  quality: string;
  storage: string;
  shelfLife: string;
  promiseIntro: string;
  promisePoints: string[];
}

export function formatTotalAmount(
  unitValue: number,
  unitType: "weight" | "volume" | "pack",
  quantity: number
): string {
  const total = unitValue * quantity;
  if (unitType === "volume") {
    if (total >= 1000) {
      const liters = total / 1000;
      const formatted = Number.isInteger(liters) ? liters : Number(liters.toFixed(2));
      return `${toBn(formatted)} লিটার`;
    }
    return `${toBn(total)} মি.লি.`;
  }
  if (unitType === "weight") {
    if (total >= 1000) {
      const kg = total / 1000;
      const formatted = Number.isInteger(kg) ? kg : Number(kg.toFixed(2));
      return `${toBn(formatted)} কেজি`;
    }
    return `${toBn(total)} গ্রাম`;
  }
  return `${toBn(total)} পিস`;
}

// Product-specific real weight/volume variants — ZERO generic "1 packet"!
export function getProductVariants(product: Product): ProductVariant[] {
  if (product.variants_json) {
    try {
      const parsed = JSON.parse(product.variants_json) as ProductVariant[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const clean = parsed.filter(
          (v) =>
            v &&
            typeof v.label === "string" &&
            v.label.trim().length > 0 &&
            Number(v.price) > 0
        );
        if (clean.length > 0) {
          return clean.map((v, idx) => ({
            id: v.id || `custom-${idx}`,
            label: v.label.trim(),
            price: Math.max(1, Math.round(Number(v.price))),
            regularPrice: Math.max(
              Math.round(Number(v.price)),
              Math.round(Number(v.regularPrice || v.price))
            ),
            unitValue: Math.max(1, Number(v.unitValue || 100)),
            unitType:
              v.unitType === "volume" || v.unitType === "pack"
                ? v.unitType
                : "weight",
          }));
        }
      }
    } catch {
      // Fallback to smart defaults if JSON is malformed
    }
  }

  const slug = product.category_slugs[0] || "wellness";
  const basePrice = Math.max(1, product.price);
  const baseRegular = Math.max(basePrice, product.regular_price);

  // Specific overrides by product ID / name (strictly decreasing per-unit price as size grows)
  if (product.id === 245 || product.name.includes("গুড়")) {
    return [
      { id: "500g", label: "৫০০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 500, unitType: "weight" },
      { id: "1kg", label: "১ কেজি", price: Math.round(basePrice * 1.9), regularPrice: Math.round(baseRegular * 2), unitValue: 1000, unitType: "weight", bulkDiscountPercent: 5 },
      { id: "2kg", label: "২ কেজি", price: Math.round(basePrice * 3.6), regularPrice: Math.round(baseRegular * 4), unitValue: 2000, unitType: "weight", bulkDiscountPercent: 10 },
    ];
  }

  if (product.id === 244 || product.name.includes("সল্ট") || product.name.includes("লবণ")) {
    return [
      { id: "250g", label: "২৫০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 250, unitType: "weight" },
      { id: "500g", label: "৫০০ গ্রাম", price: Math.round(basePrice * 1.84), regularPrice: Math.round(baseRegular * 2), unitValue: 500, unitType: "weight", bulkDiscountPercent: 8 },
      { id: "1kg", label: "১ কেজি", price: Math.round(basePrice * 3.4), regularPrice: Math.round(baseRegular * 4), unitValue: 1000, unitType: "weight", bulkDiscountPercent: 15 },
    ];
  }

  if (slug === "oil") {
    return [
      { id: "500ml", label: "৫০০ মি.লি.", price: Math.round(basePrice * 0.55), regularPrice: Math.round(baseRegular * 0.55), unitValue: 500, unitType: "volume" },
      { id: "1l", label: "১ লিটার", price: basePrice, regularPrice: baseRegular, unitValue: 1000, unitType: "volume" },
      { id: "2l", label: "২ লিটার", price: Math.round(basePrice * 1.9), regularPrice: Math.round(baseRegular * 2), unitValue: 2000, unitType: "volume", bulkDiscountPercent: 5 },
      { id: "5l", label: "৫ লিটার", price: Math.round(basePrice * 4.5), regularPrice: Math.round(baseRegular * 5), unitValue: 5000, unitType: "volume", bulkDiscountPercent: 10 },
    ];
  }

  if (slug === "ghee" || slug === "honey") {
    return [
      { id: "250g", label: "২৫০ গ্রাম", price: Math.round(basePrice * 0.55), regularPrice: Math.round(baseRegular * 0.55), unitValue: 250, unitType: "weight" },
      { id: "500g", label: "৫০০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 500, unitType: "weight" },
      { id: "1kg", label: "১ কেজি", price: Math.round(basePrice * 1.9), regularPrice: Math.round(baseRegular * 2), unitValue: 1000, unitType: "weight", bulkDiscountPercent: 5 },
      { id: "2kg", label: "২ কেজি", price: Math.round(basePrice * 3.6), regularPrice: Math.round(baseRegular * 4), unitValue: 2000, unitType: "weight", bulkDiscountPercent: 10 },
    ];
  }

  if (slug === "dates") {
    return [
      { id: "500g", label: "৫০০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 500, unitType: "weight" },
      { id: "1kg", label: "১ কেজি", price: Math.round(basePrice * 1.9), regularPrice: Math.round(baseRegular * 2), unitValue: 1000, unitType: "weight", bulkDiscountPercent: 5 },
      { id: "2kg", label: "২ কেজি", price: Math.round(basePrice * 3.6), regularPrice: Math.round(baseRegular * 4), unitValue: 2000, unitType: "weight", bulkDiscountPercent: 10 },
    ];
  }

  if (slug === "nuts") {
    return [
      { id: "100g", label: "১০০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 100, unitType: "weight" },
      { id: "200g", label: "২০০ গ্রাম", price: Math.round(basePrice * 1.8), regularPrice: Math.round(baseRegular * 2), unitValue: 200, unitType: "weight", bulkDiscountPercent: 10 },
      { id: "500g", label: "৫০০ গ্রাম", price: Math.round(basePrice * 4.25), regularPrice: Math.round(baseRegular * 5), unitValue: 500, unitType: "weight", bulkDiscountPercent: 15 },
    ];
  }

  // Whole aromatic spices (Clove, Cardamom, Cinnamon)
  if (product.name.includes("লবঙ্গ") || product.name.includes("এলাচ") || product.name.includes("দারুচিনি")) {
    return [
      { id: "25g", label: "২৫ গ্রাম", price: Math.round(basePrice * 0.55), regularPrice: Math.round(baseRegular * 0.55), unitValue: 25, unitType: "weight" },
      { id: "50g", label: "৫০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 50, unitType: "weight" },
      { id: "100g", label: "১০০ গ্রাম", price: Math.round(basePrice * 1.9), regularPrice: Math.round(baseRegular * 2), unitValue: 100, unitType: "weight", bulkDiscountPercent: 5 },
      { id: "200g", label: "২০০ গ্রাম", price: Math.round(basePrice * 3.6), regularPrice: Math.round(baseRegular * 4), unitValue: 200, unitType: "weight", bulkDiscountPercent: 10 },
    ];
  }

  // Ground spices (Turmeric, Chili, Cumin)
  if (slug === "spices") {
    return [
      { id: "100g", label: "১০০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 100, unitType: "weight" },
      { id: "200g", label: "২০০ গ্রাম", price: Math.round(basePrice * 1.8), regularPrice: Math.round(baseRegular * 2), unitValue: 200, unitType: "weight", bulkDiscountPercent: 10 },
      { id: "500g", label: "৫০০ গ্রাম", price: Math.round(basePrice * 4.25), regularPrice: Math.round(baseRegular * 5), unitValue: 500, unitType: "weight", bulkDiscountPercent: 15 },
    ];
  }

  // Tea (1KG default for id 1271)
  if (product.id === 1271) {
    return [
      { id: "250g", label: "২৫০ গ্রাম", price: Math.round(basePrice * 0.3), regularPrice: Math.round(baseRegular * 0.3), unitValue: 250, unitType: "weight" },
      { id: "500g", label: "৫০০ গ্রাম", price: Math.round(basePrice * 0.55), regularPrice: Math.round(baseRegular * 0.55), unitValue: 500, unitType: "weight" },
      { id: "1kg", label: "১ কেজি", price: basePrice, regularPrice: baseRegular, unitValue: 1000, unitType: "weight" },
      { id: "2kg", label: "২ কেজি", price: Math.round(basePrice * 1.84), regularPrice: Math.round(baseRegular * 2), unitValue: 2000, unitType: "weight", bulkDiscountPercent: 8 },
    ];
  }

  // Herbs, teas, seeds, superfoods (always explicit gram weights!)
  return [
    { id: "100g", label: "১০০ গ্রাম", price: basePrice, regularPrice: baseRegular, unitValue: 100, unitType: "weight" },
    { id: "200g", label: "২০০ গ্রাম", price: Math.round(basePrice * 1.8), regularPrice: Math.round(baseRegular * 2), unitValue: 200, unitType: "weight", bulkDiscountPercent: 10 },
    { id: "500g", label: "৫০০ গ্রাম", price: Math.round(basePrice * 4.25), regularPrice: Math.round(baseRegular * 5), unitValue: 500, unitType: "weight", bulkDiscountPercent: 15 },
  ];
}

// Per-product bespoke trust metadata & purity promises (no generic copy-paste!)
const BESPOKE_BY_KEYWORD: { match: string[]; meta: ProductTrustMeta }[] = [
  {
    match: ["কালোজিরা বীজ", "কালোজিরা"],
    meta: {
      origin: "উত্তরবঙ্গের চরাঞ্চল ও ফরিদপুরের খাঁটি ফসল",
      process: "রোদে শুকিয়ে একাধিকবার চালনি ও বাছাই করে প্যাককৃত",
      quality: "ধুলাবালি, কঙ্কর ও কোনো রাসায়নিক পলিশিং মুক্ত",
      storage: "বায়ুরোধী কাচের জারে শুষ্ক ও ছায়াযুক্ত স্থানে রাখুন",
      shelfLife: "প্যাকিং থেকে ১৮ মাস",
      promiseIntro: "প্রতিদিনের রোগ প্রতিরোধ ক্ষমতা বাড়াতে বাছাইকৃত তাজা কালোজিরা বীজ সরাসরি কৃষকের মাঠ থেকে সংগ্রহ করা হয়।",
      promisePoints: [
        "কোনো পুরোনো বা আর্দ্র বীজ মেশানো হয় না — প্রতিটি দানা কুচকুচে কালো ও ঘ্রাণযুক্ত",
        "ভর্তা, রান্না বা সকালে মধুর সাথে ১ চামচ খাওয়ার জন্য একদম নিরাপদ",
        "সিল-প্যাক ফুড-গ্রেড জারে আসে বলে দীর্ঘদিন ঝাঁঝালো ঘ্রাণ অটুট থাকে",
        "বীজে ধুলা বা মানের ঘাটতি থাকলে দ্রুত পরিবর্তনের নিশ্চয়তা",
      ],
    },
  },
  {
    match: ["খেজুরের পাটালি", "পাটালি", "গুড়"],
    meta: {
      origin: "যশোর ও ফরিদপুরের ঐতিহ্যবাহী গাছিদের সংগ্রহ",
      process: "মাটির চুলায় ভোরের কাঁচা খেজুরের রস ধীর আঁচে জ্বাল দিয়ে তৈরি",
      quality: "চিনি, হাইড্রোজ বা কৃত্রিম সুগন্ধি সম্পূর্ণ মুক্ত",
      storage: "তাজা ও নরম রাখতে মুখ বন্ধ বক্সে ফ্রিজে সংরক্ষণ করুন",
      shelfLife: "প্যাকিং থেকে ৬–৯ মাস",
      promiseIntro: "শীতের আসল নলেন ঘ্রাণ ও প্রাকৃতিক মিষ্টতা বজায় রেখে ছোট ব্যাচে তৈরি হয় আমাদের খেজুরের পাটালি গুড়।",
      promisePoints: [
        "কোনো সাদা চিনি বা হাইড্রোজ ছাড়াই ১০০% খাঁটি খেজুরের রস থেকে তৈরি",
        "পিঠা, পায়েস, সেমাই বা সকালে রুটির সাথে খাওয়ার জন্য দারুণ উপযোগী",
        "স্বাস্থ্যসম্মত ফুড-গ্রেড প্যাকেজিংয়ে গুঁড়া বা গলে যাওয়া রোধ করে পাঠানো হয়",
        "স্বাদ ও ঘ্রাণে কোনো অসংগতি মনে হলে সাথে সাথে সহায়তার নিশ্চয়তা",
      ],
    },
  },
  {
    match: ["হানি নাটস"],
    meta: {
      origin: "সুন্দরবনের মধু ও বাছাইকৃত আমদানিকৃত বাদাম",
      process: "হালকা রোস্টেড বাদাম ও কাঁচা মধু মেশানো হয় কোনো তাপ ছাড়াই",
      quality: "চিনির সিরাপ, লবণ বা প্রিজারভেটিভ সম্পূর্ণ মুক্ত",
      storage: "ঘরের স্বাভাবিক তাপমাত্রায় ঢাকনা টাইট করে রাখুন",
      shelfLife: "প্যাকিং থেকে ১২ মাস",
      promiseIntro: "ব্যস্ত সকালের দ্রুত শক্তি ও পরিবারের পুষ্টির জন্য খাঁটি কাঁচা মধুতে মেশানো হয়েছে সেরা মানের বাদাম।",
      promisePoints: [
        "কাজু, কাঠবাদাম, আখরোট ও পেস্তা — প্রতিটি বাদাম বাছাই করে মেশানো হয়",
        "কোনো গ্লুকোজ সিরাপ বা আর্টিফিশিয়াল মিষ্টি যোগ করা হয় না",
        "শিশু থেকে বয়স্ক সবার প্রতিদিনের নাস্তার জন্য স্বাস্থ্যকর শক্তিদায়ক খাবার",
        "কাচের জারে নিরাপদভাবে সিল করে ডেলিভারি দেওয়া হয়",
      ],
    },
  },
  {
    match: ["পিঙ্ক সল্ট", "লবণ"],
    meta: {
      origin: "পাকিস্তানের খেওড়া খনির প্রাকৃতিক স্ফটিক লবণ",
      process: "প্রাকৃতিক খনিজ লবণ পরিষ্কার করে মিহি দানায় গুঁড়া করা",
      quality: "কৃত্রিম অ্যান্টি-কেকিং বা ব্লিচিং কেমিক্যাল মুক্ত",
      storage: "আর্দ্রতা থেকে বাঁচাতে শুষ্ক কাচের জারে রাখুন",
      shelfLife: "প্যাকিং থেকে ৩৬ মাস",
      promiseIntro: "সাধারণ রিফাইনড লবণের বদলে প্রাকৃতিক খনিজসমৃদ্ধ হিমালয়ান পিঙ্ক সল্ট আপনার রান্নাকে করে আরও স্বাস্থ্যসম্মত।",
      promisePoints: [
        "প্রাকৃতিক গোলাপি রঙ ও খাঁটি খনিজ উপাদান (আয়রন, ম্যাগনেসিয়াম, পটাশিয়াম)",
        "কোনো কৃত্রিম রঙ বা ফ্লো-এজেন্ট মেশানো হয় না",
        "সালাদ, ডিটক্স ওয়াটার ও প্রতিদিনের রান্নায় ব্যবহারের উপযোগী",
        "দানা ও আর্দ্রতা রক্ষা করতে ডাবল-সিল প্যাকেজিং",
      ],
    },
  },
  {
    match: ["ইসবগুল"],
    meta: {
      origin: "বাছাইকৃত প্রাকৃতিক ইসবগুল বীজের খোসা",
      process: "একাধিক ধাপে পরিষ্কার ও আর্দ্রতা-নিয়ন্ত্রিত প্যাকেজিং",
      quality: "কোনো স্টার্চ, বালি বা কৃত্রিম ফ্লেভার মুক্ত",
      storage: "পানি বা আর্দ্রতা থেকে দূরে শুষ্ক পাত্রে রাখুন",
      shelfLife: "প্যাকিং থেকে ১৮ মাস",
      promiseIntro: "হজমশক্তি ও প্রতিদিনের ফাইবারের চাহিদা পূরণে পরিষ্কার ও সাদা ফ্লেকের খাঁটি ইসবগুলের ভুসি।",
      promisePoints: [
        "পানিতে ভেজানোর সাথে সাথেই সুন্দর জেল তৈরি হয় — আসল মানের প্রমাণ",
        "কোনো ধুলাবালি বা বাড়তি খোসা ছাড়াই ১০০% পরিচ্ছন্ন ভুসি",
        "রাতের খাবারের পর ১ গ্লাস পানিতে মিশিয়ে খাওয়ার জন্য নিরাপদ",
        "আর্দ্রতা-মুক্ত ফুড-গ্রেড জিপ-প্যাকে সরবরাহ",
      ],
    },
  },
  {
    match: ["চিয়া সিড"],
    meta: {
      origin: "বাছাইকৃত প্রিমিয়াম অর্গানিক চিয়া ফসল",
      process: "যান্ত্রিকভাবে পরিষ্কার ও গ্রেডিং করে সিল-প্যাক করা",
      quality: "ওমেগা-৩ ও ফাইবারসমৃদ্ধ, কোনো কেমিক্যাল কোটিং নেই",
      storage: "বায়ুরোধী পাত্রে ঠান্ডা ও শুষ্ক স্থানে রাখুন",
      shelfLife: "প্যাকিং থেকে ২৪ মাস",
      promiseIntro: "ওজন নিয়ন্ত্রণ, হজম ও দীর্ঘক্ষণ এনার্জি ধরে রাখতে প্রতিদিনের সুপারফুড চিয়া সিড।",
      promisePoints: [
        "পানিতে ১৫–২০ মিনিট ভিজিয়ে রাখলেই সম্পূর্ণ ফুলে ওঠে",
        "কোনো কাদা, ভাঙা দানা বা অপরিষ্কার উপাদান নেই",
        "স্মুদি, দই, ওটস বা সকালে লেবু-মধুর শরবতের সাথে সহজেই খাওয়া যায়",
        "পুষ্টিগুণ ধরে রাখতে আলোরোধী নিরাপদ প্যাকেজিং",
      ],
    },
  },
  {
    match: ["তোকমা"],
    meta: {
      origin: "দেশি বাছাইকৃত তুলসী গোত্রীয় তোকমা ফসল",
      process: "রোদে শুকিয়ে চালনি দিয়ে পরিষ্কার করে প্যাকেটিং",
      quality: "কোনো ধুলা, পাথর বা কৃত্রিম রঙ মুক্ত",
      storage: "শুষ্ক ও আর্দ্রতা-মুক্ত জারে সংরক্ষণ করুন",
      shelfLife: "প্যাকিং থেকে ১৮ মাস",
      promiseIntro: "গরমে শরীর ঠান্ডা রাখতে ও হজমে সহায়তায় পরিষ্কার ও দ্রুত ফুলে ওঠা দেশি তোকমা দানা।",
      promisePoints: [
        "মাত্র ৫–১০ মিনিট ভিজিয়ে রাখলেই নরম জেল তৈরি হয়",
        "কোনো বালি বা আগাছার বীজ ছাড়াই সম্পূর্ণ পরিষ্কার",
        "শরবত, ফালুদা ও লেবুর পানির সাথে দারুণ উপাদেয়",
        "সিল-প্যাক করে দ্রুত হোম ডেলিভারি",
      ],
    },
  },
  {
    match: ["পাম্পকিন"],
    meta: {
      origin: "বাছাইকৃত প্রিমিয়াম কাঁচা কুমড়া বীজ",
      process: "খোসা ছাড়িয়ে পরিষ্কার করে স্বাস্থ্যসম্মতভাবে প্যাককৃত",
      quality: "লবণ, তেল বা কৃত্রিম প্রিজারভেটিভ মুক্ত",
      storage: "দীর্ঘদিন মুচমুচে রাখতে এয়ার-টাইট জারে রাখুন",
      shelfLife: "প্যাকিং থেকে ১২ মাস",
      promiseIntro: "জিংক, ম্যাগনেসিয়াম ও প্রোটিনে ভরপুর কাঁচা কুমড়া বীজ প্রতিদিনের স্বাস্থ্যকর নাস্তার সেরা সঙ্গী।",
      promisePoints: [
        "বড় ও সবুজ রঙের সতেজ দানা — কোনো তেতো বা পুরোনো বীজ নেই",
        "হালকা টেলে স্ন্যাকস হিসেবে বা সালাদ ও ওটসের ওপরে ছড়িয়ে খেতে পারেন",
        "কোনো ভাজা তেল বা বাড়তি লবণ যোগ করা হয়নি",
        "স্বাদ ও মুচমুচে ভাব অটুট রাখতে বায়ুরোধী প্যাকিং",
      ],
    },
  },
];

export function getProductTrustMeta(product: Product): ProductTrustMeta {
  if (product.trust_meta_json) {
    try {
      const parsed = JSON.parse(product.trust_meta_json) as Partial<ProductTrustMeta>;
      if (parsed && (parsed.origin || parsed.process || parsed.promiseIntro)) {
        const base = (() => {
          for (const entry of BESPOKE_BY_KEYWORD) {
            if (entry.match.some((kw) => product.name.includes(kw))) {
              return entry.meta;
            }
          }
          return null;
        })();
        return {
          origin: parsed.origin?.trim() || base?.origin || "বিশ্বস্ত ও বাছাইকৃত প্রাকৃতিক উৎস",
          process: parsed.process?.trim() || base?.process || "স্বাস্থ্যসম্মত প্রক্রিয়ায় প্রস্তুত ও প্যাককৃত",
          quality: parsed.quality?.trim() || base?.quality || "কৃত্রিম রং ও ক্ষতিকর কেমিক্যাল মুক্ত",
          storage: parsed.storage?.trim() || base?.storage || "বায়ুরোধী পাত্রে ঠান্ডা ও শুষ্ক স্থানে রাখুন",
          shelfLife: parsed.shelfLife?.trim() || base?.shelfLife || "প্যাকিং থেকে ১২ মাস",
          promiseIntro:
            parsed.promiseIntro?.trim() ||
            base?.promiseIntro ||
            "সরাসরি উৎস থেকে যাচাইকৃত ও পরিবারের জন্য নিরাপদ।",
          promisePoints:
            Array.isArray(parsed.promisePoints) && parsed.promisePoints.length > 0
              ? parsed.promisePoints.map((p) => String(p).trim()).filter(Boolean)
              : base?.promisePoints || [],
        };
      }
    } catch {
      // Fallback to keyword/category defaults
    }
  }

  for (const entry of BESPOKE_BY_KEYWORD) {
    if (entry.match.some((kw) => product.name.includes(kw))) {
      return entry.meta;
    }
  }

  const slug = product.category_slugs[0] || "wellness";
  if (slug === "ghee") {
    return {
      origin: product.name.includes("সিরাজগঞ্জ")
        ? "সিরাজগঞ্জের বিশ্বস্ত ডেইরি খামার"
        : "পাবনার ঐতিহ্যবাহী গোয়ালা খামার",
      process: "ধীর আঁচে ননি জ্বাল দিয়ে দানাদার গাওয়া ঘি প্রস্তুত",
      quality: "সয়াবিন, ডালডা বা কৃত্রিম ঘ্রাণ সম্পূর্ণ মুক্ত",
      storage: "রোদ থেকে দূরে মুখ বন্ধ কাচের জারে রাখুন",
      shelfLife: "প্যাকিং থেকে ৯–১২ মাস",
      promiseIntro: "আসল গাওয়া ঘিয়ের দানাদার টেক্সচার ও মনমাতানো ঘ্রাণ ধরে রাখতে প্রতিটি ব্যাচ ছোট পরিমাণে তৈরি করা হয়।",
      promisePoints: [
        "১০০% খাঁটি গরুর দুধের ননি ছাড়া আর কোনো উপাদান ব্যবহার হয় না",
        "গরম ভাত, খিচুড়ি, পোলাও বা পরোটার সাথে ১ চামচেই আসল স্বাদ",
        "কোনো কৃত্রিম রঙ বা প্রিজারভেটিভ যোগ করা হয় না",
        "কাচের জারে ডাবল-সিল করে নিরাপদ ডেলিভারি",
      ],
    };
  }

  if (slug === "honey") {
    return {
      origin: product.name.includes("সুন্দরবন")
        ? "সুন্দরবনের গভীর প্রাকৃতিক চাক"
        : product.name.includes("লিচু")
        ? "দিনাজপুরের লিচু বাগান"
        : "প্রাকৃতিক ফুলের বাগান ও মৌয়াল সংগ্রহ",
      process: "কাঁচা ও অপরিশোধিত অবস্থায় সরাসরি বোতলজাত",
      quality: "চিনি, গ্লুকোজ বা হিট-ট্রিটমেন্ট সম্পূর্ণ মুক্ত",
      storage: "ঘরের স্বাভাবিক তাপমাত্রায় রোদ থেকে দূরে রাখুন",
      shelfLife: "প্যাকিং থেকে ২৪ মাস",
      promiseIntro: "মৌয়ালদের সংগ্রহ করা খাঁটি কাঁচা মধু কোনো রকম গরম বা ফিল্টারিং ছাড়াই সরাসরি আপনার হাতে পৌঁছে দেওয়া হয়।",
      promisePoints: [
        "প্রাকৃতিক এনজাইম ও ফুলের আসল ঘ্রাণ সম্পূর্ণ অক্ষুণ্ণ থাকে",
        "কোনো কৃত্রিম চিনি বা সিরাপ মেশানো হয় না",
        "হালকা গরম পানিতে বা সকালে খালি পেটে খাওয়ার জন্য নিরাপদ",
        "খাঁটিত্বের ব্যাপারে কোনো সন্দেহ থাকলে দ্রুত সহায়তার নিশ্চয়তা",
      ],
    };
  }

  if (slug === "oil") {
    return {
      origin: "উত্তরবঙ্গের বাছাইকৃত তেলবীজ ও খাঁটি উৎস",
      process: "তাপ ছাড়াই কাঠের ঘানি / কোল্ড-প্রেসড পদ্ধতিতে ভাঙানো",
      quality: "পাম অয়েল, কেমিক্যাল বা কৃত্রিম ঝাঁঝ সম্পূর্ণ মুক্ত",
      storage: "মুখ ভালোভাবে বন্ধ করে ছায়াযুক্ত স্থানে রাখুন",
      shelfLife: "প্যাকিং থেকে ১২ মাস",
      promiseIntro: "রান্নার আসল স্বাদ ও হার্টের সুস্থতা বজায় রাখতে কোনো রাসায়নিক ছাড়াই প্রাকৃতিক উপায়ে তেল সংগ্রহ করা হয়।",
      promisePoints: [
        "প্রথম চাপে নিষ্কাশিত তেল — প্রাকৃতিক পুষ্টি ও ঘ্রাণ অটুট থাকে",
        "ভর্তা, মাছ-মাংস রান্না ও প্রতিদিনের ব্যবহারের জন্য নিরাপদ",
        "কোনো আর্টিফিশিয়াল এসেন্স বা রঙ যোগ করা হয় না",
        "লিক-প্রুফ ফুড-গ্রেড বোতলে নিরাপদ প্যাকেজিং",
      ],
    };
  }

  if (slug === "dates") {
    return {
      origin: product.name.includes("আজওয়া")
        ? "মদিনার বাছাইকৃত খেজুর বাগান"
        : "সৌদি আরব ও মিশরের প্রিমিয়াম সংগ্রহ",
      process: "তাপমাত্রা-নিয়ন্ত্রিত সংরক্ষণ ও হাইজেনিক সর্টিং",
      quality: "কৃত্রিম চিনি বা গ্লুকোজ গ্লেজ সম্পূর্ণ মুক্ত",
      storage: "দীর্ঘদিন নরম ও তাজা রাখতে ফ্রিজে রাখুন",
      shelfLife: "প্যাকিং থেকে ৯–১২ মাস",
      promiseIntro: "প্রতিটি খেজুর নরম, মাংসল ও প্রাকৃতিক মিষ্টতায় ভরপুর — পরিবারের প্রতিদিনের নাস্তা ও ইফতারের জন্য সেরা।",
      promisePoints: [
        "পোকা বা শুকনো দানা বাদ দিয়ে হাতে বাছাই করে প্যাক করা হয়",
        "কোনো বাড়তি চিনির প্রলেপ বা কেমিক্যাল পালিশ নেই",
        "ফাইবার ও প্রাকৃতিক এনার্জির চমৎকার উৎস",
        "আর্দ্রতা-মুক্ত ফুড-গ্রেড বক্সে সরবরাহ",
      ],
    };
  }

  if (slug === "nuts") {
    return {
      origin: "বিশ্বস্ত বাগান থেকে আমদানিকৃত তাজা বাদাম",
      process: "সতেজতা বজায় রেখে বায়ুরোধী প্যাকিং",
      quality: "পোকা, আর্দ্রতা বা বাড়তি লবণ মুক্ত",
      storage: "মুচমুচে রাখতে ঢাকনা টাইট করে ফ্রিজে বা শুষ্ক স্থানে রাখুন",
      shelfLife: "প্যাকিং থেকে ৬–৯ মাস",
      promiseIntro: "প্রতিদিনের পুষ্টি, প্রোটিন ও স্বাস্থ্যকর ফ্যাটের জন্য তাজা ও বড় দানার বাছাইকৃত সিঙ্গেল বাদাম।",
      promisePoints: [
        "কোনো পুরোনো তেল বা তিতা দানা মেশানো হয় না",
        "সরাসরি নাস্তা হিসেবে, পায়েস বা সালাদে ব্যবহারের উপযোগী",
        "কোনো মিশ্রণ নয় — যে বাদাম অর্ডার করবেন ঠিক সেটিই পাবেন",
        "সিল-প্যাক হওয়ায় দীর্ঘদিন মুচমুচে থাকে",
      ],
    };
  }

  if (slug === "spices") {
    return {
      origin: "দেশি ও বাছাইকৃত প্রিমিয়াম মসলা উৎস",
      process: "ভালোভাবে শুকিয়ে ও পরিষ্কার করে সরাসরি প্যাককৃত",
      quality: "কৃত্রিম রঙ, স্টার্চ বা ভেজাল গুঁড়া সম্পূর্ণ মুক্ত",
      storage: "ঘ্রাণ ধরে রাখতে বায়ুরোধী জারে আলো থেকে দূরে রাখুন",
      shelfLife: "প্যাকিং থেকে ১২–১৮ মাস",
      promiseIntro: "অল্প পরিমাণেই রান্নায় আসল ঘ্রাণ ও রঙ আনতে আমরা শুধু খাঁটি ও তাজা মসলা প্যাক করি।",
      promisePoints: [
        "কোনো ইটের গুঁড়া, বাড়তি রঙ বা চালের গুঁড়া মেশানো হয় না",
        "মাংস, বিরিয়ানি, চা ও প্রতিদিনের তরকারির জন্য সেরা মান",
        "প্রতিটি প্যাক ছোট ব্যাচে প্রস্তুত করায় ঘ্রাণ থাকে টাটকা",
        "পরিষ্কার ও আর্দ্রতা-মুক্ত ফুড-গ্রেড প্যাকেজিং",
      ],
    };
  }

  return {
    origin: "শ্রীমঙ্গল ও বাছাইকৃত প্রাকৃতিক ভেষজ উৎস",
    process: "স্বাস্থ্যসম্মতভাবে শুকিয়ে ও আর্দ্রতা-নিয়ন্ত্রিত প্যাকিং",
    quality: "কৃত্রিম ফ্লেভার, রঙ বা প্রিজারভেটিভ মুক্ত",
    storage: "বায়ুরোধী টিন বা কাচের জারে শুষ্ক স্থানে রাখুন",
    shelfLife: "প্যাকিং থেকে ১২–১৮ মাস",
    promiseIntro: "প্রতিদিনের সতেজতা ও সুস্থ জীবনযাপনের জন্য প্রাকৃতিক পাতা ও ভেষজ উপাদান থেকে সরাসরি প্রস্তুত।",
    promisePoints: [
      "আসল ঘ্রাণ ও লিকারের মান বজায় রাখতে বাছাইকৃত উপাদান ব্যবহার",
      "কোনো রাসায়নিক সুগন্ধি বা কৃত্রিম রঙ যোগ করা হয় না",
      "সকাল বা বিকেলের প্রশান্তিকর চায়ের আসরের জন্য দারুণ পছন্দ",
      "সিল-প্যাক করায় দীর্ঘদিন সতেজতা অটুট থাকে",
    ],
  };
}
