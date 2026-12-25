"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { getCurrentCustomer } from "@/lib/customer-auth";
import { serverHasPermission } from "@/lib/permissions-server";
import { dbGetActiveCoupons, dbGetSettings, getDb } from "@/lib/db";
import {
  isHoneypotTriggered,
  sanitizeText,
  verifyTurnstileToken,
} from "@/lib/security";
import {
  COMBO_THUMBNAIL,
  CUSTOM_COMBO_IDS,
  type ComboComponentInput,
  computeCustomComboDiscountAmount,
  computeReadyComboPricing,
  getReadyComboById,
  mergeReadyCombos,
} from "@/lib/combos";
import { FREE_DELIVERY_THRESHOLD, evaluateCouponFromList } from "@/lib/coupons";
import { normalizeBdPhone } from "@/lib/format";
import { getProductVariants } from "@/lib/variants";
import type { DeliveryArea, PlacedOrder } from "@/context/CartContext";
import type { Product } from "@/types";

interface CreateOrderInput {
  customerName: string;
  phone: string;
  address: string;
  note?: string;
  deliveryArea: DeliveryArea;
  couponCode?: string;
  honeypot?: string;
  turnstileToken?: string;
  items: {
    productId: number;
    quantity: number;
    variantLabel?: string;
    comboItems?: ComboComponentInput[];
  }[];
}

export interface CreateOrderResult {
  ok: boolean;
  error?: string;
  order?: PlacedOrder;
}

const VALID_STATUSES = [
  "pending",
  "confirmed",
  "shipped",
  "delivered",
  "cancelled",
] as const;

