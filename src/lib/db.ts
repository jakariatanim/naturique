import { env } from "cloudflare:workers";
import type { Category, Product } from "@/types";

export interface DbStatement {
  get<T = Record<string, unknown>>(...params: unknown[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(...params: unknown[]): Promise<T[]>;
  run(...params: unknown[]): Promise<{ changes: number; lastInsertRowid: number }>;
}

export interface DbClient {
  prepare(sql: string): DbStatement;
  exec(sql: string): Promise<void>;
}

function getD1() {
  if (!env?.DB) {
    throw new Error("Cloudflare D1 binding `DB` is not configured.");
  }
  return env.DB;
}

export function getDb(): DbClient {
  const d1 = getD1();
  return {
    prepare(sql: string): DbStatement {
      return {
        async get<T = Record<string, unknown>>(
          ...params: unknown[]
        ): Promise<T | undefined> {
          const row = await d1.prepare(sql).bind(...params).first<T>();
          return row ?? undefined;
        },
        async all<T = Record<string, unknown>>(
          ...params: unknown[]
        ): Promise<T[]> {
          const result = await d1.prepare(sql).bind(...params).all<T>();
          return (result.results || []) as T[];
        },
        async run(
          ...params: unknown[]
        ): Promise<{ changes: number; lastInsertRowid: number }> {
          const result = await d1.prepare(sql).bind(...params).run();
          return {
            changes: Number(result.meta?.changes ?? 0),
            lastInsertRowid: Number(result.meta?.last_row_id ?? 0),
          };
        },
      };
    },
    async exec(sql: string): Promise<void> {
      await d1.exec(sql);
    },
  };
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
    id: Number(row.id),
    name: String(row.name),
    slug: String(row.slug),
    price: Number(row.price),
    regular_price: Number(row.regular_price),
    on_sale: Number(row.on_sale) === 1,
    discount_percent: Number(row.discount_percent),
    categories: [String(row.category_name)],
    category_slugs: [String(row.category_slug)],
    images,
    thumbnail: String(row.thumbnail),
    rating: Number(row.rating),
    review_count: Number(row.review_count),
    in_stock: Number(row.in_stock) === 1,
    cost_price: Number(row.cost_price || 0),
    short_description: String(row.short_description || ""),
    description: String(row.description || ""),
    variants_json: String(row.variants_json || ""),
    trust_meta_json: String(row.trust_meta_json || ""),
  };
}

export async function dbGetProducts(): Promise<Product[]> {
  const db = getDb();
  const rows = await db
    .prepare("SELECT * FROM products ORDER BY id DESC")
    .all<ProductRow>();
  return rows.map(mapProductRow);
}

export async function dbGetProductById(id: number): Promise<Product | undefined> {
  const db = getDb();
  const row = await db
    .prepare("SELECT * FROM products WHERE id = ?")
    .get<ProductRow>(id);
  return row ? mapProductRow(row) : undefined;
}

export async function dbGetCategories(): Promise<Category[]> {
  const db = getDb();
  const rows = await db
    .prepare(`
      SELECT c.id, c.name, c.slug, c.image,
             COUNT(p.id) as count
      FROM categories c
      LEFT JOIN products p ON p.category_slug = c.slug
      GROUP BY c.id
      ORDER BY c.sort_order ASC, c.id ASC
    `)
    .all<Category>();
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

export async function dbGetOrders(): Promise<OrderRecord[]> {
  const db = getDb();
  const orders = await db
    .prepare("SELECT * FROM orders ORDER BY id DESC LIMIT 100")
    .all<Omit<OrderRecord, "items">>();
  const itemStmt = db.prepare(
    "SELECT id, product_id, product_name, unit_price, quantity, line_total FROM order_items WHERE order_id = ?"
  );
  const results: OrderRecord[] = [];
  for (const order of orders) {
    const items = await itemStmt.all<OrderRecord["items"][number]>(order.id);
    results.push({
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
      items: items.map((item) => ({
        id: Number(item.id),
        product_id: Number(item.product_id),
        product_name: String(item.product_name),
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        line_total: Number(item.line_total),
      })),
    });
  }
  return results;
}

export async function dbGetSettings(): Promise<Record<string, string>> {
  const db = getDb();
  const rows = await db
    .prepare("SELECT key, value FROM site_settings")
    .all<{ key: string; value: string }>();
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

export async function dbGetAdminCustomers(): Promise<AdminCustomerRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare(
      "SELECT id, name, phone, email, avatar_url, auth_provider, created_at FROM customers ORDER BY id DESC LIMIT 200"
    )
    .all<Record<string, unknown>>();

  const addrStmt = db.prepare(
    "SELECT id, label, recipient_name, phone, division, district, thana, union_name, detail_address FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC"
  );
  const ordStmt = db.prepare(
    "SELECT order_code, total, status, created_at FROM orders WHERE customer_id = ? OR (? != '' AND phone = ?) ORDER BY id DESC LIMIT 10"
  );

  const results: AdminCustomerRecord[] = [];
  for (const r of rows) {
    const id = Number(r.id);
    const phone = String(r.phone || "");
    const rawAddresses = await addrStmt.all<Record<string, unknown>>(id);
    const rawOrders = await ordStmt.all<Record<string, unknown>>(id, phone, phone);
    const addresses = rawAddresses.map((a) => ({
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
    const recent_orders = rawOrders.map((o) => ({
      order_code: String(o.order_code || ""),
      total: Number(o.total || 0),
      status: String(o.status || "pending"),
      created_at: String(o.created_at || ""),
    }));
    const total_spent = recent_orders
      .filter((o) => o.status !== "cancelled")
      .reduce((sum, o) => sum + o.total, 0);

    results.push({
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
    });
  }
  return results;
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

export async function dbGetStaffUsers(): Promise<StaffUserRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare(
      "SELECT id, email, name, role, is_active, avatar_url, bio, created_at FROM admin_users ORDER BY id ASC"
    )
    .all<Record<string, unknown>>();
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

export async function dbGetContactMessages(): Promise<ContactMessageRecord[]> {
  const db = getDb();
  await db
    .prepare(
      "DELETE FROM contact_messages WHERE datetime(created_at) < datetime('now', '-30 days')"
    )
    .run();
  const rows = await db
    .prepare("SELECT * FROM contact_messages ORDER BY id DESC LIMIT 100")
    .all<ContactMessageRecord>();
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

export async function dbGetComplaints(): Promise<ComplaintRecord[]> {
  const db = getDb();
  await db
    .prepare(
      "DELETE FROM complaints WHERE status = 'resolved' AND datetime(created_at) < datetime('now', '-30 days')"
    )
    .run();
  const rows = await db
    .prepare("SELECT * FROM complaints ORDER BY id DESC LIMIT 100")
    .all<ComplaintRecord>();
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
    product_id:
      r.product_id === null || r.product_id === undefined
        ? null
        : Number(r.product_id),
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

export async function dbGetReviews(): Promise<ReviewRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare("SELECT * FROM reviews ORDER BY id DESC LIMIT 200")
    .all<ReviewRecord>();
  return rows.map(mapReviewRow);
}

export async function dbGetApprovedHomeReviews(limit = 6): Promise<ReviewRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare(
      "SELECT * FROM reviews WHERE status = 'approved' ORDER BY id DESC LIMIT ?"
    )
    .all<ReviewRecord>(limit);
  return rows.map(mapReviewRow);
}

export async function dbGetProductReviews(productId: number): Promise<ReviewRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare(
      "SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY id DESC LIMIT 50"
    )
    .all<ReviewRecord>(productId);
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

export async function dbGetCoupons(): Promise<CouponRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare("SELECT * FROM coupons ORDER BY id DESC")
    .all<Record<string, unknown>>();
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

export async function dbGetActiveCoupons(): Promise<
  {
    code: string;
    title: string;
    badge: string;
    condition: string;
    minSubtotal: number;
    type: "percent" | "fixed";
    value: number;
  }[]
> {
  const all = await dbGetCoupons();
  return all
    .filter((c) => c.active)
    .map((c) => ({
      code: c.code,
      title: c.title,
      badge: c.badge,
      condition: c.condition,
      minSubtotal: c.min_subtotal,
      type: c.type,
      value: c.value,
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

export async function dbGetCustomerAddresses(
  customerId: number
): Promise<CustomerAddressRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare(
      "SELECT * FROM customer_addresses WHERE customer_id = ? ORDER BY is_default DESC, id DESC LIMIT 3"
    )
    .all<Record<string, unknown>>(Number(customerId));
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
    delivery_area:
      r.delivery_area === "outside_dhaka" ? "outside_dhaka" : "inside_dhaka",
    is_default: Number(r.is_default) === 1,
    created_at: String(r.created_at || ""),
  }));
}

export async function dbGetCustomerOrders(
  customerId: number,
  phone?: string | null
): Promise<OrderRecord[]> {
  const db = getDb();
  const orders =
    phone && phone.trim()
      ? await db
          .prepare(
            "SELECT * FROM orders WHERE customer_id = ? OR phone = ? ORDER BY id DESC LIMIT 50"
          )
          .all<Omit<OrderRecord, "items">>(Number(customerId), phone.trim())
      : await db
          .prepare(
            "SELECT * FROM orders WHERE customer_id = ? ORDER BY id DESC LIMIT 50"
          )
          .all<Omit<OrderRecord, "items">>(Number(customerId));

  const itemStmt = db.prepare(
    "SELECT id, product_id, product_name, unit_price, quantity, line_total FROM order_items WHERE order_id = ?"
  );
  const results: OrderRecord[] = [];
  for (const order of orders) {
    const items = await itemStmt.all<OrderRecord["items"][number]>(order.id);
    results.push({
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
      items: items.map((item) => ({
        id: Number(item.id),
        product_id: Number(item.product_id),
        product_name: String(item.product_name),
        unit_price: Number(item.unit_price),
        quantity: Number(item.quantity),
        line_total: Number(item.line_total),
      })),
    });
  }
  return results;
}

export interface SecurityLogRecord {
  id: number;
  event_type: string;
  actor: string;
  details: string;
  created_at: string;
}

export async function dbGetSecurityLogs(limit = 20): Promise<SecurityLogRecord[]> {
  const db = getDb();
  const rows = await db
    .prepare("SELECT * FROM security_logs ORDER BY id DESC LIMIT ?")
    .all<Record<string, unknown>>(limit);
  return rows.map((r) => ({
    id: Number(r.id),
    event_type: String(r.event_type || ""),
    actor: String(r.actor || ""),
    details: String(r.details || ""),
    created_at: String(r.created_at || ""),
  }));
}
