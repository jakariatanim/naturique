import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = path.join(DATA_DIR, "naturique.sqlite");
const SCHEMA_PATH = path.join(ROOT, "db", "schema.sql");

// Grounded in Bangladeshi organic market research: Khaas Food, NaturoBD, Organic Online
// 8 balanced categories × 6 authentic single-item products = 48 total
const CATEGORIES = [
  { id: 19, name: "ঘি", slug: "ghee", count: 6, image: "/images/sq/ghee-main.jpg" },
  { id: 15, name: "মধু", slug: "honey", count: 6, image: "/images/sq/honey-main.jpg" },
  { id: 20, name: "তেল", slug: "oil", count: 6, image: "/images/sq/oil-main.jpg" },
  { id: 21, name: "খেজুর", slug: "dates", count: 6, image: "/images/sq/dates-main.jpg" },
  { id: 23, name: "বাদাম", slug: "nuts", count: 6, image: "/images/sq/almonds.jpg" },
  { id: 22, name: "মসলা", slug: "spices", count: 6, image: "/images/sq/turmeric.jpg" },
  { id: 24, name: "চা ও ভেষজ", slug: "herbs", count: 6, image: "/images/sq/tea.jpg" },
  { id: 25, name: "সুপারফুড", slug: "wellness", count: 6, image: "/images/sq/cashews.jpg" },
];

// All HD 1:1 square images (756x756 to 1456x1456 — ZERO blurry 144p thumbnails!)
const SQ_GALLERIES = {
  ghee: ["/images/sq/ghee-main.jpg", "/images/sq/ghee-alt.jpg", "/images/sq/oil-main.jpg"],
  honey: ["/images/sq/honey-main.jpg", "/images/sq/honey-alt.jpg", "/images/sq/ghee-alt.jpg"],
  oil: ["/images/sq/oil-main.jpg", "/images/sq/spices-alt.jpg", "/images/sq/ghee-alt.jpg"],
  dates: ["/images/sq/dates-main.jpg", "/images/sq/dates-alt.jpg"],
  nuts: ["/images/sq/almonds.jpg", "/images/sq/cashews.jpg"],
  spices: ["/images/sq/turmeric.jpg", "/images/sq/spices-main.jpg", "/images/sq/spices-alt.jpg"],
  herbs: ["/images/sq/tea.jpg", "/images/sq/spices-alt.jpg", "/images/sq/spices-main.jpg"],
  wellness: ["/images/sq/cashews.jpg", "/images/sq/almonds.jpg", "/images/sq/spices-main.jpg"],
};

function makeProduct(id, slugCat, name, price, regularPrice, shortDesc, thumb, extraImages = []) {
  const cat = CATEGORIES.find((c) => c.slug === slugCat);
  const onSale = regularPrice > price;
  const discount = onSale ? Math.round(((regularPrice - price) / regularPrice) * 100) : 0;
  const images = Array.from(new Set([thumb, ...extraImages, ...SQ_GALLERIES[slugCat]]));

  return {
    id,
    name,
    slug: `${slugCat}-${id}`,
    price,
    regular_price: regularPrice,
    on_sale: onSale,
    discount_percent: discount,
    categories: [cat.name],
    category_slugs: [cat.slug],
    images,
    thumbnail: thumb,
    rating: 4.8,
    review_count: 16,
    in_stock: true,
    short_description: shortDesc,
    description: `${shortDesc} প্রতিটি ব্যাচ স্বাস্থ্যসম্মত উপায়ে যাচাই করে সিল-প্যাক করা হয় যাতে আসল ঘ্রাণ, রং ও পুষ্টিগুণ অক্ষুণ্ণ থাকে।`,
  };
}