export async function createOrderAction(
  input: CreateOrderInput
): Promise<CreateOrderResult> {
  if (isHoneypotTriggered(input.honeypot)) {
    return { ok: false, error: "অনুরোধটি যাচাই করা যায়নি" };
  }
  const turnstile = await verifyTurnstileToken(input.turnstileToken);
  if (!turnstile.ok) {
    return { ok: false, error: turnstile.error };
  }

  const customer = await getCurrentCustomer();
  if (!customer) {
    return {
      ok: false,
      error: "অর্ডার সম্পন্ন করতে অনুগ্রহ করে প্রথমে লগইন করুন",
    };
  }

  const customerName = sanitizeText(input.customerName, 80);
  const phone = normalizeBdPhone(input.phone);
  const address = sanitizeText(input.address, 400);
  const note = sanitizeText(input.note, 500);
  const deliveryArea: DeliveryArea =
    input.deliveryArea === "outside_dhaka" ? "outside_dhaka" : "inside_dhaka";

  if (customerName.length < 2) {
    return { ok: false, error: "আপনার পূর্ণ নাম লিখুন" };
  }
  if (!/^01[3-9]\d{8}$/.test(phone)) {
    return { ok: false, error: "সঠিক বাংলাদেশি মোবাইল নম্বর দিন" };
  }
  if (address.length < 8) {
    return { ok: false, error: "বিস্তারিত ডেলিভারি ঠিকানা লিখুন" };
  }
  if (!Array.isArray(input.items) || input.items.length === 0) {
    return { ok: false, error: "কার্টে কোনো পণ্য নেই" };
  }

  const db = getDb();
  const settings = await dbGetSettings();
  const baseDeliveryCharge =
    deliveryArea === "inside_dhaka"
      ? Number(settings.delivery_inside_dhaka || 80)
      : Number(settings.delivery_outside_dhaka || 150);

  // Authoritative server-side price & subtotal lookup
  const getProductStmt = db.prepare(
    "SELECT id, name, slug, price, regular_price, on_sale, discount_percent, in_stock, thumbnail, category_slug, category_name FROM products WHERE id = ?"
  );

  const verifiedItems: {
    id: number;
    cartKey: string;
    name: string;
    price: number;
    regular_price: number;
    thumbnail: string;
    category: string;
    quantity: number;
    variantLabel?: string;
  }[] = [];

  for (const item of input.items) {
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 99) {
      return { ok: false, error: "পণ্যের পরিমাণ সঠিক নয়" };
    }

    const productId = Number(item.productId);

    // 1. Ready-made combo packages (9002, 9003, 9004, 9006) — server-side pricing
    const readyCombo = getReadyComboById(
      productId,
      mergeReadyCombos(settings.family_combos_json)
    );
    if (readyCombo) {
      const { regularTotal, finalPrice } = computeReadyComboPricing(readyCombo);
      verifiedItems.push({
        id: readyCombo.id,
        cartKey: `${readyCombo.id}-combo`,
        name: readyCombo.title,
        price: finalPrice,
        regular_price: regularTotal,
        thumbnail: COMBO_THUMBNAIL,
        category: "কম্বো প্যাকেজ",
        quantity: qty,
      });
      continue;
    }

    // 2. Custom combo packages (9901, 9902) — verify every component in SQLite
    if (CUSTOM_COMBO_IDS.has(productId)) {
      if (!Array.isArray(item.comboItems) || item.comboItems.length === 0) {
        return {
          ok: false,
          error:
            "কাস্টম কম্বোর পণ্যের তালিকা পাওয়া যায়নি। অনুগ্রহ করে কার্ট থেকে কাস্টম কম্বোটি মুছে কম্বো পেজ থেকে আবার যোগ করুন।",
        };
      }

      let customRegularTotal = 0;
      let customComponentCount = 0;
      const summaryParts: string[] = [];

      for (const comp of item.comboItems) {
        const compQty = Math.floor(Number(comp.quantity));
        if (!Number.isFinite(compQty) || compQty < 1 || compQty > 99) {
          return { ok: false, error: "কাস্টম কম্বোর পণ্যের পরিমাণ সঠিক নয়" };
        }
        const compRow = await getProductStmt.get<{
          id: number;
          name: string;
          price: number;
          regular_price: number;
          in_stock: number;
          thumbnail: string;
          category_name: string;
        }>(Number(comp.productId));
        if (!compRow) {
          return {
            ok: false,
            error: "কাস্টম কম্বোর একটি পণ্য ডাটাবেসে পাওয়া যায়নি",
          };
        }
        if (compRow.in_stock !== 1) {
          return {
            ok: false,
            error: `কাস্টম কম্বোর "${compRow.name}" পণ্যটি বর্তমানে স্টকে নেই`,
          };
        }
        customRegularTotal += compRow.price * compQty;
        customComponentCount += compQty;
        summaryParts.push(`${compRow.name} × ${compQty}`);
      }

      const customDiscountAmount = computeCustomComboDiscountAmount(
        customComponentCount,
        customRegularTotal
      );
      const customFinalPrice = Math.max(
        0,
        customRegularTotal - customDiscountAmount
      );

      verifiedItems.push({
        id: productId,
        cartKey: `${productId}-combo-${customComponentCount}`,
        name: `কাস্টম কম্বো (${customComponentCount}টি পণ্য: ${summaryParts.join(", ")})`,
        price: customFinalPrice,
        regular_price: customRegularTotal,
        thumbnail: COMBO_THUMBNAIL,
        category: "কাস্টম কম্বো",
        quantity: qty,
      });
      continue;
    }

    // 3. Regular products — authoritative SQLite lookup + variant pricing
    const row = await getProductStmt.get<{
      id: number;
      name: string;
      slug: string;
      price: number;
      regular_price: number;
      on_sale: number;
      discount_percent: number;
      in_stock: number;
      thumbnail: string;
      category_slug: string;
      category_name: string;
    }>(productId);
    if (!row) {
      return { ok: false, error: "একটি পণ্য ডাটাবেসে পাওয়া যায়নি" };
    }
    if (row.in_stock !== 1) {
      return { ok: false, error: `"${row.name}" পণ্যটি বর্তমানে স্টকে নেই` };
    }
    const productForVariants: Product = {
      id: row.id,
      name: row.name,
      slug: row.slug,
      price: row.price,
      regular_price: row.regular_price,
      on_sale: row.on_sale === 1,
      discount_percent: row.discount_percent,
      categories: [row.category_name],
      category_slugs: [row.category_slug],
      images: [row.thumbnail],
      thumbnail: row.thumbnail,
      rating: 0,
      review_count: 0,
      in_stock: true,
      short_description: "",
      description: "",
    };
    const variants = getProductVariants(productForVariants);
    const requestedVariant = item.variantLabel
      ? variants.find((v) => v.label === item.variantLabel)
      : variants[0];
    const resolvedPrice = requestedVariant?.price ?? row.price;
    const resolvedRegular = requestedVariant?.regularPrice ?? row.regular_price;
    const resolvedLabel = requestedVariant?.label;
    const displayName = resolvedLabel ? `${row.name} (${resolvedLabel})` : row.name;

    verifiedItems.push({
      id: row.id,
      cartKey: `${row.id}-${resolvedLabel || "std"}`,
      name: displayName,
      price: resolvedPrice,
      regular_price: resolvedRegular,
      thumbnail: row.thumbnail,
      category: row.category_name,
      quantity: qty,
      variantLabel: resolvedLabel,
    });
  }

  const subtotal = verifiedItems.reduce(
    (sum, i) => sum + i.price * i.quantity,
    0
  );

  // Authoritative server-side coupon evaluation (backed by D1 coupons table)
  let couponCode = "";
  let discountAmount = 0;
  const rawCoupon = String(input.couponCode || "").trim();
  if (rawCoupon) {
    const activeCoupons = await dbGetActiveCoupons();
    const couponRes = evaluateCouponFromList(rawCoupon, subtotal, activeCoupons);
    if (!couponRes.ok) {
      return { ok: false, error: couponRes.message };
    }
    couponCode = couponRes.code;
    discountAmount = couponRes.discount;
  }

  // Authoritative server-side free delivery calculation
  const rawFreeThreshold = Number(settings.free_delivery_threshold);
  const freeDeliveryThreshold =
    Number.isFinite(rawFreeThreshold) && rawFreeThreshold > 0
      ? rawFreeThreshold
      : FREE_DELIVERY_THRESHOLD;
  const deliveryCharge =
    subtotal >= freeDeliveryThreshold ? 0 : baseDeliveryCharge;
  const total = Math.max(0, subtotal - discountAmount) + deliveryCharge;
  const orderCode = `NTQ-${crypto.randomInt(100000, 999999)}`;

  const result = await db
    .prepare(`
      INSERT INTO orders (
        order_code, customer_id, customer_name, phone, address, note,
        delivery_area, delivery_charge, subtotal, coupon_code, discount_amount, total, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `)
    .run(
      orderCode,
      customer.id,
      customerName,
      phone,
      address,
      note,
      deliveryArea,
      deliveryCharge,
      subtotal,
      couponCode,
      discountAmount,
      total
    );

  const orderId = Number(result.lastInsertRowid);
  const insertItemStmt = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, product_name, unit_price, quantity, line_total
    ) VALUES (?, ?, ?, ?, ?, ?)
  `);

  for (const item of verifiedItems) {
    await insertItemStmt.run(
      orderId,
      item.id,
      item.name,
      item.price,
      item.quantity,
      item.price * item.quantity
    );
  }

  revalidatePath("/admin");

  return {
    ok: true,
    order: {
      orderId: orderCode,
      createdAt: new Date().toISOString(),
      customerName,
      phone,
      address,
      note,
      deliveryArea,
      deliveryCharge,
      subtotal,
      couponCode,
      discountAmount,
      total,
      items: verifiedItems,
    },
  };
}

export async function updateOrderStatusAction(
  orderId: number,
  status: string
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "orders:update"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  if (!(VALID_STATUSES as readonly string[]).includes(status)) {
    return { ok: false, error: "অবৈধ স্ট্যাটাস" };
  }

  const numericOrderId = Number(orderId);
  if (!Number.isInteger(numericOrderId) || numericOrderId <= 0) {
    return { ok: false, error: "অবৈধ অর্ডার আইডি" };
  }

  const db = getDb();
  await db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(
    status,
    numericOrderId
  );
  revalidatePath("/admin");
  return { ok: true };
}
