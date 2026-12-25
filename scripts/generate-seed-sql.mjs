import fs from "node:fs";
import path from "node:path";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const OUT_PATH = path.join(ROOT, "db", "seed.sql");

function esc(value) {
  if (value === null || value === undefined) return "''";
  return "'" + String(value).replace(/'/g, "''") + "'";
}

function normImg(src) {
  if (!src) return "/images/Organic-food-1.png";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) {
    return src;
  }
  return "/" + src.replace(/^assets\/images\//, "images/").replace(/^\/+/, "");
}

const lines = [];
lines.push("-- Naturique Cloudflare D1 / SQLite Seed File");
lines.push("-- Generated from data/categories.json, data/products.json, data/config.json");
lines.push("");

const categories = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, "categories.json"), "utf-8")
);
categories.forEach((c, idx) => {
  lines.push(
    `INSERT OR REPLACE INTO categories (id, name, slug, image, sort_order) VALUES (${Number(c.id)}, ${esc(c.name)}, ${esc(c.slug)}, ${esc(normImg(c.image))}, ${idx});`
  );
});

lines.push("");

const products = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, "products.json"), "utf-8")
);
for (const p of products) {
  const thumb = normImg(p.thumbnail);
  const imgs = Array.from(
    new Set((p.images?.length ? p.images : [p.thumbnail]).map(normImg))
  );
  lines.push(
    `INSERT OR IGNORE INTO products (id, name, slug, price, regular_price, on_sale, discount_percent, category_slug, category_name, thumbnail, images_json, rating, review_count, in_stock, short_description, description) VALUES (${Number(p.id)}, ${esc(p.name)}, ${esc(p.slug || p.id)}, ${Number(p.price) || 0}, ${Number(p.regular_price) || Number(p.price) || 0}, ${p.on_sale ? 1 : 0}, ${Number(p.discount_percent) || 0}, ${esc(p.category_slugs?.[0] || "wellness")}, ${esc(p.categories?.[0] || "অর্গানিক")}, ${esc(thumb)}, ${esc(JSON.stringify(imgs))}, ${Number(p.rating) || 0}, ${Number(p.review_count) || 0}, ${p.in_stock ? 1 : 0}, ${esc(p.short_description || "")}, ${esc(p.description || "")});`
  );
}

lines.push("");

const config = JSON.parse(
  fs.readFileSync(path.join(DATA_DIR, "config.json"), "utf-8")
);
const settings = {
  site_name: config.site_name || "Naturique",
  phone: config.phone || "01738625136",
  whatsapp: config.whatsapp || "8801738625136",
  email: config.email || "support@naturique.com.bd",
  address: config.address || "ঢাকা, বাংলাদেশ",
  delivery_inside_dhaka: String(config.delivery_inside_dhaka ?? 80),
  delivery_outside_dhaka: String(config.delivery_outside_dhaka ?? 150),
  free_delivery_threshold: String(config.free_delivery_threshold ?? 2000),
};
for (const [k, v] of Object.entries(settings)) {
  lines.push(
    `INSERT OR REPLACE INTO site_settings (key, value) VALUES (${esc(k)}, ${esc(v)});`
  );
}

fs.writeFileSync(OUT_PATH, lines.join("\n") + "\n", "utf-8");
console.log(`Generated ${OUT_PATH} (${categories.length} categories, ${products.length} products)`);