const PRODUCTS = [
  // 1. GHEE (6) — preserves id 1058
  makeProduct(1058, "ghee", "পাবনা ডেইরি বিশুদ্ধ ঘি", 560, 660, "পাবনার খাঁটি গরুর দুধ থেকে ঐতিহ্যবাহী পদ্ধতিতে তৈরি সুগন্ধি গাওয়া ঘি।", "/images/sq/ghee-main.jpg", ["/images/sq/ghee-alt.jpg"]),
  makeProduct(201, "ghee", "দানাদার দেশি গাওয়া ঘি", 680, 750, "বিলোনা পদ্ধতিতে ধীর আঁচে প্রস্তুত দানাদার ও সমৃদ্ধ দেশি গরুর ঘি।", "/images/sq/ghee-alt.jpg", ["/images/sq/ghee-main.jpg"]),
  makeProduct(202, "ghee", "প্রিমিয়াম মালাই ঘি", 720, 720, "খাঁটি দুধের সর থেকে তৈরি মোলায়েম স্বাদ ও মনোমুগ্ধকর ঘ্রাণের মালাই ঘি।", "/images/sq/ghee-main.jpg"),
  makeProduct(203, "ghee", "A2 দেশি গরুর ঘি", 1045, 1150, "বাছাইকৃত দেশি গরুর দুধ থেকে ছোট ব্যাচে প্রস্তুত উচ্চমানের A2 ঘি।", "/images/sq/ghee-alt.jpg"),
  makeProduct(204, "ghee", "সিরাজগঞ্জ স্পেশাল গাওয়া ঘি", 690, 690, "সিরাজগঞ্জের বিশ্বস্ত খামারের দুধ থেকে প্রস্তুত সুগন্ধি ঘি।", "/images/sq/ghee-main.jpg"),
  makeProduct(205, "ghee", "ন্যাচুরিক বাটার ঘি", 620, 680, "ভাত, খিচুড়ি, পোলাও ও হালুয়ার স্বাদ বাড়াতে ঘন টেক্সচারের বিশুদ্ধ ঘি।", "/images/sq/ghee-alt.jpg"),

  // 2. HONEY (6) — Honey Nuts stays strictly INSIDE Honey! preserves id 38
  makeProduct(38, "honey", "সুন্দরবনের খাঁটি কাঁচা মধু", 650, 720, "সুন্দরবনের গভীর প্রান্ত থেকে সংগৃহীত কাঁচা ও অপরিশোধিত প্রাকৃতিক মধু।", "/images/sq/honey-main.jpg", ["/images/sq/honey-alt.jpg"]),
  makeProduct(206, "honey", "সরিষা ফুলের প্রাকৃতিক মধু", 480, 480, "হালকা মিষ্টি ও মোলায়েম ঘ্রাণের খাঁটি সরিষা ফুলের মধু।", "/images/sq/honey-alt.jpg", ["/images/sq/honey-main.jpg"]),
  makeProduct(207, "honey", "কালোজিরা ফুলের মধু", 850, 950, "রোগ প্রতিরোধ ক্ষমতা ও প্রতিদিনের শক্তির জন্য খাঁটি কালোজিরা ফুলের মধু।", "/images/sq/honey-main.jpg"),
  makeProduct(208, "honey", "লিচু ফুলের খাঁটি মধু", 520, 520, "দিনাজপুরের লিচু বাগান থেকে সংগৃহীত সুগন্ধি ও সুস্বাদু মধু।", "/images/sq/honey-alt.jpg"),
  makeProduct(209, "honey", "পাহাড়ি চাকের কাঁচা মধু", 780, 860, "প্রাকৃতিক পাহাড়ি ফুলের নির্যাসসমৃদ্ধ ঘন ও বিশুদ্ধ মধু।", "/images/sq/honey-main.jpg"),
  makeProduct(210, "honey", "হানি নাটস (মধু ও বাদাম)", 890, 980, "খাঁটি কাঁচা মধুতে ভেজানো বাছাইকৃত বাদামের পুষ্টিকর ও জনপ্রিয় মিশ্রণ।", "/images/sq/honey-alt.jpg", ["/images/sq/almonds.jpg", "/images/sq/cashews.jpg"]),

  // 3. OIL (6) — 100% edible cold-pressed cooking oils
  makeProduct(211, "oil", "কাঠের ঘানি ভাঙা সরিষার তেল", 380, 420, "ঝাঁঝালো আসল ঘ্রাণযুক্ত ১০০% খাঁটি কাঠের ঘানি ভাঙা সরিষার তেল।", "/images/sq/oil-main.jpg"),
  makeProduct(212, "oil", "কোল্ড-প্রেসড নারিকেল তেল (খাবার উপযোগী)", 540, 540, "খাঁটি শুকনো নারিকেল থেকে তাপ ছাড়াই প্রস্তুত ভার্জিন নারিকেল তেল।", "/images/sq/oil-main.jpg"),
  makeProduct(213, "oil", "বিশুদ্ধ কালোজিরা তেল", 620, 690, "বাছাইকৃত কালোজিরা বীজ থেকে কোল্ড-প্রেসড পদ্ধতিতে নিষ্কাশিত তেল।", "/images/sq/oil-main.jpg"),
  makeProduct(214, "oil", "এক্সট্রা ভার্জিন অলিভ অয়েল", 750, 820, "স্বাস্থ্যকর রান্না ও সালাদের জন্য উচ্চমানের অলিভ অয়েল।", "/images/sq/oil-main.jpg"),
  makeProduct(215, "oil", "খাঁটি তিলের তেল", 490, 490, "ঐতিহ্যবাহী রান্না ও ভর্তার জন্য হালকা ও সুগন্ধি তিলের তেল।", "/images/sq/oil-main.jpg"),
  makeProduct(216, "oil", "কোল্ড-প্রেসড ফ্ল্যাক্সসিড (তিসি) তেল", 650, 720, "ওমেগা-৩ সমৃদ্ধ বিশুদ্ধ তিসি বীজের তেল — সুস্থ হার্টের জন্য উপযোগী।", "/images/sq/oil-main.jpg"),

  // 4. DATES (6) — strictly SINGLE dates only! preserves id 62
  makeProduct(62, "dates", "অর্গানিক ফ্রেশ কালমি খেজুর", 850, 920, "নরম, মিষ্টি ও রসালো বাছাইকৃত প্রিমিয়াম কালমি খেজুর।", "/images/sq/dates-main.jpg"),
  makeProduct(217, "dates", "প্রিমিয়াম আজওয়া খেজুর", 1180, 1290, "মদিনার ঐতিহ্যবাহী নরম ও পুষ্টিকর প্রিমিয়াম আজওয়া খেজুর।", "/images/sq/dates-alt.jpg"),
  makeProduct(218, "dates", "মেদজুল খেজুর", 1250, 1250, "বড় আকারের ক্যারামেল স্বাদের প্রিমিয়াম মেদজুল খেজুর।", "/images/sq/dates-main.jpg"),
  makeProduct(219, "dates", "সুক্কারি মুফাত্তাল খেজুর", 760, 820, "মুখে দিলেই গলে যাওয়া প্রাকৃতিক মিষ্টতার তাজা সুক্কারি খেজুর।", "/images/sq/dates-alt.jpg"),
  makeProduct(220, "dates", "মরিয়ম প্রিমিয়াম খেজুর", 790, 790, "নরম ও ফাইবারসমৃদ্ধ প্রতিদিনের নাস্তার জন্য আদর্শ মরিয়ম খেজুর।", "/images/sq/dates-main.jpg"),
  makeProduct(221, "dates", "বরই খেজুর (খাঁটি সংগ্রহ)", 350, 390, "প্রাকৃতিকভাবে শুকানো সাশ্রয়ী ও পুষ্টিকর বরই খেজুর।", "/images/sq/dates-alt.jpg"),

  // 5. NUTS (6) — strictly SINGLE nut items only! (NO dates mixed in!)
  makeProduct(222, "nuts", "কাঁচা কাঠবাদাম (আমন্ড)", 340, 380, "প্রোটিন ও ভিটামিন-ই সমৃদ্ধ তাজা ও বাছাইকৃত কাঁচা কাঠবাদাম।", "/images/sq/almonds.jpg"),
  makeProduct(223, "nuts", "প্রিমিয়াম কাজু বাদাম", 390, 440, "বড় দানার তাজা ও মুচমুচে বাছাইকৃত কাঁচা কাজু বাদাম।", "/images/sq/cashews.jpg"),
  makeProduct(224, "nuts", "রোস্টেড কাজু বাদাম", 450, 490, "হালকা রোস্ট করা সুস্বাদু ও নোনতা-মৃদু কাজু বাদাম।", "/images/sq/cashews.jpg"),
  makeProduct(225, "nuts", "পেস্তা বাদাম (পিস্টাচিও)", 740, 790, "প্রিমিয়াম মানের তাজা ও সুস্বাদু পেস্তা বাদাম।", "/images/sq/almonds.jpg"),
  makeProduct(226, "nuts", "আখরোট (ওয়ালনাট)", 460, 510, "মস্তিষ্কের পুষ্টি ও হার্টের যত্নে বাছাইকৃত তাজা আখরোট।", "/images/sq/almonds.jpg"),
  makeProduct(227, "nuts", "গোল্ডেন কিশমিশ", 260, 260, "মিষ্টি ও রসালো প্রাকৃতিক গোল্ডেন কিশমিশ।", "/images/sq/cashews.jpg"),

  // 6. SPICES (6) — single pure whole & ground spices!
  makeProduct(228, "spices", "খাঁটি হলুদ গুঁড়া", 180, 210, "কৃত্রিম রং ও প্রিজারভেটিভ মুক্ত নিজস্ব বাছাইকৃত হলুদের গুঁড়া।", "/images/sq/turmeric.jpg"),
  makeProduct(229, "spices", "খাঁটি মরিচ গুঁড়া", 220, 220, "আসল ঝাল ও প্রাকৃতিক লাল রঙের খাঁটি শুকনো মরিচের গুঁড়া।", "/images/sq/spices-main.jpg"),
  makeProduct(230, "spices", "আস্ত লবঙ্গ", 195, 220, "তীব্র ঘ্রাণযুক্ত বাছাইকৃত প্রিমিয়াম আস্ত লবঙ্গ।", "/images/sq/spices-alt.jpg"),
  makeProduct(231, "spices", "সবুজ এলাচ (আস্ত)", 235, 260, "মিষ্টি ঘ্রাণ ও আসল মানের বাছাইকৃত সবুজ এলাচ।", "/images/sq/spices-alt.jpg"),
  makeProduct(232, "spices", "শ্রীলঙ্কান দারুচিনি", 340, 340, "মিহি সুগন্ধযুক্ত আসল সিলন দারুচিনি কাঠি।", "/images/sq/spices-main.jpg"),
  makeProduct(233, "spices", "জিরা গুঁড়া (খাঁটি)", 240, 270, "সুগন্ধি আস্ত জিরা ভেজে তৈরি খাঁটি ও বিশুদ্ধ জিরা গুঁড়া।", "/images/sq/turmeric.jpg"),

  // 7. HERBS & TEA (6) — preserves id 1271
  makeProduct(1271, "herbs", "প্রিমিয়াম ব্ল্যাক টি", 500, 560, "বাছাই করা উন্নতমানের চা পাতা দিয়ে তৈরি সমৃদ্ধ ঘ্রাণের প্রিমিয়াম চা।", "/images/sq/tea.jpg"),
  makeProduct(234, "herbs", "অর্গানিক গ্রিন টি", 300, 340, "অ্যান্টিঅক্সিডেন্ট সমৃদ্ধ প্রাকৃতিক গ্রিন টি পাতা।", "/images/sq/tea.jpg"),
  makeProduct(235, "herbs", "তুলসী পাতা চা", 225, 225, "সর্দি-কাশি ও প্রতিদিনের সতেজতার জন্য প্রাকৃতিক তুলসী চা।", "/images/sq/tea.jpg"),
  makeProduct(236, "herbs", "অর্গানিক মোরিঙ্গা পাউডার", 350, 390, "সজিনা পাতার পুষ্টিগুণসমৃদ্ধ খাঁটি মোরিঙ্গা গুঁড়া।", "/images/sq/spices-main.jpg"),
  makeProduct(237, "herbs", "অশ্বগন্ধা পাউডার", 320, 320, "মানসিক প্রশান্তি ও শক্তির জন্য বিশুদ্ধ অশ্বগন্ধা গুঁড়া।", "/images/sq/spices-alt.jpg"),
  makeProduct(238, "herbs", "আমলকী পাউডার", 280, 310, "ভিটামিন-সি সমৃদ্ধ প্রাকৃতিক আমলকী গুঁড়া।", "/images/sq/spices-main.jpg"),

  // 8. WELLNESS / SUPERFOOD (6) — single seeds & functional foods
  makeProduct(239, "wellness", "অর্গানিক চিয়া সিড", 220, 260, "ফাইবার ও ওমেগা-৩ সমৃদ্ধ প্রতিদিনের সুপারফুড চিয়া সিড।", "/images/sq/cashews.jpg"),
  makeProduct(240, "wellness", "তোকমা দানা", 120, 120, "শরীর ঠান্ডা রাখা ও হজমে সহায়ক পরিষ্কার তোকমা দানা।", "/images/sq/almonds.jpg"),
  makeProduct(241, "wellness", "খাঁটি ইসবগুলের ভুসি", 250, 290, "প্রাকৃতিক ফাইবারসমৃদ্ধ হজমের জন্য বিশুদ্ধ ইসবগুলের ভুসি।", "/images/sq/cashews.jpg"),
  makeProduct(242, "wellness", "কালোজিরা বীজ", 140, 140, "বাছাইকৃত তাজা ও পরিষ্কার খাঁটি কালোজিরা বীজ।", "/images/sq/spices-main.jpg"),
  makeProduct(243, "wellness", "পাম্পকিন সিড (কুমড়া বীজ)", 260, 295, "জিংক ও প্রোটিনসমৃদ্ধ তাজা কুমড়া বীজ।", "/images/sq/almonds.jpg"),
  makeProduct(244, "wellness", "হিমালয়ান পিঙ্ক সল্ট", 210, 240, "খনিজসমৃদ্ধ প্রাকৃতিক হিমালয়ান গোলাপি লবণ।", "/images/sq/turmeric.jpg"),
];

fs.writeFileSync(
  path.join(DATA_DIR, "categories.json"),
  JSON.stringify(CATEGORIES, null, 2) + "\n",
  "utf-8"
);
fs.writeFileSync(
  path.join(DATA_DIR, "products.json"),
  JSON.stringify(PRODUCTS, null, 2) + "\n",
  "utf-8"
);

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
for (const p of PRODUCTS) {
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
  `Reseeded BD-market catalog: ${db.prepare("SELECT COUNT(*) as c FROM categories").get().c} categories | ${db.prepare("SELECT COUNT(*) as c FROM products").get().c} products`
);
db.close();
