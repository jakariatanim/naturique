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

const TARGET_PER_PRODUCT = 2;
const BAD_TITLE_RE = /\b(logo|icon|diagram|chart|map|poster|flyer|infographic|label|nutrition|wikipedia|flag|stamp|menu|brochure|screenshot|illustration|drawing|painting|cartoon|vector|svg|watermark|ad|banner|badge|graph|table|plan|blueprint|patent|book|cover|magazine|newspaper|coin|bill|coat_of_arms|signature|scan|page|pdf|ogg|webm|audio|video)\b/i;

const EXTRA_SOURCES = {
  "honey-38": { wiki: ["Honey", "Honey_in_jars", "Raw_honey"], unsplash: ["raw honey jar", "honey dipper"] },
  "honey-206": { wiki: ["Honey_in_jars", "Honey", "Dark_honey"], unsplash: ["dark honey jar", "organic honey"] },
  "honey-207": { wiki: ["Honey", "Honey_spoons", "Honey_in_jars"], unsplash: ["golden honey jar", "honey spoon"] },
  "honey-208": { wiki: ["Honey", "Honey_in_jars", "Beekeeping"], unsplash: ["creamed honey", "honey glass jar"] },
  "honey-209": { wiki: ["Honeycomb", "Honeycombs", "Beeswax"], unsplash: ["honeycomb raw", "fresh honeycomb"] },
  "honey-210": { wiki: ["Honey", "Nuts", "Mixed_nuts"], unsplash: ["honey nuts jar", "almonds honey jar"] },

  "oil-213": { wiki: ["Nigella_sativa", "Vegetable_oils", "Essential_oils"], unsplash: ["black seed oil bottle", "amber oil bottle"] },
  "oil-214": { wiki: ["Olive_oil", "Olive_oil_bottles", "Extra_virgin_olive_oil"], unsplash: ["olive oil bottle", "extra virgin olive oil"] },
  "oil-215": { wiki: ["Sesame_oil", "Sesame_seeds", "Vegetable_oils"], unsplash: ["sesame oil bottle", "sesame oil bowl"] },

  "dates-62": { wiki: ["Dates_(fruit)", "Phoenix_dactylifera", "Dried_dates"], unsplash: ["fresh dates fruit", "dates bowl"] },
  "dates-217": { wiki: ["Dried_dates", "Dates_(fruit)", "Ajwa_dates"], unsplash: ["ajwa dates", "dark dates fruit"] },
  "dates-218": { wiki: ["Medjool_dates", "Dates_(fruit)", "Dried_dates"], unsplash: ["medjool dates", "jumbo dates"] },
  "dates-219": { wiki: ["Dates_(fruit)", "Dried_dates", "Saudi_Arabian_dates"], unsplash: ["sweet dates fruit", "golden dates"] },
  "dates-220": { wiki: ["Dried_dates", "Dates_(fruit)", "Date_harvest"], unsplash: ["dried dates plate", "palm dates"] },

  "nuts-222": { wiki: ["Almonds", "Almond_kernels", "Prunus_dulcis"], unsplash: ["raw almonds bowl", "almonds closeup"] },
  "nuts-223": { wiki: ["Cashew_nuts", "Cashew", "Anacardium_occidentale"], unsplash: ["cashew nuts bowl", "raw cashews"] },
  "nuts-225": { wiki: ["Walnuts", "Walnut_kernels", "Juglans_regia"], unsplash: ["walnuts bowl", "walnut kernels"] },
  "nuts-226": { wiki: ["Raisins", "Sultanas", "Dried_grapes"], unsplash: ["golden raisins", "raisins bowl"] },

  "spices-228": { wiki: ["Turmeric", "Turmeric_powder", "Curcuma_longa"], unsplash: ["turmeric powder bowl", "turmeric spice"] },
  "spices-229": { wiki: ["Chili_powder", "Paprika", "Cayenne_pepper"], unsplash: ["red chili powder", "paprika powder"] },
  "spices-230": { wiki: ["Cloves", "Syzygium_aromaticum"], unsplash: ["whole cloves spice", "cloves bowl"] },
  "spices-231": { wiki: ["Cardamom", "Elettaria_cardamomum", "Green_cardamom"], unsplash: ["green cardamom pods", "cardamom spice"] },
  "spices-232": { wiki: ["Cinnamon_sticks", "Cinnamon", "Cinnamomum_verum"], unsplash: ["cinnamon sticks", "ceylon cinnamon"] },
  "spices-233": { wiki: ["Cumin", "Cuminum_cyminum", "Cumin_seeds"], unsplash: ["cumin powder", "cumin seeds"] },

  "herbs-234": { wiki: ["Green_tea", "Loose_leaf_green_tea", "Green_tea_leaves"], unsplash: ["green tea leaves", "green tea cup"] },
  "herbs-235": { wiki: ["Ocimum_tenuiflorum", "Herbal_tea", "Tulsi"], unsplash: ["herbal tea cup", "basil tea"] },
  "herbs-236": { wiki: ["Moringa_oleifera", "Matcha", "Green_powders"], unsplash: ["moringa powder", "matcha powder bowl"] },

  "wellness-239": { wiki: ["Chia_seeds", "Salvia_hispanica"], unsplash: ["chia seeds bowl", "chia seeds"] },
  "wellness-240": { wiki: ["Pumpkin_seeds", "Pepitas"], unsplash: ["pumpkin seeds bowl", "pepitas seeds"] },
  "wellness-241": { wiki: ["Plantago_ovata", "Oat_bran", "Psyllium"], unsplash: ["psyllium husk", "oat bran bowl"] },
  "wellness-242": { wiki: ["Nigella_sativa", "Black_cumin"], unsplash: ["black cumin seeds", "nigella seeds"] },
  "wellness-244": { wiki: ["Himalayan_salt", "Pink_salt", "Salt_crystals"], unsplash: ["himalayan pink salt", "pink salt bowl"] },
  "wellness-245": { wiki: ["Jaggery", "Palm_sugar", "Brown_sugar"], unsplash: ["jaggery blocks", "palm sugar"] },
};

