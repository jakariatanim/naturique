import { toBn } from "@/lib/format";

export interface CouponDefinition {
  code: string;
  title: string;
  badge: string;
  condition: string;
  minSubtotal: number;
  type: "percent" | "fixed";
  value: number;
}

export const FREE_DELIVERY_THRESHOLD = 1500;

export const ALL_COUPONS: CouponDefinition[] = [
  {
    code: "NATURIQUE10",
    title: "১০% তাৎক্ষণিক ছাড়",
    badge: "১০% ছাড়",
    condition: "যেকোনো অর্ডারে ন্যূনতম কোনো শর্ত ছাড়াই চেকআউটে ব্যবহার করা যাবে",
    minSubtotal: 0,
    type: "percent",
    value: 10,
  },
  {
    code: "SAVE50",
    title: "৳ ৫০ অতিরিক্ত ছাড়",
    badge: "৳ ৫০ ছাড়",
    condition: "সর্বনিম্ন ৳ ৩০০ টাকার পণ্য অর্ডার করলে এই কুপনটি কার্যকর হবে",
    minSubtotal: 300,
    type: "fixed",
    value: 50,
  },
  {
    code: "FIRST100",
    title: "৳ ১০০ স্বাগতম ছাড়",
    badge: "৳ ১০০ ছাড়",
    condition: "সর্বনিম্ন ৳ ৬০০ টাকার অর্ডারে প্রথমবার কেনাকাটার জন্য বিশেষ ছাড়",
    minSubtotal: 600,
    type: "fixed",
    value: 100,
  },
  {
    code: "GHEE15",
    title: "১৫% প্রিমিয়াম ছাড়",
    badge: "১৫% ছাড়",
    condition: "সর্বনিম্ন ৳ ৮০০ টাকার ঘি, মধু বা তেল অর্ডারে ১৫% পর্যন্ত সাশ্রয়",
    minSubtotal: 800,
    type: "percent",
    value: 15,
  },
  {
    code: "FAMILY150",
    title: "৳ ১৫০ পারিবারিক ছাড়",
    badge: "৳ ১৫০ ছাড়",
    condition: "সর্বনিম্ন ৳ ১,২০০ টাকার মাসিক বাজার অর্ডারে প্রযোজ্য",
    minSubtotal: 1200,
    type: "fixed",
    value: 150,
  },
  {
    code: "MEGA250",
    title: "৳ ২৫০ মেগা সাশ্রয়",
    badge: "৳ ২৫০ ছাড়",
    condition: "সর্বনিম্ন ৳ ২,০০০ টাকার বড় বা যৌথ পরিবারের অর্ডারে ফ্রি ডেলিভারিসহ ছাড়",
    minSubtotal: 2000,
    type: "fixed",
    value: 250,
  },
];

export function evaluateCouponFromList(
  rawCode: string,
  subtotal: number,
  coupons: CouponDefinition[]
): { ok: true; code: string; discount: number } | { ok: false; message: string } {
  const code = rawCode.trim().toUpperCase();
  if (!code) {
    return { ok: false, message: "অনুগ্রহ করে একটি কুপন কোড লিখুন" };
  }
  const found = coupons.find((c) => c.code.toUpperCase() === code);
  if (!found) {
    return { ok: false, message: "সঠিক বা সক্রিয় কুপন কোড দিন (যেমন: NATURIQUE10)" };
  }
  if (subtotal < found.minSubtotal) {
    return {
      ok: false,
      message: `এই কুপনের জন্য সর্বনিম্ন ৳ ${toBn(found.minSubtotal)} টাকার অর্ডার প্রয়োজন`,
    };
  }
  const discount =
    found.type === "percent"
      ? Math.round((subtotal * found.value) / 100)
      : Math.min(found.value, subtotal);
  return { ok: true, code: found.code, discount };
}

export function evaluateCoupon(
  rawCode: string,
  subtotal: number
): { ok: true; code: string; discount: number } | { ok: false; message: string } {
  return evaluateCouponFromList(rawCode, subtotal, ALL_COUPONS);
}
