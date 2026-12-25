"use server";

import { getDb } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import {
  checkRateLimit,
  clearRateLimit,
  isHoneypotTriggered,
  recordFailedAttempt,
} from "@/lib/security";

export interface TrackedOrderItem {
  id: number;
  product_name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface TrackedOrder {
  order_code: string;
  customer_name: string;
  phone: string;
  address: string;
  delivery_area: string;
  delivery_charge: number;
  subtotal: number;
  coupon_code: string;
  discount_amount: number;
  total: number;
  status: string;
  created_at: string;
  items: TrackedOrderItem[];
}

export async function trackOrderAction(
  rawOrderCode: string,
  rawPhone: string,
  honeypot?: string
): Promise<{ ok: boolean; error?: string; order?: TrackedOrder }> {
  if (isHoneypotTriggered(honeypot)) {
    return { ok: false, error: "অনুরোধটি যাচাই করা যায়নি" };
  }

  const orderCode = String(rawOrderCode || "").trim().toUpperCase();
  const phone = normalizeBdPhone(rawPhone);

  if (!orderCode || orderCode.length < 6) {
    return { ok: false, error: "সঠিক অর্ডার কোড দিন (যেমন: NTQ-123456)" };
  }
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return { ok: false, error: "অর্ডার করার সময় ব্যবহৃত ১১ ডিজিটের মোবাইল নম্বর দিন" };
  }

  const rateKey = `track_order:${orderCode}`;
  const rate = await checkRateLimit(rateKey, 10, 15);
  if (!rate.allowed) {
    return {
      ok: false,
      error: `অতিরিক্ত চেষ্টার কারণে ${rate.remainingMinutes} মিনিট পর আবার চেষ্টা করুন`,
    };
  }

  const db = getDb();
  const row = await db
    .prepare(
      "SELECT * FROM orders WHERE UPPER(order_code) = ? ORDER BY id DESC LIMIT 1"
    )
    .get<Record<string, unknown>>(orderCode);

  if (!row) {
    await recordFailedAttempt(rateKey, 10, 15);
    return { ok: false, error: "এই অর্ডার কোডটি খুঁজে পাওয়া যায়নি" };
  }

  const storedPhone = normalizeBdPhone(String(row.phone || ""));
  if (storedPhone !== phone) {
    await recordFailedAttempt(rateKey, 10, 15);
    return {
      ok: false,
      error: "অর্ডার কোড ও মোবাইল নম্বর মিলেনি। অনুগ্রহ করে আবার যাচাই করুন",
    };
  }
  await clearRateLimit(rateKey);

  const items = await db
    .prepare(
      "SELECT id, product_name, unit_price, quantity, line_total FROM order_items WHERE order_id = ? ORDER BY id ASC"
    )
    .all<TrackedOrderItem>(Number(row.id));

  return {
    ok: true,
    order: {
      order_code: String(row.order_code || ""),
      customer_name: String(row.customer_name || ""),
      phone: String(row.phone || ""),
      address: String(row.address || ""),
      delivery_area: String(row.delivery_area || ""),
      delivery_charge: Number(row.delivery_charge || 0),
      subtotal: Number(row.subtotal || 0),
      coupon_code: String(row.coupon_code || ""),
      discount_amount: Number(row.discount_amount || 0),
      total: Number(row.total || 0),
      status: String(row.status || "pending"),
      created_at: String(row.created_at || ""),
      items: items.map((i) => ({
        id: Number(i.id),
        product_name: String(i.product_name || ""),
        unit_price: Number(i.unit_price || 0),
        quantity: Number(i.quantity || 1),
        line_total: Number(i.line_total || 0),
      })),
    },
  };
}