const usedUrls = new Set();
const usedHashes = new Set();
const cache = new Map();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Pre-hash all existing images in public/images/catalog so ZERO duplicates can ever happen
for (const file of fs.readdirSync(OUT_IMG_DIR)) {
  const full = path.join(OUT_IMG_DIR, file);
  if (fs.statSync(full).isFile()) {
    const h = crypto.createHash("sha256").update(fs.readFileSync(full)).digest("hex");
    usedHashes.add(h);
  }
}

async function fetchWikiCat(catName) {
  const key = `wiki:${catName}`;
  if (cache.has(key)) return cache.get(key);
  const out = [];
  try {
    await sleep(160);
    const url = `https://commons.wikimedia.org/w/api.php?action=query&generator=categorymembers&gcmtitle=Category:${encodeURIComponent(catName)}&gcmtype=file&gcmlimit=45&prop=imageinfo&iiprop=url|size|mime&iiurlwidth=1200&format=json`;
    const res = await fetch(url, {
      headers: { "User-Agent": "NaturiqueCatalog/1.0 (https://naturique.com.bd; dev@naturique.com.bd)" },
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      const data = await res.json();
      for (const p of Object.values(data.query?.pages || {})) {
        const info = p.imageinfo?.[0];
        if (!info) continue;
        const mime = info.mime || "";
        if (!/^image\/(jpeg|png|webp)$/.test(mime)) continue;
        if (info.width < 500 || info.height < 500) continue;
        const ratio = Math.max(info.width / info.height, info.height / info.width);
        if (ratio > 2.2) continue;
        if (p.title && BAD_TITLE_RE.test(p.title)) continue;
        const dlUrl = info.thumburl || info.url;
        if (dlUrl) out.push({ url: dlUrl, title: p.title || "", src: "wikimedia" });
      }
    }
  } catch {
    // ignore
  }
  cache.set(key, out);
  return out;
}

async function fetchUnsplash(query) {
  const key = `uns:${query}`;
  if (cache.has(key)) return cache.get(key);
  const out = [];
  try {
    await sleep(220);
    const url = `https://unsplash.com/napi/search/photos?query=${encodeURIComponent(query)}&per_page=15`;
    const res = await fetch(url, {
      headers: { "User-Agent": "NaturiqueCatalog/1.0 (https://naturique.com.bd; dev@naturique.com.bd)" },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) {
      cache.set(key, out);
      return out;
    }
    const text = await res.text();
    if (!text.trim().startsWith("{")) {
      cache.set(key, out);
      return out;
    }
    const data = JSON.parse(text);
    for (const item of data.results || []) {
      if (item.premium) continue;
      const u = item.urls?.regular || item.urls?.small;
      if (!u || !u.includes("images.unsplash.com")) continue;
      if (item.width && item.height) {
        const ratio = Math.max(item.width / item.height, item.height / item.width);
        if (ratio > 2.2) continue;
      }
      out.push({ url: u, title: item.alt_description || "", src: "unsplash" });
    }
  } catch {
    // ignore
  }
  cache.set(key, out);
  return out;
}

async function downloadAndCrop(cand, outPath) {
  if (usedUrls.has(cand.url)) return false;
  usedUrls.add(cand.url);
  try {
    const res = await fetch(cand.url, {
      headers: {
        "User-Agent": "NaturiqueCatalog/1.0 (https://naturique.com.bd; dev@naturique.com.bd)",
        Accept: "image/*",
      },
      redirect: "follow",
      signal: AbortSignal.timeout(14000),
    });
    if (!res.ok) return false;
    const ctype = res.headers.get("content-type") || "";
    if (!ctype.startsWith("image/") || ctype.includes("svg") || ctype.includes("gif")) return false;
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length < 15000) return false;

    const rawHash = crypto.createHash("sha256").update(buf).digest("hex");
    if (usedHashes.has(rawHash)) return false;

    const meta = await sharp(buf).metadata();
    if (!meta.width || !meta.height) return false;
    if (meta.width < 450 || meta.height < 450) return false;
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
  const products = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "products.json"), "utf-8"));
  const categories = JSON.parse(fs.readFileSync(path.join(DATA_DIR, "categories.json"), "utf-8"));
  let added = 0;

  for (let i = 0; i < products.length; i++) {
    const p = products[i];
    // Keep only existing valid files
    p.images = (p.images || []).filter((rel) => {
      const full = path.join(ROOT, "public", rel.replace(/^\/+/, ""));
      return fs.existsSync(full) && fs.statSync(full).size > 5000;
    });

    if (p.images.length >= TARGET_PER_PRODUCT) {
      p.thumbnail = p.images[0];
      continue;
    }

    const src = EXTRA_SOURCES[p.slug] || { wiki: [], unsplash: [] };
    const candidates = [];

    // Try Unsplash first for super clean editorial food photography
    for (const q of src.unsplash) {
      const r = await fetchUnsplash(q);
      candidates.push(...r);
    }
    // Then Wikimedia categories
    for (const c of src.wiki) {
      const r = await fetchWikiCat(c);
      candidates.push(...r);
    }

    for (const cand of candidates) {
      if (p.images.length >= TARGET_PER_PRODUCT) break;
      const idx = p.images.length + 1;
      const fileName = `${p.slug}-${idx}.jpg`;
      const absPath = path.join(OUT_IMG_DIR, fileName);
      const ok = await downloadAndCrop(cand, absPath);
      if (ok) {
        p.images.push(`/images/catalog/${fileName}`);
        added++;
      }
    }

    if (p.images.length > 0) {
      p.thumbnail = p.images[0];
    }

    console.log(
      `[${String(i + 1).padStart(2, "0")}/${products.length}] ${p.slug.padEnd(14)} -> ${p.images.length}/${TARGET_PER_PRODUCT} images | ${p.name}`
    );
  }

  fs.writeFileSync(path.join(DATA_DIR, "products.json"), JSON.stringify(products, null, 2) + "\n", "utf-8");

  // Sync SQLite
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf-8"));
  db.exec("DELETE FROM products;");
  db.exec("DELETE FROM categories;");

  const insCat = db.prepare(
    "INSERT INTO categories (id, name, slug, image, sort_order) VALUES (?, ?, ?, ?, ?)"
  );
  categories.forEach((c, idx) => insCat.run(c.id, c.name, c.slug, c.image, idx));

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
  db.close();

  const stillShort = products.filter((p) => p.images.length < TARGET_PER_PRODUCT);
  console.log(`\nAdded ${added} new unique 800x800 images.`);
  console.log(`Products with < ${TARGET_PER_PRODUCT} images: ${stillShort.length}`);
  if (stillShort.length > 0) {
    for (const s of stillShort) {
      console.log(`  - ${s.slug}: ${s.images.length}/${TARGET_PER_PRODUCT} (${s.name})`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
