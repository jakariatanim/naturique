"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  MapPin,
  Minus,
  Pencil,
  Plus,
  ShieldCheck,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { createOrderAction } from "@/app/actions/orders";
import { CustomSelect } from "@/components/common/CustomSelect";
import { saveCustomerAddressAction } from "@/app/actions/customer-auth";
import {
  BdAddressSelector,
  type BdAddressValue,
} from "@/components/address/BdAddressSelector";
import { CustomerLoginPanel } from "@/components/auth/CustomerLoginPanel";
import { HoneypotField } from "@/components/security/HoneypotField";
import { TurnstileWidget } from "@/components/security/TurnstileWidget";
import { CUSTOM_UNION_OPTION, formatFullBdAddress } from "@/lib/bd-locations";
import { COMBO_THUMBNAIL } from "@/lib/combos";
import {
  ALL_COUPONS,
  type CouponDefinition,
  evaluateCouponFromList,
  FREE_DELIVERY_THRESHOLD,
} from "@/lib/coupons";
import type { CustomerUser } from "@/lib/customer-auth";
import type { CustomerAddressRecord } from "@/lib/db";
import { normalizeBdPhone, toBn } from "@/lib/format";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { type DeliveryArea, useCart } from "@/context/CartContext";
import { useLanguage } from "@/lib/i18n";
import { formatTotalAmount } from "@/lib/variants";
import type { Category, Product, SiteConfig } from "@/types";

interface CheckoutClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  coupons?: CouponDefinition[];
  initialCustomer: CustomerUser | null;
  initialSavedAddresses: CustomerAddressRecord[];
  auth0Configured: boolean;
}

type CheckoutStep = 1 | 2 | 3;

const EMPTY_BD_ADDRESS: BdAddressValue = {
  division: "",
  district: "",
  thana: "",
  unionName: "",
  detailAddress: "",
};

