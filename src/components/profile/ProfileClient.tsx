"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  CheckCircle2,
  LogOut,
  MapPin,
  Package,
  Plus,
  Star,
  Trash2,
  User,
} from "lucide-react";
import { CustomSelect } from "@/components/common/CustomSelect";
import {
  customerLogoutAction,
  deleteCustomerAddressAction,
  saveCustomerAddressAction,
  setDefaultCustomerAddressAction,
  updateCustomerProfileAction,
} from "@/app/actions/customer-auth";
import {
  BdAddressSelector,
  type BdAddressValue,
} from "@/components/address/BdAddressSelector";
import { CustomerLoginPanel } from "@/components/auth/CustomerLoginPanel";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { CUSTOM_UNION_OPTION, formatFullBdAddress } from "@/lib/bd-locations";
import type { CustomerUser } from "@/lib/customer-auth";
import type { CustomerAddressRecord, OrderRecord } from "@/lib/db";
import { toBn } from "@/lib/format";
import type { Category, Product, SiteConfig } from "@/types";

const MAX_ADDRESSES = 3;

interface ProfileClientProps {
  config: SiteConfig;
  categories: Category[];
  products: Product[];
  initialCustomer: CustomerUser | null;
  initialAddresses: CustomerAddressRecord[];
  initialOrders: OrderRecord[];
  auth0Configured: boolean;
}

const EMPTY_ADDR: BdAddressValue = {
  division: "",
  district: "",
  thana: "",
  unionName: "",
  detailAddress: "",
};

const STATUS_BN: Record<string, string> = {
  pending: "গৃহীত",
  confirmed: "কনফার্মড",
  shipped: "ডেলিভারিতে",
  delivered: "সম্পন্ন",
  cancelled: "বাতিল",
};

