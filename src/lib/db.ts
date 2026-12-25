import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { ALL_COUPONS } from "@/lib/coupons";
import type { Category, Product } from "@/types";

const DB_PATH = path.join(
  process.cwd(),
  "data",
  process.env.DATABASE_FILENAME || "naturique.sqlite"
);

const SCHEMA_PATH = path.join(process.cwd(), "db", "schema.sql");

declare global {
  var __naturiqueDb: DatabaseSync | undefined;
}

export function getDb(): DatabaseSync {
  if (!globalThis.__naturiqueDb) {
    const db = new DatabaseSync(DB_PATH);
    db.exec("PRAGMA foreign_keys = ON;");
    db.exec("PRAGMA journal_mode = WAL;");
    if (fs.existsSync(SCHEMA_PATH)) {
      db.exec(fs.readFileSync(SCHEMA_PATH, "utf-8"));
    }
    // Idempotent column migrations for existing databases
    const orderCols = db
      .prepare("PRAGMA table_info(orders)")
      .all() as unknown as { name: string }[];
    const colNames = new Set(orderCols.map((c) => c.name));
    if (!colNames.has("coupon_code")) {
      db.exec("ALTER TABLE orders ADD COLUMN coupon_code TEXT NOT NULL DEFAULT '';");
    }
    if (!colNames.has("discount_amount")) {
      db.exec("ALTER TABLE orders ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0;");
    }
    if (!colNames.has("customer_id")) {
      db.exec("ALTER TABLE orders ADD COLUMN customer_id INTEGER;");
    }
    const adminCols = db
      .prepare("PRAGMA table_info(admin_users)")
      .all() as unknown as { name: string }[];
    const adminColNames = new Set(adminCols.map((c) => c.name));
    if (!adminColNames.has("totp_secret")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN totp_secret TEXT NOT NULL DEFAULT '';");
    }
    if (!adminColNames.has("totp_enabled")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0;");
    }
    if (!adminColNames.has("totp_recovery_codes")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN totp_recovery_codes TEXT NOT NULL DEFAULT '';");
    }
    if (!adminColNames.has("role")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN role TEXT NOT NULL DEFAULT 'owner';");
    }
    if (!adminColNames.has("is_active")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN is_active INTEGER NOT NULL DEFAULT 1;");
    }
    if (!adminColNames.has("avatar_url")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT '';");
    }
    if (!adminColNames.has("bio")) {
      db.exec("ALTER TABLE admin_users ADD COLUMN bio TEXT NOT NULL DEFAULT '';");
    }
    const custCols = db
      .prepare("PRAGMA table_info(customers)")
      .all() as unknown as { name: string }[];
    const custColNames = new Set(custCols.map((c) => c.name));
    if (!custColNames.has("password_hash")) {
      db.exec("ALTER TABLE customers ADD COLUMN password_hash TEXT NOT NULL DEFAULT '';");
    }
    if (!custColNames.has("salt")) {
      db.exec("ALTER TABLE customers ADD COLUMN salt TEXT NOT NULL DEFAULT '';");
    }
    const prodCols = db
      .prepare("PRAGMA table_info(products)")
      .all() as unknown as { name: string }[];
    const prodColNames = new Set(prodCols.map((c) => c.name));
    if (!prodColNames.has("variants_json")) {
      db.exec("ALTER TABLE products ADD COLUMN variants_json TEXT NOT NULL DEFAULT '';");
    }
    if (!prodColNames.has("trust_meta_json")) {
      db.exec("ALTER TABLE products ADD COLUMN trust_meta_json TEXT NOT NULL DEFAULT '';");
    }
    if (!prodColNames.has("cost_price")) {
      db.exec("ALTER TABLE products ADD COLUMN cost_price INTEGER NOT NULL DEFAULT 0;");
    }
    const msgCols = db
      .prepare("PRAGMA table_info(contact_messages)")
      .all() as unknown as { name: string }[];
    const msgColNames = new Set(msgCols.map((c) => c.name));
    if (!msgColNames.has("image_path")) {
      db.exec("ALTER TABLE contact_messages ADD COLUMN image_path TEXT NOT NULL DEFAULT '';");
    }
    // Seed default coupons if table is empty
    const couponCountRow = db
      .prepare("SELECT COUNT(*) as cnt FROM coupons")
      .get() as { cnt: number } | undefined;
    if (!couponCountRow || Number(couponCountRow.cnt) === 0) {
      const insertCoupon = db.prepare(`
        INSERT OR IGNORE INTO coupons (code, title, badge, condition, min_subtotal, type, value, active)
        VALUES (?, ?, ?, ?, ?, ?, ?, 1)
      `);
      for (const c of ALL_COUPONS) {
        insertCoupon.run(
          c.code,
          c.title,
          c.badge,
          c.condition,
          c.minSubtotal,
          c.type,
          c.value
        );
      }
    }
    globalThis.__naturiqueDb = db;
  }
  return globalThis.__naturiqueDb;
}