export function CheckoutClient({
  config,
  categories,
  products,
  coupons,
  initialCustomer,
  initialSavedAddresses,
  auth0Configured,
}: CheckoutClientProps) {
  const availableCoupons = coupons ?? ALL_COUPONS;
  const freeDeliveryThreshold =
    Number(config.free_delivery_threshold) > 0
      ? Number(config.free_delivery_threshold)
      : FREE_DELIVERY_THRESHOLD;
  const { items, subtotal, updateQuantity, removeItem, clearCart, saveOrder } =
    useCart();
  const { t } = useLanguage();
  const router = useRouter();

  const defaultAddr =
    initialSavedAddresses.find((a) => a.is_default) || initialSavedAddresses[0];

  const [customer, setCustomer] = useState<CustomerUser | null>(initialCustomer);
  const [savedAddresses, setSavedAddresses] = useState<CustomerAddressRecord[]>(
    initialSavedAddresses
  );
  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddr ? String(defaultAddr.id) : "manual"
  );
  const [saveAddressChecked, setSaveAddressChecked] = useState(
    initialSavedAddresses.length === 0
  );
  const [saveAddressLabel, setSaveAddressLabel] = useState("বাসা");
  const [honeypot, setHoneypot] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const [step, setStep] = useState<CheckoutStep>(1);
  const [customerName, setCustomerName] = useState(
    defaultAddr?.recipient_name || initialCustomer?.name || ""
  );
  const [phone, setPhone] = useState(
    defaultAddr?.phone || initialCustomer?.phone || ""
  );
  const [bdAddress, setBdAddress] = useState<BdAddressValue>(
    defaultAddr
      ? {
          division: defaultAddr.division,
          district: defaultAddr.district,
          thana: defaultAddr.thana,
          unionName: defaultAddr.union_name,
          detailAddress: defaultAddr.detail_address,
        }
      : EMPTY_BD_ADDRESS
  );
  const [address, setAddress] = useState(
    defaultAddr
      ? formatFullBdAddress({
          detailAddress: defaultAddr.detail_address,
          unionName: defaultAddr.union_name,
          thana: defaultAddr.thana,
          district: defaultAddr.district,
          division: defaultAddr.division,
        })
      : ""
  );
  const [note, setNote] = useState("");
  const [deliverySlot, setDeliverySlot] = useState("যেকোনো সময়");
  const [couponInput, setCouponInput] = useState("");
  const [appliedCouponCode, setAppliedCouponCode] = useState<string | null>(null);
  const [couponMessage, setCouponMessage] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);
  const [deliveryArea, setDeliveryArea] = useState<DeliveryArea>(
    defaultAddr?.delivery_area || "inside_dhaka"
  );
  const [agreedTerms, setAgreedTerms] = useState(false);
  const [termsError, setTermsError] = useState("");
  const [fieldErrors, setFieldErrors] = useState<{
    name?: string;
    phone?: string;
    address?: string;
  }>({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [showCouponsModal, setShowCouponsModal] = useState(false);

  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);

  const handleSelectSavedAddress = (val: string) => {
    setSelectedAddressId(val);
    setFieldErrors({});
    if (val === "manual") {
      setBdAddress(EMPTY_BD_ADDRESS);
      setAddress("");
      return;
    }
    const found = savedAddresses.find((a) => String(a.id) === val);
    if (found) {
      setCustomerName(found.recipient_name);
      setPhone(found.phone);
      setDeliveryArea(found.delivery_area);
      const parts: BdAddressValue = {
        division: found.division,
        district: found.district,
        thana: found.thana,
        unionName: found.union_name,
        detailAddress: found.detail_address,
      };
      setBdAddress(parts);
      setAddress(formatFullBdAddress(parts));
    }
  };

  const isFreeDelivery = subtotal >= freeDeliveryThreshold;
  const freeDeliveryProgress = Math.min(
    100,
    Math.round((subtotal / freeDeliveryThreshold) * 100)
  );
  const cleanedPhone = normalizeBdPhone(phone);
  const isPhoneValid = /^01[3-9]\d{8}$/.test(cleanedPhone);
  const showPhoneWarning = cleanedPhone.length >= 11 && !isPhoneValid;

  // Live coupon re-evaluation whenever cart subtotal changes
  const liveCouponEval = appliedCouponCode
    ? evaluateCouponFromList(appliedCouponCode, subtotal, availableCoupons)
    : null;
  const appliedCoupon =
    liveCouponEval && liveCouponEval.ok
      ? { code: liveCouponEval.code, discount: liveCouponEval.discount }
      : null;
  const couponInvalidatedMessage =
    appliedCouponCode && liveCouponEval && !liveCouponEval.ok
      ? liveCouponEval.message
      : null;

  const baseDeliveryCharge =
    deliveryArea === "inside_dhaka"
      ? config.delivery_inside_dhaka
      : config.delivery_outside_dhaka;
  const deliveryCharge = isFreeDelivery ? 0 : baseDeliveryCharge;
  const couponDiscount = appliedCoupon ? appliedCoupon.discount : 0;
  const total = Math.max(0, subtotal - couponDiscount) + deliveryCharge;

  const goToStep = (next: CheckoutStep) => {
    setFieldErrors({});
    setError("");
    setStep(next);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const applyCouponCode = (rawCode: string) => {
    const res = evaluateCouponFromList(rawCode, subtotal, availableCoupons);
    if (!res.ok) {
      setAppliedCouponCode(null);
      setCouponMessage({ ok: false, text: res.message });
      return;
    }
    setAppliedCouponCode(res.code);
    setCouponInput(res.code);
    setCouponMessage({
      ok: true,
      text: `কুপন প্রয়োগ হয়েছে! ৳ ${toBn(res.discount)} ছাড় পেয়েছেন`,
    });
  };

  const handleApplyCoupon = () => applyCouponCode(couponInput);

  const handleProceedToReview = () => {
    if (!customer) {
      setError("অর্ডার করতে অনুগ্রহ করে প্রথমে লগইন করুন");
      return;
    }

    const nextErrors: { name?: string; phone?: string; address?: string } = {};
    let firstInvalidRef:
      | React.RefObject<HTMLInputElement | HTMLTextAreaElement | null>
      | null = null;

    if (customerName.trim().length < 2) {
      nextErrors.name = "অনুগ্রহ করে আপনার পূর্ণ নাম লিখুন";
      if (!firstInvalidRef) firstInvalidRef = nameRef;
    }
    if (!isPhoneValid) {
      nextErrors.phone = "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)";
      if (!firstInvalidRef) firstInvalidRef = phoneRef;
    }

    const usingManual =
      selectedAddressId === "manual" || savedAddresses.length === 0;
    let formattedAddress = address;

    if (usingManual) {
      const cleanUnion =
        bdAddress.unionName === CUSTOM_UNION_OPTION
          ? ""
          : bdAddress.unionName.trim();
      if (
        !bdAddress.division ||
        !bdAddress.district ||
        !bdAddress.thana ||
        !cleanUnion
      ) {
        nextErrors.address = "বিভাগ, জেলা, থানা এবং ইউনিয়ন নির্বাচন করুন";
      } else if (bdAddress.detailAddress.trim().length < 4) {
        nextErrors.address =
          "গ্রাম, সেক্টর, রোড বা বাড়ি নম্বরসহ বিস্তারিত ঠিকানা লিখুন";
      } else {
        formattedAddress = formatFullBdAddress({
          detailAddress: bdAddress.detailAddress,
          unionName: cleanUnion,
          thana: bdAddress.thana,
          district: bdAddress.district,
          division: bdAddress.division,
        });
        setAddress(formattedAddress);
      }
    } else if (formattedAddress.trim().length < 8) {
      nextErrors.address = "একটি ডেলিভারি ঠিকানা নির্বাচন করুন";
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      if (firstInvalidRef?.current) {
        firstInvalidRef.current.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        firstInvalidRef.current.focus({ preventScroll: true });
      }
      return;
    }

    setFieldErrors({});
    goToStep(3);
  };

  const handleConfirmOrder = async () => {
    if (!agreedTerms) {
      setTermsError("অর্ডার কনফার্ম করতে অনুগ্রহ করে শর্তাবলি, গোপনীয়তা নীতি ও রিটার্ন নীতি মেনে টিক চিহ্ন দিন");
      return;
    }
    setTermsError("");
    setError("");
    setSubmitting(true);

    try {
      const combinedNote = [
        `ডেলিভারি সময়: ${deliverySlot}`,
        appliedCoupon
          ? `কুপন: ${appliedCoupon.code} (-৳ ${toBn(appliedCoupon.discount)})`
          : "",
        note.trim(),
      ]
        .filter(Boolean)
        .join(" | ");

      const result = await createOrderAction({
        customerName,
        phone: cleanedPhone,
        address,
        note: combinedNote,
        deliveryArea,
        couponCode: appliedCoupon?.code,
        honeypot,
        turnstileToken,
        items: items.map((item) => ({
          productId: item.id,
          quantity: item.quantity,
          variantLabel: item.id >= 9000 ? undefined : item.variantLabel,
          comboItems: item.comboItems,
        })),
      });

      if (!result.ok || !result.order) {
        setError(
          result.error ||
            t("অর্ডার সম্পন্ন করা যায়নি", "Could not place your order")
        );
        setTurnstileResetKey((k) => k + 1);
        return;
      }

      // Save delivery address only AFTER the order is successfully placed
      if (
        customer &&
        (selectedAddressId === "manual" || savedAddresses.length === 0) &&
        saveAddressChecked &&
        savedAddresses.length < 3
      ) {
        const cleanUnion =
          bdAddress.unionName === CUSTOM_UNION_OPTION
            ? ""
            : bdAddress.unionName.trim();
        if (
          bdAddress.division &&
          bdAddress.district &&
          bdAddress.thana &&
          cleanUnion &&
          bdAddress.detailAddress.trim().length >= 4
        ) {
          const savedRes = await saveCustomerAddressAction({
            label: saveAddressLabel,
            recipientName: customerName,
            phone: cleanedPhone,
            division: bdAddress.division,
            district: bdAddress.district,
            thana: bdAddress.thana,
            unionName: cleanUnion,
            detailAddress: bdAddress.detailAddress,
            deliveryArea,
          });
          if (savedRes.ok && savedRes.addresses) {
            setSavedAddresses(savedRes.addresses);
          }
        }
      }

      saveOrder(result.order);
      clearCart();
      router.push("/order-success");
    } catch {
      setError(
        t(
          "সার্ভার এরর হয়েছে, আবার চেষ্টা করুন",
          "Something went wrong. Please try again."
        )
      );
      setTurnstileResetKey((k) => k + 1);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-espresso">
      <Header config={config} products={products} categories={categories} />

      {/* Centered Deep Forest Header */}
      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-7xl px-4 py-10 text-center sm:px-6 lg:px-8 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            {t("অর্ডার সম্পন্ন করুন", "Complete your order")}
          </h1>
          <p className="mx-auto mt-2 max-w-2xl text-sm leading-relaxed text-cream/85 sm:text-base">
            {t(
              "সঠিক তথ্য দিয়ে অর্ডার নিশ্চিত করুন, পণ্য হাতে পেয়ে মূল্য পরিশোধের সুবিধা",
              "Confirm your order details and pay conveniently upon delivery"
            )}
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 pb-40 sm:px-6 md:pb-28 lg:px-8 lg:py-12 lg:pb-12">
        {items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-sand bg-ivory px-6 py-16 text-center">
            <p className="text-lg font-medium text-forest">
              {t("চেকআউট করার জন্য কার্টে কোনো পণ্য নেই", "Your cart is empty")}
            </p>
            <Link
              href="/shop"
              className="mt-5 inline-flex h-11 items-center justify-center rounded-lg bg-forest px-6 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
            >
              {t("শপে যান", "Browse shop")}
            </Link>
          </div>
        ) : (
          <>
            {/* Interactive 3-Step Progress Bar */}
            <nav
              aria-label="চেকআউট ধাপ"
              className="mx-auto mb-8 flex max-w-3xl items-center justify-between gap-2 rounded-xl border border-sand bg-ivory px-4 py-3 text-xs sm:px-6 sm:text-sm"
            >
              <button
                type="button"
                onClick={() => goToStep(1)}
                className={`flex shrink-0 items-center gap-2 transition-colors ${
                  step > 1
                    ? "font-medium text-[#1F6E4A] hover:underline"
                    : "font-semibold text-forest"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    step > 1
                      ? "bg-[#1F6E4A] text-white"
                      : "bg-forest text-cream"
                  }`}
                >
                  {step > 1 ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : "১"}
                </span>
                <span>১. কার্ট</span>
              </button>

              <span
                className={`h-px flex-1 ${step >= 2 ? "bg-forest/50" : "bg-sand"}`}
                aria-hidden="true"
              />

              <button
                type="button"
                disabled={step < 2}
                onClick={() => step >= 2 && goToStep(2)}
                className={`flex shrink-0 items-center gap-2 transition-colors disabled:cursor-default ${
                  step > 2
                    ? "font-medium text-[#1F6E4A] hover:underline"
                    : step === 2
                    ? "font-semibold text-forest"
                    : "text-espresso-muted"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    step > 2
                      ? "bg-[#1F6E4A] text-white"
                      : step === 2
                      ? "bg-forest text-cream"
                      : "border border-sand bg-linen"
                  }`}
                >
                  {step > 2 ? <Check className="h-3.5 w-3.5" strokeWidth={2.5} /> : "২"}
                </span>
                <span>২. ডেলিভারি তথ্য</span>
              </button>

              <span
                className={`h-px flex-1 ${step >= 3 ? "bg-forest/50" : "bg-sand"}`}
                aria-hidden="true"
              />

              <div
                className={`flex shrink-0 items-center gap-2 ${
                  step === 3 ? "font-semibold text-forest" : "text-espresso-muted"
                }`}
              >
                <span
                  className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs ${
                    step === 3
                      ? "bg-forest text-cream"
                      : "border border-sand bg-linen"
                  }`}
                >
                  ৩
                </span>
                <span className="hidden sm:inline">৩. প্রিভিউ ও কনফার্ম</span>
                <span className="sm:hidden">প্রিভিউ</span>
              </div>
            </nav>

            {/* ================= STEP 1: CART & COUPONS ================= */}
            {step === 1 && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
                <div className="rounded-xl border border-sand bg-ivory p-5 sm:p-6 lg:col-span-7">
                  <div className="flex items-baseline justify-between border-b border-sand pb-3">
                    <h2 className="font-display text-lg font-semibold text-forest">
                      আপনার কার্টের পণ্যসমূহ
                    </h2>
                    <span className="text-xs text-espresso-muted tabular-nums">
                      {toBn(items.length)}টি আইটেম
                    </span>
                  </div>

                  <ul className="mt-2 max-h-96 divide-y divide-sand/70 overflow-y-auto pr-4">
                    {items.map((item) => {
                      const isCombo = item.id >= 9000;
                      return (
                      <li
                        key={item.cartKey || item.id}
                        className="flex items-center gap-3.5 py-3.5 text-sm"
                      >
                        <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-sand bg-photo-tile">
                          <Image
                            src={isCombo ? COMBO_THUMBNAIL : item.thumbnail}
                            alt={item.name}
                            fill
                            sizes="56px"
                            className="object-contain p-1 mix-blend-multiply"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-espresso">
                            {item.name}
                          </p>
                          {item.variantLabel && !isCombo && (
                            <p className="text-[11px] text-espresso-muted tabular-nums">
                              {item.variantLabel}
                              {item.unitValue && item.unitType
                                ? ` · মোট ${formatTotalAmount(
                                    item.unitValue,
                                    item.unitType,
                                    item.quantity
                                  )}`
                                : ""}
                            </p>
                          )}
                          <div className="mt-2 flex items-center gap-2">
                            <div className="inline-flex items-center rounded-md border border-sand bg-linen/70">
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.cartKey || item.id,
                                    item.quantity - 1
                                  )
                                }
                                aria-label="পরিমাণ কমান"
                                className="inline-flex h-9 w-9 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream"
                              >
                                <Minus className="h-3 w-3" />
                              </button>
                              <span className="min-w-[1.6rem] text-center text-xs font-medium tabular-nums">
                                {toBn(item.quantity)}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  updateQuantity(
                                    item.cartKey || item.id,
                                    item.quantity + 1
                                  )
                                }
                                aria-label="পরিমাণ বাড়ান"
                                className="inline-flex h-9 w-9 items-center justify-center text-forest transition-colors hover:bg-forest hover:text-cream"
                              >
                                <Plus className="h-3 w-3" />
                              </button>
                            </div>
                            <button
                              type="button"
                              onClick={() => removeItem(item.cartKey || item.id)}
                              aria-label="পণ্যটি সরান"
                              className="inline-flex h-9 w-9 items-center justify-center rounded-md text-espresso-muted transition-colors hover:bg-terracotta/15 hover:text-terracotta"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <span className="shrink-0 font-semibold text-forest tabular-nums">
                          ৳ {toBn(item.price * item.quantity)}
                        </span>
                      </li>
                      );
                    })}
                  </ul>

                  <div className="mt-4 flex justify-center border-t border-sand pt-4">
                    <Link
                      href="/shop"
                      className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-forest bg-linen/60 px-4 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:text-sm"
                    >
                      <Plus className="h-4 w-4" />
                      <span>আরও পণ্য যোগ করুন</span>
                    </Link>
                  </div>
                </div>

                {/* Coupon + Free Delivery + Summary */}
                <aside className="rounded-xl border border-sand bg-ivory p-5 sm:p-6 lg:col-span-5">
                  <h2 className="font-display text-lg font-semibold text-forest">
                    অর্ডার সারাংশ
                  </h2>

                  {/* Free Delivery Notice + Progress Bar */}
                  <div className="mt-4 rounded-lg border border-forest/20 bg-photo-tile/70 px-3.5 py-2.5 text-xs text-forest">
                    {isFreeDelivery ? (
                      <span className="font-medium text-[#1F6E4A]">
                        অভিনন্দন! ৳ {toBn(freeDeliveryThreshold)}+ অর্ডারে ফ্রি ডেলিভারি পেয়েছেন
                      </span>
                    ) : (
                      <span>
                        আরও{" "}
                        <strong className="tabular-nums">
                          ৳{" "}
                          {toBn(
                            (freeDeliveryThreshold - subtotal).toLocaleString(
                              "en-US"
                            )
                          )}
                        </strong>{" "}
                        টাকার পণ্য নিলে ডেলিভারি চার্জ ফ্রি
                      </span>
                    )}
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sand/70">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          isFreeDelivery ? "bg-[#1F6E4A]" : "bg-forest"
                        }`}
                        style={{ width: `${freeDeliveryProgress}%` }}
                      />
                    </div>
                  </div>

                  {/* Coupon Box */}
                  <div className="mt-4 border-t border-sand pt-4">
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="coupon-code"
                        className="flex items-center gap-1.5 text-xs font-medium text-forest"
                      >
                        <Tag className="h-3.5 w-3.5 text-terracotta" />
                        <span>কুপন বা প্রোমো কোড</span>
                      </label>
                      <span className="text-[11px] text-espresso-muted">
                        সর্বোচ্চ ১টি কুপন
                      </span>
                    </div>

                    {appliedCoupon ? (
                      <div className="mt-2 flex items-center justify-between rounded-lg border border-dashed border-forest bg-photo-tile/80 px-3 py-2 text-xs">
                        <div>
                          <span className="font-semibold text-forest">
                            প্রয়োগকৃত: {appliedCoupon.code}
                          </span>
                          <span className="ml-2 text-[#1F6E4A]">
                            (-৳ {toBn(appliedCoupon.discount)})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAppliedCouponCode(null);
                            setCouponInput("");
                            setCouponMessage(null);
                          }}
                          className="font-medium text-terracotta hover:underline"
                        >
                          সরান
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="mt-2 flex gap-2">
                          <input
                            id="coupon-code"
                            type="text"
                            value={couponInput}
                            onChange={(e) => setCouponInput(e.target.value)}
                            placeholder="যেমন: NATURIQUE10"
                            className="h-10 flex-1 rounded-lg border border-sand bg-linen/60 px-3 text-xs text-espresso uppercase placeholder:normal-case placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={handleApplyCoupon}
                            className="inline-flex h-10 shrink-0 items-center justify-center rounded-lg border border-forest bg-ivory px-4 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                          >
                            প্রয়োগ করুন
                          </button>
                        </div>

                        <div className="mt-2 flex flex-wrap items-center gap-1.5">
                          {[
                            { code: "NATURIQUE10", label: "NATURIQUE10 · ১০% ছাড়" },
                            { code: "SAVE50", label: "SAVE50 · ৳ ৫০ ছাড়" },
                          ].map((chip) => (
                            <button
                              key={chip.code}
                              type="button"
                              onClick={() => applyCouponCode(chip.code)}
                              className="rounded border border-dashed border-sand bg-linen/70 px-2 py-1 text-[11px] font-medium text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream"
                            >
                              {chip.label}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={() => setShowCouponsModal(true)}
                            className="ml-auto text-[11px] font-medium text-terracotta underline hover:text-forest"
                          >
                            সব কুপন দেখুন
                          </button>
                        </div>
                      </>
                    )}

                    {couponInvalidatedMessage ? (
                      <p className="mt-1.5 text-xs text-terracotta">
                        {couponInvalidatedMessage}
                      </p>
                    ) : (
                      couponMessage && (
                        <p
                          className={`mt-1.5 text-xs ${
                            couponMessage.ok ? "text-[#1F6E4A]" : "text-terracotta"
                          }`}
                        >
                          {couponMessage.text}
                        </p>
                      )
                    )}
                  </div>

                  {/* Subtotal Summary */}
                  <div className="mt-4 space-y-2 border-t border-sand pt-4 text-sm">
                    <div className="flex justify-between">
                      <span className="text-espresso-muted">সাবটোটাল</span>
                      <span className="tabular-nums">৳ {toBn(subtotal)}</span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between text-[#1F6E4A]">
                        <span>কুপন ছাড় ({appliedCoupon.code})</span>
                        <span className="tabular-nums">
                          -৳ {toBn(appliedCoupon.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <span className="text-espresso-muted">ডেলিভারি চার্জ</span>
                      <span className="text-right tabular-nums">
                        {isFreeDelivery ? (
                          <span className="font-medium text-[#1F6E4A]">ফ্রি</span>
                        ) : (
                          <span className="text-xs text-espresso-muted">
                            পরবর্তী ধাপে হিসাব হবে
                          </span>
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-sand pt-3 text-base font-semibold text-forest">
                      <span>প্রদেয় (ডেলিভারি ছাড়া)</span>
                      <span className="tabular-nums">
                        ৳ {toBn(Math.max(0, subtotal - couponDiscount))}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => goToStep(2)}
                    className="mt-5 inline-flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-terracotta text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                  >
                    <span>পরবর্তী ধাপ: ডেলিভারি তথ্য</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </aside>
              </div>
            )}

            {/* ================= STEP 2: DELIVERY DETAILS ================= */}
            {step === 2 && !customer && (
              <div className="py-2">
                <CustomerLoginPanel
                  auth0Configured={auth0Configured}
                  returnTo="/checkout"
                  onSuccess={(loggedIn, loadedAddresses) => {
                    setCustomer(loggedIn);
                    const nextAddresses = loadedAddresses ?? [];
                    setSavedAddresses(nextAddresses);
                    const nextDefault =
                      nextAddresses.find((a) => a.is_default) || nextAddresses[0];
                    if (nextDefault) {
                      setSelectedAddressId(String(nextDefault.id));
                      setSaveAddressChecked(false);
                      setCustomerName(nextDefault.recipient_name);
                      setPhone(nextDefault.phone);
                      setDeliveryArea(nextDefault.delivery_area);
                      const parts: BdAddressValue = {
                        division: nextDefault.division,
                        district: nextDefault.district,
                        thana: nextDefault.thana,
                        unionName: nextDefault.union_name,
                        detailAddress: nextDefault.detail_address,
                      };
                      setBdAddress(parts);
                      setAddress(formatFullBdAddress(parts));
                    } else {
                      setSelectedAddressId("manual");
                      setSaveAddressChecked(true);
                      if (!customerName && loggedIn.name) {
                        setCustomerName(loggedIn.name);
                      }
                      if (!phone && loggedIn.phone) {
                        setPhone(loggedIn.phone);
                      }
                    }
                    router.refresh();
                  }}
                />
                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => goToStep(1)}
                    className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-sand bg-ivory px-4 text-xs font-medium text-forest hover:border-forest"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    <span>কার্টে ফিরে যান</span>
                  </button>
                </div>
              </div>
            )}

            {step === 2 && customer && (
              <div className="mx-auto max-w-2xl rounded-xl border border-sand bg-ivory p-5 sm:p-7">
                <HoneypotField value={honeypot} onChange={setHoneypot} />

                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sand pb-3">
                  <div>
                    <h2 className="font-display text-xl font-semibold text-forest">
                      ডেলিভারি তথ্য
                    </h2>
                    <p className="mt-0.5 text-xs text-espresso-muted sm:text-sm">
                      লগইনকৃত অ্যাকাউন্ট: <strong className="text-forest">{customer.name || customer.phone || customer.email}</strong>
                    </p>
                  </div>
                  <Link
                    href="/profile"
                    className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
                  >
                    <MapPin className="h-3.5 w-3.5" />
                    <span>প্রোফাইল ও ঠিকানা ({toBn(savedAddresses.length)}/৩)</span>
                  </Link>
                </div>

                {/* Saved Address Dropdown (when 1-3 addresses saved) */}
                {savedAddresses.length > 0 && (
                  <div className="mt-5 rounded-xl border border-forest/20 bg-photo-tile/60 p-4">
                    <label
                      htmlFor="saved-address-select"
                      className="block text-sm font-medium text-forest"
                    >
                      সেভ করা ঠিকানা থেকে বেছে নিন
                    </label>
                    <CustomSelect
                      id="saved-address-select"
                      value={selectedAddressId}
                      onChange={(val) => handleSelectSavedAddress(val)}
                      options={[
                        ...savedAddresses.map((addr) => ({
                          value: String(addr.id),
                          label: `${addr.label} — ${addr.recipient_name}, ${addr.thana}, ${addr.district} (${addr.detail_address.slice(0, 35)})`,
                        })),
                        {
                          value: "manual",
                          label: "➕ নতুন ঠিকানা লিখুন (ম্যানুয়াল)",
                        },
                      ]}
                      wrapperClassName="mt-2"
                      className="h-11 rounded-lg border border-sand bg-ivory px-3 text-sm text-espresso focus:border-forest focus:outline-none"
                    />
                  </div>
                )}

                <div className="mt-5 space-y-5">
                  <div>
                    <label
                      htmlFor="customer-name"
                      className={`block text-sm font-medium transition-colors ${
                        fieldErrors.name ? "text-red-700" : "text-espresso"
                      }`}
                    >
                      আপনার নাম *
                    </label>
                    <input
                      ref={nameRef}
                      id="customer-name"
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => {
                        setCustomerName(e.target.value);
                        if (fieldErrors.name) {
                          setFieldErrors((prev) => ({ ...prev, name: undefined }));
                        }
                      }}
                      placeholder="পূর্ণ নাম লিখুন"
                      className={`mt-1.5 h-11 w-full rounded-lg border px-3.5 text-sm text-espresso placeholder:text-espresso-muted transition-colors focus:outline-none ${
                        fieldErrors.name
                          ? "border-red-500 bg-red-50/70 ring-2 ring-red-200/80 focus:border-red-600"
                          : "border-sand bg-linen/50 focus:border-forest"
                      }`}
                    />
                    {fieldErrors.name && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-100/90 px-2.5 py-1 text-xs font-medium text-red-800">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                        <span>{fieldErrors.name}</span>
                      </p>
                    )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <label
                        htmlFor="customer-phone"
                        className={`block text-sm font-medium transition-colors ${
                          fieldErrors.phone || showPhoneWarning
                            ? "text-red-700"
                            : "text-espresso"
                        }`}
                      >
                        মোবাইল নম্বর *
                      </label>
                      {isPhoneValid && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1F6E4A]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          সঠিক নম্বর
                        </span>
                      )}
                    </div>
                    <div className="relative mt-1.5">
                      <input
                        ref={phoneRef}
                        id="customer-phone"
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (fieldErrors.phone) {
                            setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                          }
                        }}
                        placeholder="017XXXXXXXX"
                        className={`h-11 w-full rounded-lg border px-3.5 pr-10 text-sm text-espresso placeholder:text-espresso-muted tabular-nums transition-colors focus:outline-none ${
                          fieldErrors.phone || showPhoneWarning
                            ? "border-red-500 bg-red-50/70 ring-2 ring-red-200/80 focus:border-red-600"
                            : isPhoneValid
                            ? "border-[#1F6E4A] bg-linen/50 focus:border-[#1F6E4A]"
                            : "border-sand bg-linen/50 focus:border-forest"
                        }`}
                      />
                      {isPhoneValid && (
                        <Check
                          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1F6E4A]"
                          strokeWidth={2.5}
                        />
                      )}
                    </div>
                    {(fieldErrors.phone || showPhoneWarning) && (
                      <p className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-100/90 px-2.5 py-1 text-xs font-medium text-red-800">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0 text-red-600" />
                        <span>
                          {fieldErrors.phone ||
                            "সঠিক ১১ ডিজিটের বাংলাদেশি মোবাইল নম্বর দিন (যেমন: 017XXXXXXXX)"}
                        </span>
                      </p>
                    )}
                  </div>

                  <fieldset>
                    <legend className="text-sm font-medium text-espresso">
                      ডেলিভারি এলাকা *
                    </legend>
                    <div className="mt-2 grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-sm transition-colors ${
                          deliveryArea === "inside_dhaka"
                            ? "border-forest bg-linen font-medium text-forest"
                            : "border-sand bg-ivory text-espresso hover:border-honey"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="deliveryArea"
                            value="inside_dhaka"
                            checked={deliveryArea === "inside_dhaka"}
                            onChange={() => setDeliveryArea("inside_dhaka")}
                            className="accent-forest"
                          />
                          ঢাকার ভেতরে
                        </span>
                        <span className="tabular-nums">
                          {isFreeDelivery ? "ফ্রি" : `৳ ${toBn(config.delivery_inside_dhaka)}`}
                        </span>
                      </label>

                      <label
                        className={`flex cursor-pointer items-center justify-between rounded-lg border px-4 py-3 text-sm transition-colors ${
                          deliveryArea === "outside_dhaka"
                            ? "border-forest bg-linen font-medium text-forest"
                            : "border-sand bg-ivory text-espresso hover:border-honey"
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="radio"
                            name="deliveryArea"
                            value="outside_dhaka"
                            checked={deliveryArea === "outside_dhaka"}
                            onChange={() => setDeliveryArea("outside_dhaka")}
                            className="accent-forest"
                          />
                          ঢাকার বাইরে
                        </span>
                        <span className="tabular-nums">
                          {isFreeDelivery ? "ফ্রি" : `৳ ${toBn(config.delivery_outside_dhaka)}`}
                        </span>
                      </label>
                    </div>
                  </fieldset>

                  {selectedAddressId === "manual" || savedAddresses.length === 0 ? (
                    <div className="space-y-4">
                      <BdAddressSelector
                        value={bdAddress}
                        onChange={(next) => {
                          setBdAddress(next);
                          if (fieldErrors.address) {
                            setFieldErrors((prev) => ({
                              ...prev,
                              address: undefined,
                            }));
                          }
                        }}
                        onAutoDeliveryArea={(area) => setDeliveryArea(area)}
                        error={fieldErrors.address}
                      />

                      {savedAddresses.length < 3 ? (
                        <div className="rounded-lg border border-sand bg-photo-tile/50 p-3.5">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-forest">
                              <input
                                type="checkbox"
                                checked={saveAddressChecked}
                                onChange={(e) =>
                                  setSaveAddressChecked(e.target.checked)
                                }
                                className="h-4 w-4 shrink-0 accent-forest"
                              />
                              <span>এই ঠিকানাটি ভবিষ্যতের জন্য সেভ করে রাখুন</span>
                            </label>
                            <span className="rounded-full bg-ivory px-2.5 py-0.5 text-[11px] font-medium text-espresso-muted tabular-nums">
                              {toBn(savedAddresses.length)}/৩ সেভ করা
                            </span>
                          </div>
                          {saveAddressChecked && (
                            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                              <span className="text-espresso-muted">লেবেল:</span>
                              {["বাসা", "অফিস", "অন্যান্য"].map((lbl) => (
                                <button
                                  key={lbl}
                                  type="button"
                                  onClick={() => setSaveAddressLabel(lbl)}
                                  className={`min-h-[34px] rounded-md border px-3 py-1 font-medium transition-colors ${
                                    saveAddressLabel === lbl
                                      ? "border-forest bg-forest text-cream"
                                      : "border-sand bg-ivory text-forest hover:border-forest"
                                  }`}
                                >
                                  {lbl}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-xs text-espresso-muted">
                          সর্বোচ্চ ৩টি ঠিকানা ইতোমধ্যে সেভ করা আছে। নতুন ঠিকানা সেভ করতে প্রোফাইল থেকে পুরনো একটি মুছে ফেলুন।
                        </p>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg border border-sand bg-linen/50 px-4 py-3 text-sm text-espresso">
                      <p className="text-xs font-medium text-espresso-muted">
                        নির্বাচিত ডেলিভারি ঠিকানা
                      </p>
                      <p className="mt-1 font-medium text-forest">{address}</p>
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-espresso">
                      পছন্দের ডেলিভারি সময়
                    </label>
                    <div className="mt-2 grid grid-cols-3 gap-2">
                      {["যেকোনো সময়", "সকাল (১০টা–২টা)", "বিকাল (৩টা–৭টা)"].map(
                        (slot) => (
                          <button
                            key={slot}
                            type="button"
                            onClick={() => setDeliverySlot(slot)}
                            className={`rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                              deliverySlot === slot
                                ? "border-forest bg-forest text-cream"
                                : "border-sand bg-linen/50 text-espresso hover:border-forest"
                            }`}
                          >
                            {slot}
                          </button>
                        )
                      )}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="order-note"
                      className="block text-sm font-medium text-espresso"
                    >
                      অতিরিক্ত নির্দেশনা (ঐচ্ছিক)
                    </label>
                    <input
                      id="order-note"
                      type="text"
                      value={note}
                      onChange={(e) => setNote(e.target.value)}
                      placeholder="ডেলিভারি সময় বা অন্য কোনো নির্দেশনা"
                      className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-linen/50 px-3.5 text-sm text-espresso placeholder:text-espresso-muted focus:border-forest focus:outline-none"
                    />
                  </div>

                  <div className="flex items-center gap-2.5 rounded-lg border border-sand bg-photo-tile/60 px-3.5 py-2.5 text-xs text-espresso-muted">
                    <Clock className="h-4 w-4 shrink-0 text-terracotta" />
                    <span>
                      পেমেন্ট: <strong className="text-forest">ক্যাশ অন ডেলিভারি</strong> · আনুমানিক ডেলিভারি:{" "}
                      <strong className="text-forest">
                        {deliveryArea === "inside_dhaka"
                          ? "ঢাকায় ২৪–৪৮ ঘণ্টা"
                          : "ঢাকার বাইরে ৪৮–৭২ ঘণ্টা"}
                      </strong>
                    </span>
                  </div>

                  <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-between">
                    <button
                      type="button"
                      onClick={() => goToStep(1)}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-forest bg-ivory px-5 text-sm font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>পূর্ববর্তী ধাপ</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleProceedToReview}
                      className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-terracotta px-6 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                    >
                      <span>পরবর্তী ধাপ: অর্ডার প্রিভিউ</span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ================= STEP 3: PREVIEW & CONFIRM ================= */}
            {step === 3 && (
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
                <div className="space-y-5 lg:col-span-7">
                  {error && (
                    <div className="flex items-center gap-2 rounded-lg border border-red-300 border-l-4 border-l-red-600 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                      <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
                      <span>{error}</span>
                    </div>
                  )}

                  {/* Delivery Info Review */}
                  <div className="rounded-xl border border-sand bg-ivory p-5">
                    <div className="flex items-center justify-between border-b border-sand pb-3">
                      <h2 className="font-display text-lg font-semibold text-forest">
                        ডেলিভারি তথ্য
                      </h2>
                      <button
                        type="button"
                        onClick={() => goToStep(2)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>পরিবর্তন করুন</span>
                      </button>
                    </div>
                    <dl className="mt-3 space-y-2 text-sm">
                      <div className="flex justify-between gap-4">
                        <dt className="text-espresso-muted">নাম</dt>
                        <dd className="font-medium text-forest">{customerName}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-espresso-muted">মোবাইল নম্বর</dt>
                        <dd className="font-medium text-forest tabular-nums">{cleanedPhone}</dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-espresso-muted">ডেলিভারি এলাকা</dt>
                        <dd className="font-medium text-forest">
                          {deliveryArea === "inside_dhaka" ? "ঢাকার ভেতরে" : "ঢাকার বাইরে"}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-espresso-muted">সম্পূর্ণ ঠিকানা</dt>
                        <dd className="max-w-xs text-right font-medium text-forest">
                          {address}
                        </dd>
                      </div>
                      <div className="flex justify-between gap-4">
                        <dt className="text-espresso-muted">পছন্দের সময়</dt>
                        <dd className="font-medium text-forest">{deliverySlot}</dd>
                      </div>
                      {note.trim() && (
                        <div className="flex justify-between gap-4">
                          <dt className="text-espresso-muted">নির্দেশনা</dt>
                          <dd className="max-w-xs text-right font-medium text-forest">
                            {note}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </div>

                  {/* Products Review */}
                  <div className="rounded-xl border border-sand bg-ivory p-5">
                    <div className="flex items-center justify-between border-b border-sand pb-3">
                      <h2 className="font-display text-lg font-semibold text-forest">
                        অর্ডারকৃত পণ্যসমূহ ({toBn(items.length)})
                      </h2>
                      <button
                        type="button"
                        onClick={() => goToStep(1)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-terracotta hover:underline"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>পরিবর্তন করুন</span>
                      </button>
                    </div>
                    <ul className="mt-2 max-h-72 divide-y divide-sand/70 overflow-y-auto pr-4">
                      {items.map((item) => {
                        const isCombo = item.id >= 9000;
                        return (
                        <li
                          key={item.cartKey || item.id}
                          className="flex items-center justify-between gap-3 py-3 text-sm"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-md border border-sand bg-photo-tile">
                              <Image
                                src={isCombo ? COMBO_THUMBNAIL : item.thumbnail}
                                alt={item.name}
                                fill
                                sizes="44px"
                                className="object-contain p-1 mix-blend-multiply"
                              />
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-medium text-espresso">
                                {item.name}
                              </p>
                              <p className="text-xs text-espresso-muted tabular-nums">
                                {!isCombo && item.variantLabel ? `${item.variantLabel} · ` : ""}
                                ৳ {toBn(item.price)} × {toBn(item.quantity)}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 font-semibold text-forest tabular-nums">
                            ৳ {toBn(item.price * item.quantity)}
                          </span>
                        </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>

                {/* Final Confirm Box */}
                <aside className="rounded-xl border border-sand bg-ivory p-5 sm:p-6 lg:col-span-5">
                  <h2 className="font-display text-lg font-semibold text-forest">
                    চূড়ান্ত বিল সারাংশ
                  </h2>

                  <div className="mt-4 space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-espresso-muted">সাবটোটাল</span>
                      <span className="tabular-nums">৳ {toBn(subtotal)}</span>
                    </div>
                    {appliedCoupon && (
                      <div className="flex justify-between text-[#1F6E4A]">
                        <span>কুপন ছাড় ({appliedCoupon.code})</span>
                        <span className="tabular-nums">
                          -৳ {toBn(appliedCoupon.discount)}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className="text-espresso-muted">ডেলিভারি চার্জ</span>
                      <span className="tabular-nums">
                        {isFreeDelivery ? (
                          <span className="font-medium text-[#1F6E4A]">ফ্রি</span>
                        ) : (
                          `৳ ${toBn(deliveryCharge)}`
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-sand pt-3 text-base font-bold text-forest">
                      <span>সর্বমোট</span>
                      <span className="tabular-nums">৳ {toBn(total)}</span>
                    </div>
                  </div>

                  <p className="mt-3 text-xs text-espresso-muted">
                    পেমেন্ট পদ্ধতি: ক্যাশ অন ডেলিভারি (পণ্য হাতে পেয়ে পরিশোধ)
                  </p>

                  {/* Terms, Privacy & Return Policy Checkbox */}
                  <div className="mt-4">
                    {termsError && (
                      <div className="mb-2.5 flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                        <span className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-red-600 text-[10px] font-bold text-white">
                          !
                        </span>
                        <span>{termsError}</span>
                      </div>
                    )}
                    <label
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs leading-relaxed transition-colors ${
                        termsError
                          ? "border-red-400 bg-red-50/50 text-red-800"
                          : "border-transparent text-espresso-muted"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={agreedTerms}
                        onChange={(e) => {
                          setAgreedTerms(e.target.checked);
                          if (e.target.checked) setTermsError("");
                        }}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-forest"
                      />
                      <span>
                        আমি{" "}
                        <Link
                          href="/terms"
                          target="_blank"
                          className="font-medium text-forest underline hover:text-terracotta"
                        >
                          শর্তাবলি
                        </Link>
                        ,{" "}
                        <Link
                          href="/privacy"
                          target="_blank"
                          className="font-medium text-forest underline hover:text-terracotta"
                        >
                          গোপনীয়তা নীতি
                        </Link>{" "}
                        এবং{" "}
                        <Link
                          href="/return-policy"
                          target="_blank"
                          className="font-medium text-forest underline hover:text-terracotta"
                        >
                          রিটার্ন নীতি
                        </Link>{" "}
                        পড়েছি এবং সম্মত আছি
                      </span>
                    </label>
                  </div>

                  <div className="mt-4 flex flex-col gap-2.5">
                    <TurnstileWidget
                      onToken={setTurnstileToken}
                      resetKey={turnstileResetKey}
                    />
                    <div className="group relative">
                      <button
                        type="button"
                        disabled={submitting}
                        aria-disabled={!agreedTerms}
                        onClick={handleConfirmOrder}
                        className={`flex h-12 w-full items-center justify-center rounded-lg text-sm font-medium transition-colors ${
                          agreedTerms
                            ? "cursor-pointer bg-terracotta text-[#FFFDF8] hover:bg-forest hover:text-cream active:scale-[0.98]"
                            : "cursor-not-allowed border border-sand bg-sand/70 text-espresso-muted"
                        } disabled:opacity-60`}
                      >
                        {submitting ? "অর্ডার হচ্ছে..." : "অর্ডার কনফার্ম করুন"}
                      </button>

                      {!agreedTerms && (
                        <div className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-forest px-3 py-1.5 text-[11px] font-medium text-cream shadow-md group-hover:block">
                          প্রথমে উপরের শর্তাবলিতে টিক চিহ্ন দিন
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => goToStep(2)}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg border border-forest bg-ivory text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>পূর্ববর্তী ধাপে ফিরে যান</span>
                    </button>
                  </div>

                  {/* Trust Badges */}
                  <div className="mt-4 grid grid-cols-1 gap-2 border-t border-sand pt-4 text-xs text-espresso-muted">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 shrink-0 text-forest" />
                      <span>১০০% খাঁটি ও বাছাইকৃত পণ্যের নিশ্চয়তা</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Truck className="h-4 w-4 shrink-0 text-forest" />
                      <span>পণ্য হাতে পেয়ে যাচাই করে মূল্য পরিশোধ</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-forest" />
                      <span>সমস্যা থাকলে সহজ রিটার্ন ও সহায়তা সুবিধা</span>
                    </div>
                  </div>
                </aside>
              </div>
            )}
          </>
        )}
      </main>

      <Footer config={config} categories={categories} />

      {/* Mobile Sticky Action Bar */}
      {items.length > 0 && (
        <div className="fixed inset-x-0 bottom-16 z-40 border-t border-sand bg-ivory/95 px-4 py-2.5 backdrop-blur-sm md:bottom-0 lg:hidden">
          <div className="mx-auto flex max-w-lg items-center justify-between gap-3">
            <div>
              <span className="block text-[11px] text-espresso-muted">
                {step === 1 ? "আনুমানিক মোট" : "সর্বমোট"}
              </span>
              <span className="font-display text-lg font-bold text-forest tabular-nums">
                ৳ {toBn(total)}
              </span>
            </div>

            {step === 1 && (
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-terracotta px-4 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
              >
                <span>পরবর্তী ধাপ</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 2 && (
              <button
                type="button"
                onClick={handleProceedToReview}
                className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-lg bg-terracotta px-4 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
              >
                <span>প্রিভিউ দেখুন</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                disabled={submitting}
                aria-disabled={!agreedTerms}
                onClick={handleConfirmOrder}
                className={`inline-flex h-10 flex-1 items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors ${
                  agreedTerms
                    ? "cursor-pointer bg-terracotta text-[#FFFDF8] hover:bg-forest hover:text-cream"
                    : "cursor-not-allowed border border-sand bg-sand/70 text-espresso-muted"
                } disabled:opacity-60`}
              >
                {submitting ? "অর্ডার হচ্ছে..." : "অর্ডার কনফার্ম করুন"}
              </button>
            )}
          </div>
        </div>
      )}

      <MobileBottomNav config={config} />

      {/* Inline Coupons Modal */}
      {showCouponsModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowCouponsModal(false);
          }}
        >
          <div role="dialog" aria-modal="true" className="max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-2xl border border-sand bg-ivory p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-sand pb-3">
              <div>
                <h3 className="font-display text-lg font-semibold text-forest">
                  সব কুপন ও ছাড়
                </h3>
                <p className="text-xs text-espresso-muted">
                  পছন্দের কুপনটি সরাসরি এই অর্ডারে প্রয়োগ করুন
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCouponsModal(false)}
                aria-label="বন্ধ করুন"
                className="rounded-lg p-1.5 text-espresso-muted hover:bg-photo-tile hover:text-forest"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 space-y-2.5">
              {availableCoupons.map((c) => {
                const eligible = subtotal >= c.minSubtotal;
                return (
                  <div
                    key={c.code}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-linen/60 p-3.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-photo-tile px-2 py-0.5 font-mono text-xs font-bold text-forest">
                          {c.code}
                        </span>
                        <span className="text-xs font-semibold text-terracotta">
                          {c.badge}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-forest">
                        {c.title}
                      </p>
                      <p className="text-[11px] text-espresso-muted">
                        {c.condition}
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={!eligible}
                      onClick={() => {
                        applyCouponCode(c.code);
                        setShowCouponsModal(false);
                      }}
                      className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-forest px-3.5 text-xs font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:cursor-not-allowed disabled:bg-sand/70 disabled:text-espresso-muted"
                    >
                      {eligible ? "প্রয়োগ করুন" : "শর্ত পূরণ হয়নি"}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
