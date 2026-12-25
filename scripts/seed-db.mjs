import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, "data");
const DB_PATH = process.env.DATABASE_PATH
  ? path.resolve(ROOT, process.env.DATABASE_PATH)
  : path.join(DATA_DIR, "naturique.sqlite");
const SCHEMA_PATH = path.join(ROOT, "db", "schema.sql");

function normalizeImagePath(src) {
  if (!src) return "/images/Organic-food-1.png";
  if (src.startsWith("http://") || src.startsWith("https://") || src.startsWith("/")) {
    return src;
  }
  return "/" + src.replace(/^assets\/images\//, "images/").replace(/^\/+/, "");
}

function hashPassword(password, salt) {
  return crypto.scryptSync(password, salt, 64).toString("hex");
}

function main() {
  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(fs.readFileSync(SCHEMA_PATH, "utf-8"));

  // Seed Categories
  const categories = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "categories.json"), "utf-8")
  );
  const insertCat = db.prepare(`
    INSERT INTO categories (id, name, slug, image, sort_order)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(id) DO UPDATE SET
      name = excluded.name,
      slug = excluded.slug,
      image = excluded.image,
      sort_order = excluded.sort_order
  `);
  categories.forEach((cat, idx) => {
    insertCat.run(cat.id, cat.name, cat.slug, normalizeImagePath(cat.image), idx);
  });

  // Seed Products
  const products = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "products.json"), "utf-8")
  );
  const insertProduct = db.prepare(`
    INSERT INTO products (
      id, name, slug, price, regular_price, on_sale, discount_percent,
      category_slug, category_name, thumbnail, images_json,
      rating, review_count, in_stock, short_description, description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `);
  for (const p of products) {
    const thumb = normalizeImagePath(p.thumbnail);
    const images = Array.from(
      new Set((p.images?.length ? p.images : [p.thumbnail]).map(normalizeImagePath))
    );
    insertProduct.run(
      p.id,
      p.name,
      p.slug || String(p.id),
      Number(p.price) || 0,
      Number(p.regular_price) || Number(p.price) || 0,
      p.on_sale ? 1 : 0,
      Number(p.discount_percent) || 0,
      p.category_slugs?.[0] || "wellness",
      p.categories?.[0] || "অর্গানিক",
      thumb,
      JSON.stringify(images),
      Number(p.rating) || 0,
      Number(p.review_count) || 0,
      p.in_stock ? 1 : 0,
      p.short_description || "",
      p.description || ""
    );
  }

  // Seed Site Settings
  const config = JSON.parse(
    fs.readFileSync(path.join(DATA_DIR, "config.json"), "utf-8")
  );
  const insertSetting = db.prepare(`
    INSERT INTO site_settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `);
  const settingsMap = {
    site_name: config.site_name || "Naturique",
    phone: config.phone || "01738625136",
    whatsapp: config.whatsapp || "8801738625136",
    email: config.email || "support@naturique.com.bd",
    address: config.address || "ঢাকা, বাংলাদেশ",
    delivery_inside_dhaka: String(config.delivery_inside_dhaka ?? 80),
    delivery_outside_dhaka: String(config.delivery_outside_dhaka ?? 150),
    free_delivery_threshold: String(config.free_delivery_threshold ?? 2000),
  };
  for (const [k, v] of Object.entries(settingsMap)) {
    insertSetting.run(k, v);
  }

  // Seed Admin User from env (never hardcode secrets in repo)
  const adminEmail = (process.env.ADMIN_EMAIL || "admin@naturique.local").toLowerCase();
  const existingAdmin = db
    .prepare("SELECT id FROM admin_users WHERE email = ?")
    .get(adminEmail);

  if (!existingAdmin) {
    const adminPassword = process.env.ADMIN_PASSWORD;
    if (!adminPassword) {
      console.log(
        "Skipped admin creation: set ADMIN_PASSWORD env var to create initial admin user."
      );
    } else {
      const salt = crypto.randomBytes(16).toString("hex");
      const hash = hashPassword(adminPassword, salt);
      db.prepare(
        "INSERT INTO admin_users (email, name, password_hash, salt) VALUES (?, ?, ?, ?)"
      ).run(adminEmail, "Naturique Admin", hash, salt);
      console.log(`Created admin user: ${adminEmail}`);
    }
  } else {
    console.log(`Admin user already exists: ${adminEmail}`);
  }

  const catCount = db.prepare("SELECT COUNT(*) as c FROM categories").get().c;
  const prodCount = db.prepare("SELECT COUNT(*) as c FROM products").get().c;
  console.log(`SQLite ready at ${DB_PATH}`);
  console.log(`Categories: ${catCount} | Products: ${prodCount}`);
  db.close();
}

main();
