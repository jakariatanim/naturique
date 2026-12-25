"use server";

import { revalidatePath } from "next/cache";
import { getCurrentAdmin } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { toBn } from "@/lib/format";
import { serverHasPermission } from "@/lib/permissions-server";

export async function createCouponAction(
  formData: FormData
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "coupons:manage"))) {
    return { ok: false, error: "কুপন তৈরির অনুমতি নেই" };
  }

  const code = String(formData.get("code") || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
  const title = String(formData.get("title") || "").trim();
  const condition = String(formData.get("condition") || "").trim();
  const type = formData.get("type") === "percent" ? "percent" : "fixed";
  const value = Math.max(1, Math.floor(Number(formData.get("value") || 0)));
  const minSubtotal = Math.max(
    0,
    Math.floor(Number(formData.get("minSubtotal") || 0))
  );

  if (code.length < 3 || !/^[A-Z0-9_-]+$/.test(code)) {
    return { ok: false, error: "কুপন কোড শুধু ইংরেজি অক্ষর ও সংখ্যা হতে হবে" };
  }
  if (title.length < 2) {
    return { ok: false, error: "কুপনের শিরোনাম লিখুন" };
  }
  if (type === "percent" && value > 80) {
    return { ok: false, error: "শতাংশ ছাড় সর্বোচ্চ ৮০% হতে পারবে" };
  }

  const badge =
    type === "percent" ? `${toBn(value)}% ছাড়` : `৳ ${toBn(value)} ছাড়`;

  const db = getDb();
  try {
    await db
      .prepare(`
      INSERT INTO coupons (code, title, badge, condition, min_subtotal, type, value, active)
      VALUES (?, ?, ?, ?, ?, ?, ?, 1)
    `)
      .run(
      code,
      title,
      badge,
      condition || `সর্বনিম্ন ৳ ${toBn(minSubtotal)} অর্ডারে প্রযোজ্য`,
      minSubtotal,
      type,
      value
    );
  } catch {
    return { ok: false, error: "এই কুপন কোডটি আগেই তৈরি করা হয়েছে" };
  }

  revalidatePath("/admin");
  revalidatePath("/coupons");
  return { ok: true };
}

export async function toggleCouponActiveAction(
  couponId: number,
  active: boolean
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "coupons:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const db = getDb();
  await db.prepare("UPDATE coupons SET active = ? WHERE id = ?").run(
    active ? 1 : 0,
    Number(couponId)
  );
  revalidatePath("/admin");
  revalidatePath("/coupons");
  return { ok: true };
}

export async function deleteCouponAction(
  couponId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !(await serverHasPermission(admin.role, "coupons:manage"))) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const db = getDb();
  await db.prepare("DELETE FROM coupons WHERE id = ?").run(Number(couponId));
  revalidatePath("/admin");
  revalidatePath("/coupons");
  return { ok: true };
}