interface ProductRow {
  id: number;
  name: string;
  slug: string;
  price: number;
  regular_price: number;
  on_sale: number;
  discount_percent: number;
  category_slug: string;
  category_name: string;
  thumbnail: string;
  images_json: string;
  rating: number;
  review_count: number;
  in_stock: number;
  cost_price?: number;
  short_description: string;
  description: string;
  variants_json?: string;
  trust_meta_json?: string;
}

function mapProductRow(row: ProductRow): Product {
  let images: string[] = [row.thumbnail];
  try {
    const parsed = JSON.parse(row.images_json);
    if (Array.isArray(parsed) && parsed.length > 0) images = parsed;
  } catch {
    images = [row.thumbnail];
  }
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    price: row.price,
    regular_price: row.regular_price,
    on_sale: row.on_sale === 1,
    discount_percent: row.discount_percent,
    categories: [row.category_name],
    category_slugs: [row.category_slug],
    images,
    thumbnail: row.thumbnail,
    rating: row.rating,
    review_count: row.review_count,
    in_stock: row.in_stock === 1,
    cost_price: Number(row.cost_price || 0),
    short_description: row.short_description,
    description: row.description,
    variants_json: row.variants_json || "",
    trust_meta_json: row.trust_meta_json || "",
  };
}

export function dbGetProducts(): Product[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM products ORDER BY id DESC")
    .all() as unknown as ProductRow[];
  return rows.map(mapProductRow);
}

export function dbGetProductById(id: number): Product | undefined {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get(id) as unknown as ProductRow | undefined;
  return row ? mapProductRow(row) : undefined;
}