export function ProfileClient({
  config,
  categories,
  products,
  initialCustomer,
  initialAddresses,
  initialOrders,
  auth0Configured,
}: ProfileClientProps) {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerUser | null>(initialCustomer);
  const [addresses, setAddresses] =
    useState<CustomerAddressRecord[]>(initialAddresses);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [isPending, startTransition] = useTransition();

  // New Address Form State
  const [showAddForm, setShowAddForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState("বাসা");
  const [addrName, setAddrName] = useState(initialCustomer?.name || "");
  const [addrPhone, setAddrPhone] = useState(initialCustomer?.phone || "");
  const [addrArea, setAddrArea] = useState<"inside_dhaka" | "outside_dhaka">(
    "inside_dhaka"
  );
  const [addrValue, setAddrValue] = useState<BdAddressValue>(EMPTY_ADDR);

  const flash = (msg: string, isErr = false) => {
    if (isErr) {
      setError(msg);
      setNotice("");
    } else {
      setNotice(msg);
      setError("");
    }
    window.setTimeout(() => {
      setNotice("");
      setError("");
    }, 4000);
  };

  const handleSaveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUnion =
      addrValue.unionName === CUSTOM_UNION_OPTION
        ? ""
        : addrValue.unionName.trim();
    if (!addrValue.division || !addrValue.district || !addrValue.thana || !cleanUnion) {
      flash("বিভাগ, জেলা, থানা এবং ইউনিয়ন নির্বাচন করুন", true);
      return;
    }
    startTransition(async () => {
      const res = await saveCustomerAddressAction({
        label: addrLabel,
        recipientName: addrName,
        phone: addrPhone,
        division: addrValue.division,
        district: addrValue.district,
        thana: addrValue.thana,
        unionName: cleanUnion,
        detailAddress: addrValue.detailAddress,
        deliveryArea: addrArea,
      });
      if (!res.ok) {
        flash(res.error || "ঠিকানা সেভ করা যায়নি", true);
        return;
      }
      if (res.addresses) setAddresses(res.addresses);
      setAddrValue(EMPTY_ADDR);
      setShowAddForm(false);
      flash("নতুন ডেলিভারি ঠিকানা সফলভাবে সেভ হয়েছে");
    });
  };

  return (
    <div className="flex min-h-screen flex-col bg-linen text-espresso">
      <Header config={config} products={products} categories={categories} />

      <section className="bg-forest text-cream">
        <div className="mx-auto max-w-5xl px-4 py-10 text-center sm:px-6 lg:py-12">
          <h1 className="font-display text-3xl font-semibold sm:text-4xl">
            আমার প্রোফাইল
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-cream/85 sm:text-base">
            আপনার ব্যক্তিগত তথ্য, সেভ করা ডেলিভারি ঠিকানা এবং অর্ডার ইতিহাস পরিচালনা করুন
          </p>
        </div>
      </section>

      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8 pb-24 sm:px-6 lg:py-12 lg:pb-12">
        {!customer ? (
          <div className="mx-auto grid max-w-4xl grid-cols-1 overflow-hidden rounded-2xl border border-sand bg-ivory shadow-sm lg:grid-cols-12">
            {/* Left Editorial Brand Panel */}
            <div className="relative flex flex-col justify-between overflow-hidden bg-forest p-7 text-cream sm:p-8 lg:col-span-5">
              <Image
                src="/images/naturique-collection.jpg"
                alt="Naturique প্রাকৃতিক ভাণ্ডার"
                fill
                className="object-cover opacity-25"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-forest/85 via-forest/80 to-forest-dark/95" />

              <div className="relative z-10">
                <Image
                  src="/images/logo-naturique-white.png"
                  alt="Naturique"
                  width={136}
                  height={44}
                  className="h-8 w-auto object-contain"
                />
                <h2 className="mt-6 font-display text-2xl font-semibold leading-snug text-cream">
                  খাঁটি পণ্যের সহজ অর্ডার অভিজ্ঞতা
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-cream/80">
                  একবার লগইন করেই বারবার ঠিকানা না লিখে দ্রুত অর্ডার সম্পন্ন করুন
                </p>
              </div>

              <div className="relative z-10 mt-8 space-y-3 border-t border-cream/20 pt-5 text-sm text-cream/90">
                <div className="flex items-center gap-2.5">
                  <MapPin className="h-4 w-4 shrink-0 text-honey" />
                  <span>সর্বোচ্চ ৩টি সেভ করা ডেলিভারি ঠিকানা</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-honey" />
                  <span>চেকআউটে স্বয়ংক্রিয় নাম ও ঠিকানা পূরণ</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Package className="h-4 w-4 shrink-0 text-honey" />
                  <span>সব অর্ডারের ইতিহাস ও লাইভ ট্র্যাকিং</span>
                </div>
              </div>
            </div>

            {/* Right Clean Login Form */}
            <div className="lg:col-span-7">
              <CustomerLoginPanel
                embedded
                auth0Configured={auth0Configured}
                returnTo="/profile"
                title="প্রোফাইলে লগইন করুন"
                subtitle="মোবাইল OTP, পাসওয়ার্ড অথবা Google দিয়ে দ্রুত লগইন করুন"
                onSuccess={(loggedIn, loadedAddresses, loadedOrders) => {
                  setCustomer(loggedIn);
                  setAddresses(loadedAddresses ?? []);
                  setOrders(loadedOrders ?? []);
                  setAddrName(loggedIn.name);
                  setAddrPhone(loggedIn.phone || "");
                  router.refresh();
                }}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {notice && (
              <div className="flex items-center gap-2 rounded-lg border border-forest/30 bg-ivory px-4 py-3 text-sm font-medium text-forest">
                <CheckCircle2 className="h-4 w-4 text-[#1F6E4A]" />
                <span>{notice}</span>
              </div>
            )}
            {error && (
              <div className="rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-800">
                {error}
              </div>
            )}

            {/* Profile Card */}
            <section className="rounded-2xl border border-sand bg-ivory p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
                <div className="flex items-center gap-3">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-forest text-cream">
                    <User className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="font-display text-lg font-semibold text-forest">
                      {customer.name || "সম্মানিত গ্রাহক"}
                    </h2>
                    <p className="text-xs text-espresso-muted">
                      {customer.phone || customer.email} · লগইন মাধ্যম:{" "}
                      {customer.auth_provider === "otp"
                        ? "মোবাইল OTP"
                        : customer.auth_provider === "google"
                        ? "Google"
                        : customer.auth_provider === "password"
                        ? "পাসওয়ার্ড"
                        : "Facebook"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    startTransition(async () => {
                      await customerLogoutAction();
                      setCustomer(null);
                      setAddresses([]);
                      setOrders([]);
                      router.refresh();
                    });
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-sand bg-linen px-3.5 text-xs font-medium text-forest transition-colors hover:border-terracotta hover:text-terracotta"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  <span>লগআউট</span>
                </button>
              </div>

              <form
                action={(formData) => {
                  startTransition(async () => {
                    const res = await updateCustomerProfileAction(formData);
                    if (!res.ok) {
                      flash(res.error || "আপডেট করা যায়নি", true);
                      return;
                    }
                    if (res.customer) setCustomer(res.customer);
                    flash("প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে");
                  });
                }}
                className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3"
              >
                <div>
                  <label className="block text-xs font-medium text-espresso-muted">
                    আপনার নাম
                  </label>
                  <input
                    name="name"
                    type="text"
                    required
                    defaultValue={customer.name}
                    placeholder="পূর্ণ নাম লিখুন"
                    className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-espresso-muted">
                    মোবাইল নম্বর
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    defaultValue={customer.phone || ""}
                    placeholder="017XXXXXXXX"
                    className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-espresso-muted">
                    ইমেইল (ঐচ্ছিক)
                  </label>
                  <input
                    name="email"
                    type="email"
                    defaultValue={customer.email || ""}
                    placeholder="example@email.com"
                    className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    disabled={isPending}
                    className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-cream transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
                  >
                    প্রোফাইল সেভ করুন
                  </button>
                </div>
              </form>
            </section>

            {/* Saved Addresses Section (Max 3) */}
            <section className="rounded-2xl border border-sand bg-ivory p-5 sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand pb-4">
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5 text-terracotta" />
                  <div>
                    <h2 className="font-display text-lg font-semibold text-forest">
                      সেভ করা ডেলিভারি ঠিকানা ({toBn(addresses.length)}/{toBn(MAX_ADDRESSES)})
                    </h2>
                    <p className="text-xs text-espresso-muted">
                      সর্বোচ্চ ৩টি ঠিকানা সংরক্ষণ করতে পারবেন — চেকআউটে ড্রপডাউন থেকে সরাসরি বেছে নেওয়া যাবে
                    </p>
                  </div>
                </div>

                {addresses.length < MAX_ADDRESSES && !showAddForm && (
                  <button
                    type="button"
                    onClick={() => {
                      setAddrName(customer.name || "");
                      setAddrPhone(customer.phone || "");
                      setShowAddForm(true);
                    }}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-terracotta px-4 text-xs font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream"
                  >
                    <Plus className="h-4 w-4" />
                    <span>নতুন ঠিকানা যোগ করুন</span>
                  </button>
                )}
              </div>

              {showAddForm && (
                <form
                  onSubmit={handleSaveAddress}
                  className="mt-4 space-y-4 rounded-xl border border-sand bg-linen/50 p-4 sm:p-5"
                >
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <div>
                      <label className="block text-sm font-medium text-espresso">
                        ঠিকানার ধরন
                      </label>
                      <CustomSelect
                        value={addrLabel}
                        onChange={(val) => setAddrLabel(val)}
                        options={[
                          { value: "বাসা", label: "বাসা" },
                          { value: "অফিস", label: "অফিস" },
                          { value: "অন্যান্য", label: "অন্যান্য" },
                        ]}
                        wrapperClassName="mt-1.5"
                        className="h-11 rounded-lg border border-sand bg-ivory px-3 text-sm text-espresso focus:border-forest focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-espresso">
                        প্রাপকের নাম *
                      </label>
                      <input
                        type="text"
                        required
                        value={addrName}
                        onChange={(e) => setAddrName(e.target.value)}
                        placeholder="পূর্ণ নাম"
                        className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-ivory px-3.5 text-sm focus:border-forest focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-espresso">
                        মোবাইল নম্বর *
                      </label>
                      <input
                        type="tel"
                        required
                        value={addrPhone}
                        onChange={(e) => setAddrPhone(e.target.value)}
                        placeholder="017XXXXXXXX"
                        className="mt-1.5 h-11 w-full rounded-lg border border-sand bg-ivory px-3.5 text-sm tabular-nums focus:border-forest focus:outline-none"
                      />
                    </div>
                  </div>

                  <BdAddressSelector
                    value={addrValue}
                    onChange={setAddrValue}
                    onAutoDeliveryArea={setAddrArea}
                  />

                  <div className="flex flex-wrap justify-end gap-2.5">
                    <button
                      type="button"
                      onClick={() => setShowAddForm(false)}
                      className="inline-flex h-10 items-center justify-center rounded-lg border border-sand bg-ivory px-4 text-xs font-medium text-forest hover:border-forest"
                    >
                      বাতিল
                    </button>
                    <button
                      type="submit"
                      disabled={isPending}
                      className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-xs font-medium text-cream hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
                    >
                      ঠিকানা সেভ করুন
                    </button>
                  </div>
                </form>
              )}

              {addresses.length === 0 && !showAddForm ? (
                <p className="py-8 text-center text-sm text-espresso-muted">
                  এখনো কোনো ডেলিভারি ঠিকানা সেভ করা নেই।
                </p>
              ) : (
                <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`rounded-xl border p-4 ${
                        addr.is_default
                          ? "border-forest bg-photo-tile/60"
                          : "border-sand bg-linen/40"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded bg-forest px-2 py-0.5 text-[11px] font-medium text-cream">
                            {addr.label}
                          </span>
                          {addr.is_default && (
                            <span className="inline-flex items-center gap-1 rounded bg-[#1F6E4A]/15 px-2 py-0.5 text-[11px] font-medium text-[#1F6E4A]">
                              <Star className="h-3 w-3 fill-current" />
                              ডিফল্ট
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await deleteCustomerAddressAction(addr.id);
                              if (res.ok && res.addresses) {
                                setAddresses(res.addresses);
                                flash("ঠিকানা মুছে ফেলা হয়েছে");
                              }
                            });
                          }}
                          className="rounded p-1 text-espresso-muted hover:text-terracotta"
                          aria-label="ঠিকানা মুছুন"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                      <p className="mt-2 text-sm font-semibold text-forest">
                        {addr.recipient_name} ·{" "}
                        <span className="font-normal tabular-nums">
                          {addr.phone}
                        </span>
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-espresso-muted">
                        {formatFullBdAddress({
                          detailAddress: addr.detail_address,
                          unionName: addr.union_name,
                          thana: addr.thana,
                          district: addr.district,
                          division: addr.division,
                        })}
                      </p>
                      {!addr.is_default && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await setDefaultCustomerAddressAction(
                                addr.id
                              );
                              if (res.ok && res.addresses) {
                                setAddresses(res.addresses);
                                flash("ডিফল্ট ঠিকানা পরিবর্তন হয়েছে");
                              }
                            });
                          }}
                          className="mt-2.5 text-xs font-medium text-terracotta hover:underline"
                        >
                          ডিফল্ট ঠিকানা হিসেবে সেট করুন
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {addresses.length >= MAX_ADDRESSES && (
                <p className="mt-3 text-xs text-espresso-muted">
                  সর্বোচ্চ ৩টি ঠিকানা পূর্ণ হয়েছে। নতুন ঠিকানা যোগ করতে উপরের যেকোনো একটি মুছে ফেলুন।
                </p>
              )}
            </section>

            {/* Order History */}
            <section className="rounded-2xl border border-sand bg-ivory p-5 sm:p-6">
              <div className="flex items-center gap-2 border-b border-sand pb-4">
                <Package className="h-5 w-5 text-forest" />
                <h2 className="font-display text-lg font-semibold text-forest">
                  আমার অর্ডারসমূহ ({toBn(orders.length)})
                </h2>
              </div>

              {orders.length === 0 ? (
                <div className="py-8 text-center">
                  <p className="text-sm text-espresso-muted">
                    এখনো কোনো অর্ডার করা হয়নি।
                  </p>
                  <Link
                    href="/shop"
                    className="mt-3 inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-xs font-medium text-cream hover:bg-terracotta hover:text-[#FFFDF8]"
                  >
                    শপ দেখুন
                  </Link>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {orders.map((ord) => (
                    <div
                      key={ord.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-linen/50 p-4 text-sm"
                    >
                      <div>
                        <p className="font-mono text-xs font-bold text-forest">
                          {ord.order_code}
                        </p>
                        <p className="mt-0.5 text-xs text-espresso-muted">
                          {ord.items.map((i) => `${i.product_name} × ${toBn(i.quantity)}`).join(", ")}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="rounded-full bg-forest/10 px-2.5 py-0.5 text-xs font-medium text-forest">
                          {STATUS_BN[ord.status] || ord.status}
                        </span>
                        <span className="font-semibold text-forest tabular-nums">
                          ৳ {toBn(ord.total)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <Footer config={config} categories={categories} />
      <MobileBottomNav config={config} />
    </div>
  );
}