export function dbGetCategories(): Category[] {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT c.id, c.name, c.slug, c.image,
             COUNT(p.id) as count
      FROM categories c
      LEFT JOIN products p ON p.category_slug = c.slug
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `)
    .all() as unknown as Category[];
  return rows.map((row) => ({
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug),
    image: String(row.image),
    count: Number(row.count),
  }));
}

export interface OrderRecord {
  id: number;
  order_code: string;
  customer_name: string;
  phone: string;
  address: string;
  note: string;
  delivery_area: string;
  delivery_charge: number;
  subtotal: number;
  coupon_code: string;
  discount_amount: number;
  total: number;
  status: string;
  created_at: string;
  items: {
    id: number;
    product_id: number;
    product_name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }[];
}

export function dbGetOrders(): OrderRecord[] {
  const db = getDb();
  const orders = db
    .prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 100")
    .all() as unknown as Omit<OrderRecord, "items">[];
  const itemStmt = db.prepare(
    "SELECT id, product_id, product_name, unit_price, quantity, line_total FROM order_items WHERE order_id = ?"
  );
  return orders.map((order) => ({
    id: Number(order.id),
    order_code: String(order.order_code),
    customer_name: String(order.customer_name),
    phone: String(order.phone),
    address: String(order.address),
    note: String(order.note),
    delivery_area: String(order.delivery_area),
    delivery_charge: Number(order.delivery_charge),
    subtotal: Number(order.subtotal),
    coupon_code: String(order.coupon_code || ""),
    discount_amount: Number(order.discount_amount || 0),
    total: Number(order.total),
    status: String(order.status),
    created_at: String(order.created_at),
    items: (itemStmt.all(order.id) as unknown as OrderRecord["items"]).map(
      (item) => ({
        id: Number(item.id),
        product_id: Number(item.product_id),
        product_name: String(item.product_name),
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        line_total: Number(item.line_total),
      })
    ),
  }));
}

export function dbGetSettings(): Record<string, string> {
  const db = getDb();
  const rows = db
    .prepare("SELECT key, value FROM site_settings")
    .all() as unknown as { key: string; value: string }[];
  const map: Record<string, string> = {};
  for (const row of rows) {
    map[row.key] = row.value;
  }
  return map;
}

export interface AdminCustomerRecord {
  id: number;
  name: string;
  phone: string;
  email: string;
  avatar_url: string;
  auth_provider: string;
  created_at: string;
  order_count: number;
  total_spent: number;
  addresses: {
    id: number;
    label: string;
    recipient_name: string;
    phone: string;
    division: string;
    district: string;
    thana: string;
    union_name: string;
    detail_address: string;
  }[];
  recent_orders: {
    order_code: string;
    total: number;
    status: string;
    created_at: string;
  }[];
}

export function dbGetAdminCustomers(): AdminCustomerRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, name, phone, email, avatar_url, auth_provider, created_at FROM customers ORDER BY id DESC LIMIT 200"
    )
    .all() as unknown as Record<string, unknown>[];

  const addrStmt = db.prepare(
    "SELECT id, label, recipient_name, phone, division, district, thana, union_name, detail_address FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC"
  );
  const ordStmt = db.prepare(
    "SELECT order_code, total, status, created_at FROM orders WHERE customer_id = ? OR (? != '' AND phone = ?) ORDER BY id DESC LIMIT 10"
  );

  return rows.map((r) => {
    const id = Number(r.id);
    const phone = String(r.phone || "");
    const addresses = (addrStmt.all(id) as unknown as Record<string, unknown>[]).map((a) => ({
      id: Number(a.id),
      label: String(a.label || ""),
      recipient_name: String(a.recipient_name || ""),
      phone: String(a.phone || ""),
      division: String(a.division || ""),
      district: String(a.district || ""),
      thana: String(a.thana || ""),
      union_name: String(a.union_name || ""),
      detail_address: String(a.detail_address || ""),
    }));
    const recent_orders = (ordStmt.all(id, phone, phone) as unknown as Record<string, unknown>[]).map((o) => ({
      order_code: String(o.order_code || ""),
      total: Number(o.total || 0),
      status: String(o.status || "pending"),
      created_at: String(o.created_at || ""),
    }));
    const total_spent = recent_orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.total, 0);

    return {
      id,
      name: String(r.name || ""),
      phone,
      email: String(r.email || ""),
      avatar_url: String(r.avatar_url || ""),
      auth_provider: String(r.auth_provider || "otp"),
      created_at: String(r.created_at || ""),
      order_count: recent_orders.length,
      total_spent,
      addresses,
      recent_orders,
    };
  });
}

export interface StaffUserRecord {
  id: number;
  email: string;
  name: string;
  role: string;
  is_active: boolean;
  avatar_url: string;
  bio: string;
  created_at: string;
}

export function dbGetStaffUsers(): StaffUserRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT id, email, name, role, is_active, avatar_url, bio, created_at FROM admin_users ORDER BY id ASC"
    )
    .all() as unknown as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    email: String(r.email || ""),
    name: String(r.name || ""),
    role: String(r.role || "owner"),
    is_active: Number(r.is_active ?? 1) === 1,
    avatar_url: String(r.avatar_url || ""),
    bio: String(r.bio || ""),
    created_at: String(r.created_at || ""),
  }));
}

export interface ContactMessageRecord {
  id: number;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  image_path: string;
  status: string;
  created_at: string;
}

export function dbGetContactMessages(): ContactMessageRecord[] {
  const db = getDb();
  // Auto-prune contact messages older than 30 days
  db.prepare(
    "DELETE FROM contact_messages WHERE datetime(created_at) < datetime('now', '-30 days')"
  ).run();
  const rows = db
    .prepare("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 100")
    .all() as unknown as ContactMessageRecord[];
  return rows.map((r) => ({
    id: Number(r.id),
    name: String(r.name),
    phone: String(r.phone),
    email: String(r.email),
    subject: String(r.subject),
    message: String(r.message),
    image_path: String(r.image_path || ""),
    status: String(r.status),
    created_at: String(r.created_at),
  }));
}

export interface ComplaintRecord {
  id: number;
  complaint_code: string;
  name: string;
  phone: string;
  order_code: string;
  category: string;
  details: string;
  image_path: string;
  status: string;
  created_at: string;
}

export function dbGetComplaints(): ComplaintRecord[] {
  const db = getDb();
  // Auto-prune resolved complaints older than 30 days
  db.prepare(
    "DELETE FROM complaints WHERE status = 'resolved' AND datetime(created_at) < datetime('now', '-30 days')"
  ).run();
  const rows = db
    .prepare("SELECT * FROM complaints ORDER BY id DESC LIMIT 100")
    .all() as unknown as ComplaintRecord[];
  return rows.map((r) => ({
    id: Number(r.id),
    complaint_code: String(r.complaint_code),
    name: String(r.name),
    phone: String(r.phone),
    order_code: String(r.order_code),
    category: String(r.category),
    details: String(r.details),
    image_path: String(r.image_path),
    status: String(r.status),
    created_at: String(r.created_at),
  }));
}

export interface ReviewRecord {
  id: number;
  product_id: number | null;
  product_name: string;
  customer_name: string;
  location: string;
  rating: number;
  comment: string;
  image_path: string;
  status: string;
  created_at: string;
}

function mapReviewRow(r: ReviewRecord): ReviewRecord {
  return {
    id: Number(r.id),
    product_id: r.product_id === null || r.product_id === undefined ? null : Number(r.product_id),
    product_name: String(r.product_name || ""),
    customer_name: String(r.customer_name || ""),
    location: String(r.location || ""),
    rating: Number(r.rating || 5),
    comment: String(r.comment || ""),
    image_path: String(r.image_path || ""),
    status: String(r.status || "approved"),
    created_at: String(r.created_at || ""),
  };
}

export function dbGetReviews(): ReviewRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM reviews ORDER BY id DESC LIMIT 200")
    .all() as unknown as ReviewRecord[];
  return rows.map(mapReviewRow);
}

export function dbGetApprovedHomeReviews(limit = 6): ReviewRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM reviews WHERE status = 'approved' ORDER BY id DESC LIMIT ?"
    )
    .all(limit) as unknown as ReviewRecord[];
  return rows.map(mapReviewRow);
}

export function dbGetProductReviews(productId: number): ReviewRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY id DESC LIMIT 50"
    )
    .all(productId) as unknown as ReviewRecord[];
  return rows.map(mapReviewRow);
}

export interface CouponRecord {
  id: number;
  code: string;
  title: string;
  badge: string;
  condition: string;
  min_subtotal: number;
  type: "percent" | "fixed";
  value: number;
  active: boolean;
  created_at: string;
}

export function dbGetCoupons(): CouponRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM coupons ORDER BY id DESC")
    .all() as unknown as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    code: String(r.code || ""),
    title: String(r.title || ""),
    badge: String(r.badge || ""),
    condition: String(r.condition || ""),
    min_subtotal: Number(r.min_subtotal || 0),
    type: r.type === "percent" ? "percent" : "fixed",
    value: Number(r.value || 0),
    active: Number(r.active) === 1,
    created_at: String(r.created_at || ""),
  }));
}

export interface CustomerAddressRecord {
  id: number;
  customer_id: number;
  label: string;
  recipient_name: string;
  phone: string;
  division: string;
  district: string;
  thana: string;
  union_name: string;
  detail_address: string;
  delivery_area: "inside_dhaka" | "outside_dhaka";
  is_default: boolean;
  created_at: string;
}

export function dbGetCustomerAddresses(customerId: number): CustomerAddressRecord[] {
  const db = getDb();
  const rows = db
    .prepare(
      "SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC LIMIT 3"
    )
    .all(Number(customerId)) as unknown as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    customer_id: Number(r.customer_id),
    label: String(r.label || "বাসা"),
    recipient_name: String(r.recipient_name || ""),
    phone: String(r.phone || ""),
    division: String(r.division || ""),
    district: String(r.district || ""),
    thana: String(r.thana || ""),
    union_name: String(r.union_name || ""),
    detail_address: String(r.detail_address || ""),
    delivery_area: r.delivery_area === "outside_dhaka" ? "outside_dhaka" : "inside_dhaka",
    is_default: Number(r.is_default) === 1,
    created_at: String(r.created_at || ""),
  }));
}

export function dbGetCustomerOrders(customerId: number, phone?: string | null): OrderRecord[] {
  const db = getDb();
  let orders: Omit<OrderRecord, "items">[];
  if (phone && phone.trim()) {
    orders = db
      .prepare(
        "SELECT * FROM orders WHERE customer_id = ? OR phone = ? ORDER BY id DESC LIMIT 50"
      )
      .all(Number(customerId), phone.trim()) as unknown as Omit<OrderRecord, "items">[];
  } else {
    orders = db
      .prepare("SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 50")
      .all(Number(customerId)) as unknown as Omit<OrderRecord, "items">[];
  }
  const itemStmt = db.prepare(
    "SELECT id, product_id, product_name, unit_price, quantity, line_total FROM order_items WHERE order_id = ?"
  );
  return orders.map((order) => ({
    id: Number(order.id),
    order_code: String(order.order_code),
    customer_name: String(order.customer_name),
    phone: String(order.phone),
    address: String(order.address),
    note: String(order.note),
    delivery_area: String(order.delivery_area),
    delivery_charge: Number(order.delivery_charge),
    subtotal: Number(order.subtotal),
    coupon_code: String(order.coupon_code || ""),
    discount_amount: Number(order.discount_amount || 0),
    total: Number(order.total),
    status: String(order.status),
    created_at: String(order.created_at),
    items: (itemStmt.all(order.id) as unknown as OrderRecord["items"]).map(
      (item) => ({
        id: Number(item.id),
        product_id: Number(item.product_id),
        product_name: String(item.product_name),
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        line_total: Number(item.line_total),
      })
    ),
  }));
}

export interface SecurityLogRecord {
  id: number;
  event_type: string;
  actor: string;
  details: string;
  created_at: string;
}

export function dbGetSecurityLogs(limit = 20): SecurityLogRecord[] {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM security_logs ORDER BY id DESC LIMIT ?")
    .all(limit) as unknown as Record<string, unknown>[];
  return rows.map((r) => ({
    id: Number(r.id),
    event_type: String(r.event_type || ""),
    actor: String(r.actor || ""),
    details: String(r.details || ""),
    created_at: String(r.created_at || ""),
  }));
}
