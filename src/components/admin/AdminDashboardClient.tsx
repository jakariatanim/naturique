"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { Download, LogOut, Menu, Pencil, Plus, Printer, Search, Trash2, X } from "lucide-react";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import { logoutAction } from "@/app/actions/auth";
import { updateOrderStatusAction } from "@/app/actions/orders";
import {
  deleteProductAction,
  updateProductPriceStockAction,
} from "@/app/actions/products";
import {
  deleteComplaintAction,
  deleteContactMessageAction,
  pruneOldComplaintsAction,
  pruneOldContactMessagesAction,
  updateComplaintStatusAction,
  updateContactMessageStatusAction,
} from "@/app/actions/support";
import {
  deleteReviewAction,
  updateReviewStatusAction,
} from "@/app/actions/reviews";
import {
  createCouponAction,
  deleteCouponAction,
  toggleCouponActiveAction,
} from "@/app/actions/coupons";
import { StarRatingDisplay } from "@/components/common/StarRating";
import { CustomSelect } from "@/components/common/CustomSelect";
import { AdminSettingsView } from "@/components/admin/AdminSettingsView";
import { AdminHomepageBuilder } from "@/components/admin/AdminHomepageBuilder";
import { AdminCombosManager } from "@/components/admin/AdminCombosManager";
import { AdminOffersManager } from "@/components/admin/AdminOffersManager";
import { AdminCustomerModal, type ProfileModalData } from "@/components/admin/AdminCustomerModal";
import { AdminInvoiceModal } from "@/components/admin/AdminInvoiceModal";
import { ProductEditorModal } from "@/components/admin/ProductEditorModal";
import { toBn } from "@/lib/format";
import {
  ROLE_META,
  hasPermission,
  mergeRolePermissions,
  type AdminRole,
} from "@/lib/permissions";
import type {
  AdminCustomerRecord,
  ComplaintRecord,
  ContactMessageRecord,
  CouponRecord,
  OrderRecord,
  ReviewRecord,
  SecurityLogRecord,
  StaffUserRecord,
} from "@/lib/db";
import type { Category, Product } from "@/types";

interface AdminDashboardClientProps {
  adminId: number;
  adminName: string;
  adminEmail: string;
  adminRole: AdminRole;
  adminAvatarUrl?: string;
  adminBio?: string;
  totpEnabled: boolean;
  securityLogs: SecurityLogRecord[];
  staffUsers: StaffUserRecord[];
  customers: AdminCustomerRecord[];
  orders: OrderRecord[];
  products: Product[];
  categories: Category[];
  settings: Record<string, string>;
  contactMessages: ContactMessageRecord[];
  complaints: ComplaintRecord[];
  reviews: ReviewRecord[];
  coupons: CouponRecord[];
}

type TabKey =
  | "orders"
  | "customers"
  | "products"
  | "homepage"
  | "combos"
  | "offers"
  | "coupons"
  | "messages"
  | "complaints"
  | "reviews"
  | "settings";

const ORDER_STATUS_OPTIONS = [
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "cancelled", label: "Cancelled" },
];

export function AdminDashboardClient({
  adminId,
  adminName,
  adminEmail,
  adminRole,
  adminAvatarUrl = "",
  adminBio = "",
  totpEnabled,
  securityLogs,
  staffUsers,
  customers,
  orders,
  products,
  categories,
  settings,
  contactMessages,
  complaints,
  reviews,
  coupons,
}: AdminDashboardClientProps) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("orders");
  const [message, setMessage] = useState("");
  const [isPending, startTransition] = useTransition();
  const [categoryList, setCategoryList] = useState<Category[]>(categories);
  const [selectedProductCat, setSelectedProductCat] = useState<string>("all");
  const [editorState, setEditorState] = useState<{
    mode: "create" | "edit";
    product?: Product;
  } | null>(null);
  const [messageFilter, setMessageFilter] = useState<"all" | "new" | "read" | "replied">("all");
  const [complaintFilter, setComplaintFilter] = useState<"active" | "resolved" | "all">("active");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>("all");
  const [profileModal, setProfileModal] = useState<ProfileModalData | null>(null);
  const [invoiceOrder, setInvoiceOrder] = useState<OrderRecord | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const openCustomerProfile = (opts: {
    name: string;
    phone?: string;
    email?: string;
    avatar_url?: string;
    location?: string;
  }) => {
    const matched = customers.find(
      (c) =>
        (opts.phone && c.phone && c.phone === opts.phone) ||
        (opts.email && c.email && c.email.toLowerCase() === opts.email.toLowerCase())
    );
    if (matched) {
      setProfileModal({
        name: matched.name || opts.name,
        phone: matched.phone || opts.phone,
        email: matched.email || opts.email,
        avatar_url: matched.avatar_url || opts.avatar_url,
        location: opts.location,
        auth_provider: matched.auth_provider,
        registered: true,
        order_count: matched.order_count,
        total_spent: matched.total_spent,
        addresses: matched.addresses,
        recent_orders: matched.recent_orders,
      });
      return;
    }
    const guestOrders = opts.phone
      ? orders.filter((o) => o.phone === opts.phone)
      : [];
    setProfileModal({
      name: opts.name,
      phone: opts.phone,
      email: opts.email,
      avatar_url: opts.avatar_url,
      location: opts.location,
      registered: false,
      order_count: guestOrders.length,
      total_spent: guestOrders
        .filter((o) => o.status !== "cancelled")
        .reduce((s, o) => s + o.total, 0),
      recent_orders: guestOrders.slice(0, 10).map((o) => ({
        order_code: o.order_code,
        total: o.total,
        status: o.status,
        created_at: o.created_at,
      })),
    });
  };

  const DEMO_SENDER_AVATARS: Record<string, string> = {
    "ফারহানা আক্তার": "/images/reviews/avatar-female-1.jpg",
    "নুসরাত জাহান": "/images/reviews/avatar-female-1.jpg",
    "সাদিয়া ইসলাম": "/images/reviews/avatar-senior-female.jpg",
    "কামরুল হাসান": "/images/reviews/avatar-male-1.jpg",
    "রাশেদুল করিম": "/images/reviews/avatar-male-2.jpg",
    "তানভীর আহমেদ": "/images/reviews/avatar-senior-male.jpg",
    "ইমরান হোসেন": "/images/reviews/avatar-male-2.jpg",
    "মাহমুদুল হক": "/images/reviews/avatar-senior-male.jpg",
  };

  const getAvatarForSender = (
    phone?: string,
    email?: string,
    fallback?: string,
    senderName?: string
  ) => {
    const matched = customers.find(
      (c) =>
        (phone && c.phone && c.phone === phone) ||
        (email && c.email && c.email.toLowerCase() === email.toLowerCase())
    );
    return (
      matched?.avatar_url ||
      fallback ||
      (senderName ? DEMO_SENDER_AVATARS[senderName] : "") ||
      ""
    );
  };

  const filteredOrders = orders.filter((o) => {
    if (orderStatusFilter !== "all" && o.status !== orderStatusFilter) return false;
    if (orderSearch.trim()) {
      const q = orderSearch.trim().toLowerCase();
      return (
        o.order_code.toLowerCase().includes(q) ||
        o.customer_name.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const exportOrdersCsv = () => {
    const headers = [
      "Order Code",
      "Date",
      "Customer",
      "Phone",
      "Subtotal",
      "Discount",
      "Delivery Charge",
      "Total",
      "Status",
    ];
    const rows = filteredOrders.map((o) => [
      o.order_code,
      o.created_at,
      `"${o.customer_name.replace(/"/g, '""')}"`,
      o.phone,
      o.subtotal,
      o.discount_amount,
      o.delivery_charge,
      o.total,
      o.status,
    ]);
    const csv = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `naturique-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    notify("বিক্রয় রিপোর্ট (CSV) ডাউনলোড হয়েছে");
  };

  const filteredProducts =
    selectedProductCat === "all"
      ? products
      : products.filter((p) => p.category_slugs.includes(selectedProductCat));

  const costMap = new Map<number, number>();
  for (const p of products) {
    if (p.cost_price && p.cost_price > 0) costMap.set(p.id, p.cost_price);
  }
  const activeOrders = orders.filter((o) => o.status !== "cancelled");
  let estimatedCostTotal = 0;
  let revenueWithCost = 0;
  for (const o of activeOrders) {
    for (const item of o.items) {
      const unitCost = costMap.get(item.product_id);
      if (unitCost !== undefined) {
        estimatedCostTotal += unitCost * item.quantity;
        revenueWithCost += item.line_total;
      }
    }
  }
  const estimatedProfit = revenueWithCost - estimatedCostTotal;

  const filteredMessages =
    messageFilter === "all"
      ? contactMessages
      : contactMessages.filter((m) => m.status === messageFilter);

  const filteredComplaints =
    complaintFilter === "all"
      ? complaints
      : complaintFilter === "resolved"
        ? complaints.filter((c) => c.status === "resolved")
        : complaints.filter((c) => c.status !== "resolved");

  const activeComplaintsCount = complaints.filter((c) => c.status !== "resolved").length;
  const customPerms = mergeRolePermissions(settings.role_permissions_json);

  const pendingOrders = orders.filter((o) => o.status === "pending").length;
  const totalSales = orders
    .filter((o) => o.status !== "cancelled")
    .reduce((sum, o) => sum + o.total, 0);

  const notify = (text: string) => {
    setMessage(text);
    window.setTimeout(() => setMessage(""), 3000);
  };

  const adminTabs = (
    [
      {
        key: "orders",
        label: `অর্ডার (${toBn(orders.length)})`,
        show: hasPermission(adminRole, "orders:view", customPerms),
      },
      {
        key: "customers",
        label: `কাস্টমার (${toBn(customers.length)})`,
        show: hasPermission(adminRole, "orders:view", customPerms),
      },
      {
        key: "products",
        label: `পণ্য (${toBn(products.length)})`,
        show: hasPermission(adminRole, "products:view", customPerms),
      },
      {
        key: "homepage",
        label: "হোমপেজ",
        show: hasPermission(adminRole, "settings:manage", customPerms),
      },
      {
        key: "combos",
        label: "কম্বো",
        show: hasPermission(adminRole, "products:manage", customPerms),
      },
      {
        key: "offers",
        label: "বিশেষ ছাড়",
        show: hasPermission(adminRole, "products:manage", customPerms),
      },
      {
        key: "coupons",
        label: `কুপন (${toBn(coupons.length)})`,
        show: hasPermission(adminRole, "coupons:manage", customPerms),
      },
      {
        key: "messages",
        label: `বার্তা (${toBn(contactMessages.length)})`,
        show: hasPermission(adminRole, "messages:manage", customPerms),
      },
      {
        key: "complaints",
        label: `অভিযোগ (${toBn(activeComplaintsCount)})`,
        show: hasPermission(adminRole, "complaints:manage", customPerms),
      },
      {
        key: "reviews",
        label: `রিভিউ (${toBn(reviews.length)})`,
        show: hasPermission(adminRole, "reviews:manage", customPerms),
      },
      {
        key: "settings",
        label: "সেটিংস",
        show: true,
      },
    ] as const
  ).filter((t) => t.show);

  const activeTabLabel =
    adminTabs.find((t) => t.key === activeTab)?.label || "অ্যাডমিন প্যানেল";

  return (
    <div className="min-h-dvh bg-linen text-espresso">
      {/* Clean Admin Header */}
      <header className="sticky top-0 z-30 border-b border-sand bg-ivory/95 backdrop-blur-sm">
        <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-2.5 sm:gap-4">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="অ্যাডমিন মেনু"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sand bg-linen/60 text-forest transition-colors hover:bg-forest hover:text-ivory lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4.5 w-4.5" strokeWidth={1.8} />
              ) : (
                <Menu className="h-4.5 w-4.5" strokeWidth={1.8} />
              )}
            </button>
            <Link href="/">
              <Image
                src="/images/logo-naturique.png"
                alt="Naturique"
                width={128}
                height={40}
                className="h-7 w-auto object-contain sm:h-8"
              />
            </Link>
            <span className="hidden border-l border-sand pl-4 text-sm font-medium text-espresso-muted sm:inline">
              অ্যাডমিন প্যানেল
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <span className="hidden items-center gap-2 text-xs text-espresso-muted md:inline-flex">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-[11px] font-semibold text-ivory">
                {adminAvatarUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={adminAvatarUrl}
                    alt={adminName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  (adminName || "A").slice(0, 1).toUpperCase()
                )}
              </span>
              <span className="font-medium text-espresso">{adminName}</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${ROLE_META[adminRole].badgeClass}`}
              >
                {ROLE_META[adminRole].label.split(" ")[0]}
              </span>
            </span>
            <Link
              href="/"
              className="rounded-lg border border-forest bg-ivory px-2.5 py-1.5 text-[11px] font-medium text-forest transition-colors hover:bg-forest hover:text-cream sm:px-3 sm:text-xs"
            >
              স্টোর
              <span className="hidden sm:inline"> দেখুন</span>
            </Link>
            <form action={logoutAction}>
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-forest px-2.5 py-1.5 text-[11px] font-medium text-ivory hover:bg-terracotta hover:text-[#FFFDF8] sm:gap-1.5 sm:px-3 sm:text-xs"
              >
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.6} />
                <span>লগআউট</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Mobile Hamburger Menu Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-espresso/45 backdrop-blur-[1px]"
            onClick={() => setMobileMenuOpen(false)}
          />
          <nav className="relative z-10 flex h-fit max-h-[85dvh] w-[65%] max-w-[260px] flex-col overflow-y-auto rounded-br-2xl border-b border-r border-sand bg-ivory shadow-xl">
            <div className="flex items-center justify-between border-b border-sand bg-linen/70 px-3.5 py-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-[11px] font-semibold text-ivory">
                  {adminAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={adminAvatarUrl}
                      alt={adminName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (adminName || "A").slice(0, 1).toUpperCase()
                  )}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-espresso">{adminName}</p>
                  <p className="truncate text-[10px] text-espresso-muted">
                    {ROLE_META[adminRole].label.split(" ")[0]}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="বন্ধ করুন"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-sand bg-ivory text-espresso hover:bg-forest hover:text-ivory"
              >
                <X className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-1.5 p-2.5">
              {adminTabs.map((tab) => {
                const isActive = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.key);
                      setMobileMenuOpen(false);
                    }}
                    className={`rounded-lg border px-2 py-2.5 text-center text-xs font-medium transition-colors ${
                      isActive
                        ? "border-forest bg-forest text-ivory"
                        : "border-sand bg-linen/50 text-espresso hover:border-forest hover:bg-linen"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-3 py-3.5 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
        {message && (
          <div className="mb-3.5 rounded-lg border border-forest/30 bg-ivory px-3.5 py-2.5 text-xs font-medium text-forest sm:mb-5 sm:px-4 sm:py-3 sm:text-sm">
            {message}
          </div>
        )}

        {/* Slim Compact Stats Row */}
        <section className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-5">
          <div className="flex items-center justify-between gap-2 rounded-lg border border-sand bg-ivory px-3 py-2 sm:block sm:rounded-xl sm:p-4">
            <p className="text-[11px] leading-tight text-espresso-muted sm:text-xs">মোট অর্ডার</p>
            <p className="font-display text-base font-semibold text-forest tabular-nums sm:mt-1 sm:text-2xl">
              {toBn(orders.length)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-sand bg-ivory px-3 py-2 sm:block sm:rounded-xl sm:p-4">
            <p className="text-[11px] leading-tight text-espresso-muted sm:text-xs">পেন্ডিং অর্ডার</p>
            <p className="font-display text-base font-semibold text-terracotta tabular-nums sm:mt-1 sm:text-2xl">
              {toBn(pendingOrders)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-sand bg-ivory px-3 py-2 sm:block sm:rounded-xl sm:p-4">
            <p className="text-[11px] leading-tight text-espresso-muted sm:text-xs">মোট বিক্রয়</p>
            <p className="font-display text-base font-semibold text-forest tabular-nums sm:mt-1 sm:text-2xl">
              ৳{toBn(totalSales)}
            </p>
          </div>
          <div className="flex items-center justify-between gap-2 rounded-lg border border-sand bg-ivory px-3 py-2 sm:block sm:rounded-xl sm:p-4">
            <div className="min-w-0">
              <p className="text-[11px] leading-tight text-espresso-muted sm:text-xs">মোট লাভ</p>
              {revenueWithCost === 0 && (
                <p className="hidden text-[10px] text-espresso-muted sm:block">
                  পণ্যে কেনা মূল্য দিন
                </p>
              )}
            </div>
            <p className="font-display text-base font-semibold text-forest tabular-nums sm:mt-1 sm:text-2xl">
              {revenueWithCost > 0 ? `৳${toBn(estimatedProfit)}` : "—"}
            </p>
          </div>
          <div className="col-span-2 flex items-center justify-between gap-2 rounded-lg border border-sand bg-ivory px-3 py-2 sm:block sm:rounded-xl sm:p-4 lg:col-span-1">
            <p className="text-[11px] leading-tight text-espresso-muted sm:text-xs">মোট প্রোডাক্ট</p>
            <p className="font-display text-base font-semibold text-espresso tabular-nums sm:mt-1 sm:text-2xl">
              {toBn(products.length)}
            </p>
          </div>
        </section>

        {/* Mobile Active Section Selector Bar (opens Hamburger Drawer) */}
        <div className="mt-3.5 flex items-center justify-between rounded-lg border border-sand bg-ivory px-3 py-2 lg:hidden">
          <p className="text-xs font-semibold text-forest">
            বর্তমান সেকশন: <span className="text-espresso">{activeTabLabel}</span>
          </p>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-forest/30 bg-linen/70 px-2.5 py-1 text-[11px] font-medium text-forest hover:bg-forest hover:text-ivory"
          >
            <Menu className="h-3.5 w-3.5" strokeWidth={1.8} />
            মেনু
          </button>
        </div>

        {/* Desktop Tabs */}
        <div className="no-scrollbar mt-7 hidden gap-2 overflow-x-auto border-b border-sand lg:flex">
          {adminTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setActiveTab(tab.key)}
              className={`relative shrink-0 px-4 py-2.5 text-sm font-medium transition-colors ${
                activeTab === tab.key
                  ? "text-forest"
                  : "text-espresso-muted hover:text-espresso"
              }`}
            >
              {tab.label}
              {activeTab === tab.key && (
                <motion.span
                  layoutId="admin-tab-underline"
                  transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                  className="absolute inset-x-0 bottom-0 h-[2px] bg-forest"
                />
              )}
            </button>
          ))}
        </div>

        {/* ORDERS TAB */}
        {activeTab === "orders" && (
          <section className="mt-6 space-y-4">
            {/* Search, Filter & CSV Export Toolbar */}
            <div className="flex flex-col gap-3 rounded-xl border border-sand bg-ivory p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-espresso-muted" />
                  <input
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="অর্ডার আইডি, নাম বা ফোন দিয়ে খুঁজুন..."
                    className="h-9 w-full rounded-lg border border-sand bg-linen/60 pl-9 pr-3 text-xs focus:border-forest focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={exportOrdersCsv}
                  className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-forest bg-ivory px-3.5 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-cream"
                >
                  <Download className="h-3.5 w-3.5" />
                  CSV রিপোর্ট ডাউনলোড
                </button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {[
                  { value: "all", label: `সব (${toBn(orders.length)})` },
                  ...ORDER_STATUS_OPTIONS.map((opt) => ({
                    value: opt.value,
                    label: `${opt.label} (${toBn(orders.filter((o) => o.status === opt.value).length)})`,
                  })),
                ].map((pill) => (
                  <button
                    key={pill.value}
                    type="button"
                    onClick={() => setOrderStatusFilter(pill.value)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
                      orderStatusFilter === pill.value
                        ? "border-forest bg-forest text-ivory"
                        : "border-sand bg-linen/60 text-espresso hover:border-forest"
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="overflow-hidden rounded-xl border border-sand bg-ivory">
              {filteredOrders.length === 0 ? (
                <p className="px-6 py-12 text-center text-sm text-espresso-muted">
                  কোনো অর্ডার পাওয়া যায়নি।
                </p>
              ) : (
                <>
                  {/* Mobile Stacked Order Cards (Zero Horizontal Scroll) */}
                  <div className="divide-y divide-sand lg:hidden">
                    {filteredOrders.map((order) => (
                      <div key={order.id} className="space-y-2.5 p-3.5">
                        {/* Header: Order Code & Total */}
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-semibold text-forest">
                            {order.order_code}
                          </span>
                          <span className="font-display text-sm font-semibold text-forest tabular-nums">
                            ৳{toBn(order.total)}
                            <span className="ml-1 font-sans text-[10px] font-normal text-espresso-muted">
                              (COD)
                            </span>
                          </span>
                        </div>

                        {/* Customer Info */}
                        <div className="rounded-lg border border-sand/70 bg-linen/50 px-3 py-2">
                          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5">
                            <button
                              type="button"
                              onClick={() =>
                                openCustomerProfile({
                                  name: order.customer_name,
                                  phone: order.phone,
                                })
                              }
                              className="text-left text-xs font-semibold text-forest underline-offset-2 hover:underline"
                            >
                              {order.customer_name}
                            </button>
                            <span className="text-[11px] text-espresso-muted tabular-nums">
                              {order.phone}
                            </span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-espresso-muted break-words">
                            {order.address}
                          </p>
                        </div>

                        {/* Products & Price Breakdown */}
                        <div className="flex flex-wrap items-start justify-between gap-2 text-[11px] text-espresso-muted">
                          <div className="min-w-0 flex-1 space-y-0.5">
                            {order.items.map((item) => (
                              <p key={item.id} className="truncate text-espresso">
                                • {item.product_name} × {toBn(item.quantity)}
                              </p>
                            ))}
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <p>সাবটোটাল: ৳{toBn(order.subtotal)}</p>
                            {order.coupon_code && order.discount_amount > 0 && (
                              <p className="font-medium text-[#1F6E4A]">
                                {order.coupon_code}: -৳{toBn(order.discount_amount)}
                              </p>
                            )}
                            <p>
                              ডেলিভারি:{" "}
                              {order.delivery_charge === 0
                                ? "ফ্রি"
                                : `৳${toBn(order.delivery_charge)}`}
                            </p>
                          </div>
                        </div>

                        {/* Status & Receipt Actions */}
                        <div className="flex items-center gap-2 pt-0.5">
                          <CustomSelect
                            defaultValue={order.status}
                            disabled={isPending}
                            onChange={(nextStatus) => {
                              startTransition(async () => {
                                const res = await updateOrderStatusAction(
                                  order.id,
                                  nextStatus
                                );
                                notify(
                                  res.ok
                                    ? `${order.order_code} স্ট্যাটাস আপডেট হয়েছে`
                                    : res.error || "আপডেট ব্যর্থ হয়েছে"
                                );
                              });
                            }}
                            options={ORDER_STATUS_OPTIONS}
                            wrapperClassName="flex-1 min-w-0"
                            className="h-9 w-full rounded-lg border border-sand bg-linen/50 px-2.5 text-xs font-medium text-espresso focus:border-forest focus:outline-none"
                          />
                          <button
                            type="button"
                            title="রিসিট প্রিন্ট করুন"
                            aria-label="রিসিট প্রিন্ট করুন"
                            onClick={() => setInvoiceOrder(order)}
                            className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-sand bg-linen/50 px-3 text-xs font-medium text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            <span>রিসিট</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden overflow-x-auto lg:block">
                    <table className="w-full min-w-[820px] text-left text-sm">
                      <thead className="border-b border-sand bg-linen/70 text-xs font-medium text-espresso-muted">
                        <tr>
                          <th className="px-4 py-3">অর্ডার আইডি</th>
                          <th className="px-4 py-3">কাস্টমার</th>
                          <th className="px-4 py-3">পণ্য</th>
                          <th className="px-4 py-3">মোট (COD)</th>
                          <th className="px-4 py-3">স্ট্যাটাস ও রিসিট</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand/70">
                        {filteredOrders.map((order) => (
                          <tr key={order.id} className="align-top">
                            <td className="px-4 py-3.5 font-mono text-xs font-semibold text-forest">
                              {order.order_code}
                            </td>
                            <td className="px-4 py-3.5">
                              <button
                                type="button"
                                onClick={() =>
                                  openCustomerProfile({
                                    name: order.customer_name,
                                    phone: order.phone,
                                  })
                                }
                                className="text-left font-medium text-forest underline-offset-2 hover:underline"
                              >
                                {order.customer_name}
                              </button>
                              <p className="text-xs text-espresso-muted tabular-nums">
                                {order.phone}
                              </p>
                              <p className="mt-0.5 max-w-xs text-xs text-espresso-muted">
                                {order.address}
                              </p>
                            </td>
                            <td className="px-4 py-3.5 text-xs text-espresso-muted">
                              {order.items.map((item) => (
                                <p key={item.id}>
                                  {item.product_name} × {toBn(item.quantity)}
                                </p>
                              ))}
                            </td>
                            <td className="px-4 py-3.5 text-xs text-forest tabular-nums">
                              <p className="font-semibold">৳{toBn(order.total)}</p>
                              <p className="text-[11px] text-espresso-muted">
                                সাবটোটাল: ৳{toBn(order.subtotal)}
                              </p>
                              {order.coupon_code && order.discount_amount > 0 && (
                                <p className="text-[11px] font-medium text-[#1F6E4A]">
                                  কুপন {order.coupon_code}: -৳{toBn(order.discount_amount)}
                                </p>
                              )}
                              <p className="text-[11px] text-espresso-muted">
                                ডেলিভারি:{" "}
                                {order.delivery_charge === 0
                                  ? "ফ্রি"
                                  : `৳${toBn(order.delivery_charge)}`}
                              </p>
                            </td>
                            <td className="px-4 py-3.5">
                              <div className="flex items-center gap-2">
                                <CustomSelect
                                  defaultValue={order.status}
                                  disabled={isPending}
                                  onChange={(nextStatus) => {
                                    startTransition(async () => {
                                      const res = await updateOrderStatusAction(
                                        order.id,
                                        nextStatus
                                      );
                                      notify(
                                        res.ok
                                          ? `${order.order_code} স্ট্যাটাস আপডেট হয়েছে`
                                          : res.error || "আপডেট ব্যর্থ হয়েছে"
                                      );
                                    });
                                  }}
                                  options={ORDER_STATUS_OPTIONS}
                                  wrapperClassName="min-w-[125px]"
                                  className="h-9 rounded-lg border border-sand bg-linen/50 px-2.5 text-xs font-medium text-espresso focus:border-forest focus:outline-none"
                                />
                                <button
                                  type="button"
                                  title="রিসিট প্রিন্ট করুন"
                                  aria-label="রিসিট প্রিন্ট করুন"
                                  onClick={() => setInvoiceOrder(order)}
                                  className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sand bg-linen/50 text-forest transition-colors hover:border-forest hover:bg-forest hover:text-cream"
                                >
                                  <Printer className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          </section>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === "customers" && (
          <section className="mt-6 overflow-hidden rounded-xl border border-sand bg-ivory">
            <div className="border-b border-sand px-5 py-4">
              <h2 className="font-display text-base font-semibold text-forest">
                নিবন্ধিত কাস্টমারদের তালিকা ({toBn(customers.length)} জন)
              </h2>
              <p className="mt-0.5 text-xs text-espresso-muted">
                যেকোনো কাস্টমারের নামের উপর ক্লিক করলে তার সম্পূর্ণ প্রোফাইল, ঠিকানা ও অর্ডার তালিকা দেখতে পাবেন।
              </p>
            </div>
            {customers.length === 0 ? (
              <p className="px-6 py-12 text-center text-sm text-espresso-muted">
                এখনো কোনো নিবন্ধিত কাস্টমার নেই
              </p>
            ) : (
              <>
                {/* Mobile Customer Cards */}
                <div className="divide-y divide-sand lg:hidden">
                  {customers.map((cust) => (
                    <div key={cust.id} className="space-y-2 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openCustomerProfile({
                              name: cust.name || "নাম দেওয়া হয়নি",
                              phone: cust.phone,
                              email: cust.email,
                              avatar_url: cust.avatar_url,
                            })
                          }
                          className="flex min-w-0 items-center gap-2.5 text-left hover:opacity-85"
                        >
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-xs font-semibold text-ivory">
                            {cust.avatar_url ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={cust.avatar_url}
                                alt={cust.name || "কাস্টমার"}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              (cust.name || cust.phone || "গ").slice(0, 1).toUpperCase()
                            )}
                          </span>
                          <span className="truncate text-sm font-semibold text-forest underline-offset-2 hover:underline">
                            {cust.name || "নাম দেওয়া হয়নি"}
                          </span>
                        </button>
                        <span className="shrink-0 font-display text-sm font-semibold text-forest tabular-nums">
                          ৳{toBn(cust.total_spent)}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-lg border border-sand/70 bg-linen/50 px-3 py-2 text-[11px] text-espresso-muted tabular-nums">
                        <div className="min-w-0 space-y-0.5 break-all">
                          {cust.phone && <p>{cust.phone}</p>}
                          {cust.email && <p>{cust.email}</p>}
                        </div>
                        <div className="shrink-0 text-right">
                          <p>অর্ডার: <span className="font-semibold text-forest">{toBn(cust.order_count)}</span></p>
                          <p>{toBn(cust.addresses.length)}টি ঠিকানা</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Customer Table */}
                <div className="hidden overflow-x-auto lg:block">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead className="border-b border-sand bg-linen/70 text-xs font-medium text-espresso-muted">
                      <tr>
                        <th className="px-4 py-3">কাস্টমার</th>
                        <th className="px-4 py-3">ফোন / ইমেইল</th>
                        <th className="px-4 py-3">ঠিকানা</th>
                        <th className="px-4 py-3">মোট অর্ডার</th>
                        <th className="px-4 py-3">মোট খরচ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-sand/70">
                      {customers.map((cust) => (
                        <tr key={cust.id}>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              onClick={() =>
                                openCustomerProfile({
                                  name: cust.name || "নাম দেওয়া হয়নি",
                                  phone: cust.phone,
                                  email: cust.email,
                                  avatar_url: cust.avatar_url,
                                })
                              }
                              className="flex items-center gap-3 text-left hover:opacity-85"
                            >
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-xs font-semibold text-ivory">
                                {cust.avatar_url ? (
                                  // eslint-disable-next-line @next/next/no-img-element
                                  <img
                                    src={cust.avatar_url}
                                    alt={cust.name || "কাস্টমার"}
                                    className="h-full w-full object-cover"
                                  />
                                ) : (
                                  (cust.name || cust.phone || "গ").slice(0, 1).toUpperCase()
                                )}
                              </span>
                              <span className="font-medium text-forest underline-offset-2 hover:underline">
                                {cust.name || "নাম দেওয়া হয়নি"}
                              </span>
                            </button>
                          </td>
                          <td className="px-4 py-3 text-xs text-espresso-muted tabular-nums">
                            {cust.phone && <p>{cust.phone}</p>}
                            {cust.email && <p>{cust.email}</p>}
                          </td>
                          <td className="px-4 py-3 text-xs text-espresso-muted">
                            {toBn(cust.addresses.length)}টি সেভ করা
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-forest tabular-nums">
                            {toBn(cust.order_count)}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold text-forest tabular-nums">
                            ৳{toBn(cust.total_spent)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === "products" && (
          <div className="mt-6 space-y-5">
            {/* Toolbar: Category Filters + Add Product Button */}
            <div className="flex flex-col gap-4 rounded-xl border border-sand bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedProductCat("all")}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedProductCat === "all"
                      ? "border-forest bg-forest text-ivory"
                      : "border-sand bg-linen/60 text-espresso hover:border-forest"
                  }`}
                >
                  সব ({toBn(products.length)})
                </button>
                {categoryList.map((cat) => {
                  const count = products.filter((p) =>
                    p.category_slugs.includes(cat.slug)
                  ).length;
                  const active = selectedProductCat === cat.slug;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedProductCat(cat.slug)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? "border-forest bg-forest text-ivory"
                          : "border-sand bg-linen/60 text-espresso hover:border-forest"
                      }`}
                    >
                      {cat.name} ({toBn(count)})
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setEditorState({ mode: "create" })}
                className="inline-flex h-10 shrink-0 items-center justify-center gap-2 rounded-lg bg-forest px-4 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
              >
                <Plus className="h-4 w-4" strokeWidth={2} />
                নতুন পণ্য যোগ করুন
              </button>
            </div>

            {/* Product List */}
            <div className="overflow-hidden rounded-xl border border-sand bg-ivory">
              {/* Mobile Product Cards */}
              <div className="divide-y divide-sand lg:hidden">
                {filteredProducts.length === 0 && (
                  <p className="px-4 py-10 text-center text-sm text-espresso-muted">
                    এই ক্যাটাগরিতে কোনো পণ্য নেই
                  </p>
                )}
                {filteredProducts.map((product) => (
                  <div key={product.id} className="space-y-2.5 p-3.5">
                    <div className="flex items-center justify-between gap-2.5">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-sand bg-photo-tile">
                          <Image
                            src={product.thumbnail}
                            alt={product.name}
                            fill
                            sizes="44px"
                            className="object-contain p-0.5 mix-blend-multiply"
                          />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-espresso">
                            {product.name}
                          </p>
                          <p className="truncate text-[11px] text-espresso-muted">
                            {product.categories[0]}
                          </p>
                        </div>
                      </div>
                      <div className="inline-flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          aria-label="পণ্য সম্পাদনা"
                          onClick={() =>
                            setEditorState({ mode: "edit", product })
                          }
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-linen/50 text-forest hover:bg-forest hover:text-ivory"
                        >
                          <Pencil className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                        <button
                          type="button"
                          aria-label="পণ্য মুছুন"
                          onClick={() => {
                            if (!window.confirm(`"${product.name}" মুছে ফেলবেন?`))
                              return;
                            startTransition(async () => {
                              const res = await deleteProductAction(product.id);
                              notify(
                                res.ok
                                  ? "পণ্য মুছে ফেলা হয়েছে"
                                  : res.error || "মুছে ফেলা যায়নি"
                              );
                            });
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand bg-linen/50 text-espresso-muted hover:border-terracotta hover:text-terracotta"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <label className="flex items-center gap-1.5 text-[11px] text-espresso-muted">
                        <span>দাম (৳):</span>
                        <input
                          type="number"
                          defaultValue={product.price}
                          min={1}
                          onBlur={(e) => {
                            const nextPrice = Number(e.target.value);
                            if (
                              Number.isFinite(nextPrice) &&
                              nextPrice > 0 &&
                              nextPrice !== product.price
                            ) {
                              startTransition(async () => {
                                const res = await updateProductPriceStockAction(
                                  product.id,
                                  nextPrice,
                                  product.in_stock
                                );
                                notify(
                                  res.ok
                                    ? "দাম আপডেট হয়েছে"
                                    : res.error || "আপডেট ব্যর্থ"
                                );
                              });
                            }
                          }}
                          className="h-8 w-24 rounded-lg border border-sand bg-linen/50 px-2 text-xs text-espresso tabular-nums focus:border-forest focus:outline-none"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => {
                          startTransition(async () => {
                            const res = await updateProductPriceStockAction(
                              product.id,
                              product.price,
                              !product.in_stock
                            );
                            notify(
                              res.ok
                                ? "স্টক স্ট্যাটাস আপডেট হয়েছে"
                                : res.error || "আপডেট ব্যর্থ"
                            );
                          });
                        }}
                        className={`rounded-lg px-2.5 py-1.5 text-xs font-medium ${
                          product.in_stock
                            ? "bg-forest/10 text-forest"
                            : "bg-terracotta/15 text-terracotta-dark"
                        }`}
                      >
                        {product.in_stock ? "স্টকে আছে" : "স্টক শেষ"}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Product Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[720px] text-left text-sm">
                  <thead className="border-b border-sand bg-linen/70 text-xs font-medium text-espresso-muted">
                    <tr>
                      <th className="px-4 py-3">পণ্য</th>
                      <th className="px-4 py-3">ক্যাটাগরি</th>
                      <th className="px-4 py-3">দাম (৳)</th>
                      <th className="px-4 py-3">স্টক</th>
                      <th className="px-4 py-3 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/70">
                    {filteredProducts.length === 0 && (
                      <tr>
                        <td
                          colSpan={5}
                          className="px-4 py-10 text-center text-sm text-espresso-muted"
                        >
                          এই ক্যাটাগরিতে কোনো পণ্য নেই
                        </td>
                      </tr>
                    )}
                    {filteredProducts.map((product) => (
                      <tr key={product.id}>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded border border-sand bg-photo-tile">
                              <Image
                                src={product.thumbnail}
                                alt={product.name}
                                fill
                                sizes="40px"
                                className="object-contain p-0.5 mix-blend-multiply"
                              />
                            </div>
                            <span className="font-medium text-espresso">
                              {product.name}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-espresso-muted">
                          {product.categories[0]}
                        </td>
                        <td className="px-4 py-3">
                          <input
                            type="number"
                            defaultValue={product.price}
                            min={1}
                            onBlur={(e) => {
                              const nextPrice = Number(e.target.value);
                              if (
                                Number.isFinite(nextPrice) &&
                                nextPrice > 0 &&
                                nextPrice !== product.price
                              ) {
                                startTransition(async () => {
                                  const res = await updateProductPriceStockAction(
                                    product.id,
                                    nextPrice,
                                    product.in_stock
                                  );
                                  notify(
                                    res.ok
                                      ? "দাম আপডেট হয়েছে"
                                      : res.error || "আপডেট ব্যর্থ"
                                  );
                                });
                              }
                            }}
                            className="h-8 w-24 rounded border border-sand bg-linen/50 px-2 text-xs tabular-nums focus:border-forest focus:outline-none"
                          />
                        </td>
                        <td className="px-4 py-3">
                          <button
                            type="button"
                            onClick={() => {
                              startTransition(async () => {
                                const res = await updateProductPriceStockAction(
                                  product.id,
                                  product.price,
                                  !product.in_stock
                                );
                                notify(
                                  res.ok
                                    ? "স্টক স্ট্যাটাস আপডেট হয়েছে"
                                    : res.error || "আপডেট ব্যর্থ"
                                );
                              });
                            }}
                            className={`rounded-md px-2.5 py-1 text-xs font-medium ${
                              product.in_stock
                                ? "bg-forest/10 text-forest"
                                : "bg-terracotta/15 text-terracotta-dark"
                            }`}
                          >
                            {product.in_stock ? "স্টকে আছে" : "স্টক শেষ"}
                          </button>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              aria-label="পণ্য সম্পাদনা"
                              onClick={() =>
                                setEditorState({ mode: "edit", product })
                              }
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-espresso-muted transition-colors hover:bg-forest/10 hover:text-forest"
                            >
                              <Pencil className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                            <button
                              type="button"
                              aria-label="পণ্য মুছুন"
                              onClick={() => {
                                if (!window.confirm(`"${product.name}" মুছে ফেলবেন?`))
                                  return;
                                startTransition(async () => {
                                  const res = await deleteProductAction(product.id);
                                  notify(
                                    res.ok
                                      ? "পণ্য মুছে ফেলা হয়েছে"
                                      : res.error || "মুছে ফেলা যায়নি"
                                  );
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-espresso-muted transition-colors hover:bg-terracotta/10 hover:text-terracotta"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* HOMEPAGE BUILDER TAB */}
        {activeTab === "homepage" && (
          <AdminHomepageBuilder
            rawLayoutJson={settings.home_layout_json}
            settings={settings}
            categories={categoryList}
            onNotify={notify}
          />
        )}

        {/* COMBO OFFERS TAB */}
        {activeTab === "combos" && (
          <AdminCombosManager
            rawCombosJson={settings.family_combos_json}
            onNotify={notify}
          />
        )}

        {/* SPECIAL OFFERS TAB */}
        {activeTab === "offers" && (
          <AdminOffersManager
            settings={settings}
            products={products}
            onNotify={notify}
          />
        )}

        {/* SETTINGS TAB */}
        {activeTab === "settings" && (
          <AdminSettingsView
            currentAdminId={adminId}
            currentAdminName={adminName}
            currentAdminAvatarUrl={adminAvatarUrl}
            currentAdminBio={adminBio}
            currentAdminRole={adminRole}
            settings={settings}
            staffUsers={staffUsers}
            securityLogs={securityLogs}
            totpEnabled={totpEnabled}
            onNotify={notify}
          />
        )}

        {/* Messages Tab */}
        {activeTab === "messages" && (
          <section className="mt-6 space-y-4">
            <div className="flex flex-col gap-3 rounded-xl border border-sand bg-ivory p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { key: "all", label: `সব (${toBn(contactMessages.length)})` },
                    {
                      key: "new",
                      label: `নতুন (${toBn(contactMessages.filter((m) => m.status === "new").length)})`,
                    },
                    {
                      key: "read",
                      label: `পড়া হয়েছে (${toBn(contactMessages.filter((m) => m.status === "read").length)})`,
                    },
                    {
                      key: "replied",
                      label: `উত্তর দেওয়া হয়েছে (${toBn(contactMessages.filter((m) => m.status === "replied").length)})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setMessageFilter(f.key)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      messageFilter === f.key
                        ? "border-forest bg-forest text-ivory"
                        : "border-sand bg-linen/60 text-espresso hover:border-forest"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-3">
                <span className="text-[11px] text-espresso-muted">
                  ৩০ দিনের পুরোনো বার্তা স্বয়ংক্রিয়ভাবে মুছে যায়
                </span>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    startTransition(async () => {
                      const res = await pruneOldContactMessagesAction();
                      notify(
                        res.ok
                          ? `${toBn(res.deleted || 0)}টি পুরোনো বার্তা মুছে ফেলা হয়েছে`
                          : res.error || "মুছে ফেলা যায়নি"
                      );
                      if (res.ok) router.refresh();
                    });
                  }}
                  className="shrink-0 rounded-lg border border-sand px-2.5 py-1.5 text-[11px] font-medium text-espresso-muted hover:border-terracotta hover:text-terracotta"
                >
                  পুরোনো বার্তা পরিষ্কার করুন
                </button>
              </div>
            </div>

            {filteredMessages.length === 0 ? (
              <div className="rounded-xl border border-sand bg-ivory p-8 text-center text-sm text-espresso-muted">
                এই তালিকায় কোনো বার্তা নেই
              </div>
            ) : (
              filteredMessages.map((msg) => {
                const waDigits = msg.phone.replace(/[^\d]/g, "");
                const waNumber = waDigits.startsWith("88") ? waDigits : `88${waDigits}`;
                const waText = encodeURIComponent(
                  `আসসালামু আলাইকুম ${msg.name}, Naturique থেকে বলছি। আপনার "${msg.subject}" বিষয়ক বার্তার উত্তর:`
                );
                return (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-sand bg-ivory p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              openCustomerProfile({
                                name: msg.name,
                                phone: msg.phone,
                                email: msg.email,
                                avatar_url: getAvatarForSender(
                                  msg.phone,
                                  msg.email,
                                  undefined,
                                  msg.name
                                ),
                              })
                            }
                            className="inline-flex items-center gap-2 font-semibold text-forest underline-offset-2 hover:underline"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-[11px] font-semibold text-ivory">
                              {getAvatarForSender(
                                msg.phone,
                                msg.email,
                                undefined,
                                msg.name
                              ) ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={getAvatarForSender(
                                    msg.phone,
                                    msg.email,
                                    undefined,
                                    msg.name
                                  )}
                                  alt={msg.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                msg.name.slice(0, 1)
                              )}
                            </span>
                            <span>{msg.name}</span>
                          </button>
                          <span className="rounded bg-linen px-2 py-0.5 text-xs font-medium text-espresso">
                            {msg.subject}
                          </span>
                          <span className="text-xs text-espresso-muted">
                            {new Date(msg.created_at).toLocaleString("bn-BD")}
                          </span>
                        </div>
                        <p className="text-sm text-espresso-muted">
                          ফোন: {msg.phone}
                          {msg.email ? ` • ইমেইল: ${msg.email}` : ""}
                        </p>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-espresso">
                          {msg.message}
                        </p>
                        {msg.image_path && (
                          <div className="pt-2">
                            <a
                              href={msg.image_path}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block overflow-hidden rounded-lg border border-sand bg-linen/60 p-1 hover:border-forest"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={msg.image_path}
                                alt={`বার্তা ছবি ${msg.name}`}
                                className="h-28 w-auto rounded object-cover"
                              />
                            </a>
                          </div>
                        )}

                        {/* Direct Reply Actions */}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          {msg.phone && (
                            <>
                              <a
                                href={`https://wa.me/${waNumber}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-8 items-center rounded-lg bg-[#25D366]/15 px-3 text-xs font-medium text-[#16793D] transition-colors hover:bg-[#25D366] hover:text-white"
                              >
                                WhatsApp-এ উত্তর দিন
                              </a>
                              <a
                                href={`tel:${msg.phone}`}
                                className="inline-flex h-8 items-center rounded-lg border border-sand bg-linen/60 px-3 text-xs font-medium text-espresso transition-colors hover:border-forest hover:text-forest"
                              >
                                কল করুন
                              </a>
                            </>
                          )}
                          {msg.email && (
                            <a
                              href={`mailto:${msg.email}?subject=${encodeURIComponent(`Naturique — ${msg.subject}`)}`}
                              className="inline-flex h-8 items-center rounded-lg border border-sand bg-linen/60 px-3 text-xs font-medium text-espresso transition-colors hover:border-forest hover:text-forest"
                            >
                              ইমেইলে উত্তর দিন
                            </a>
                          )}
                        </div>
                      </div>

                      <div className="flex w-full items-center gap-2 sm:w-auto">
                        <CustomSelect
                          value={msg.status}
                          disabled={isPending}
                          onChange={(status) => {
                            startTransition(async () => {
                              await updateContactMessageStatusAction(msg.id, status);
                              notify(`বার্তা #${msg.id} এর স্ট্যাটাস আপডেট হয়েছে`);
                              router.refresh();
                            });
                          }}
                          options={[
                            { value: "new", label: "নতুন" },
                            { value: "read", label: "পড়া হয়েছে" },
                            { value: "replied", label: "উত্তর দেওয়া হয়েছে" },
                          ]}
                          wrapperClassName="flex-1 min-w-0 sm:w-[165px] sm:flex-none"
                          className="h-9 w-full rounded-lg border border-sand bg-linen px-2.5 font-sans text-xs font-medium text-espresso focus:border-forest focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isPending}
                          aria-label="বার্তা মুছুন"
                          onClick={() => {
                            if (!window.confirm("এই বার্তাটি স্থায়ীভাবে মুছে ফেলবেন?"))
                              return;
                            startTransition(async () => {
                              await deleteContactMessageAction(msg.id);
                              notify("বার্তাটি মুছে ফেলা হয়েছে");
                              router.refresh();
                            });
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sand text-espresso-muted transition-colors hover:border-terracotta hover:text-terracotta"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* Complaints Tab */}
        {activeTab === "complaints" && (
          <section className="mt-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-ivory p-4">
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    {
                      key: "active",
                      label: `চলমান / সক্রিয় (${toBn(activeComplaintsCount)})`,
                    },
                    {
                      key: "resolved",
                      label: `সমাধান হয়েছে (${toBn(complaints.filter((c) => c.status === "resolved").length)})`,
                    },
                    { key: "all", label: `সব (${toBn(complaints.length)})` },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.key}
                    type="button"
                    onClick={() => setComplaintFilter(f.key)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      complaintFilter === f.key
                        ? "border-forest bg-forest text-ivory"
                        : "border-sand bg-linen/60 text-espresso hover:border-forest"
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-[11px] text-espresso-muted">
                  সমাধান হওয়ার ৩০ দিন পর অভিযোগ স্বয়ংক্রিয়ভাবে মুছে যায়
                </span>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => {
                    startTransition(async () => {
                      const res = await pruneOldComplaintsAction();
                      notify(
                        res.ok
                          ? `${toBn(res.deleted || 0)}টি পুরোনো অভিযোগ মুছে ফেলা হয়েছে`
                          : res.error || "মুছে ফেলা যায়নি"
                      );
                      if (res.ok) router.refresh();
                    });
                  }}
                  className="shrink-0 rounded-lg border border-sand px-2.5 py-1.5 text-[11px] font-medium text-espresso-muted hover:border-terracotta hover:text-terracotta"
                >
                  পুরোনো অভিযোগ পরিষ্কার করুন
                </button>
              </div>
            </div>

            {filteredComplaints.length === 0 ? (
              <div className="rounded-xl border border-sand bg-ivory p-8 text-center text-sm text-espresso-muted">
                {complaintFilter === "active"
                  ? "বর্তমানে কোনো চলমান অভিযোগ নেই"
                  : "এই তালিকায় কোনো অভিযোগ নেই"}
              </div>
            ) : (
              filteredComplaints.map((cmp) => {
                const waDigits = cmp.phone.replace(/[^\d]/g, "");
                const waNumber = waDigits.startsWith("88") ? waDigits : `88${waDigits}`;
                const waText = encodeURIComponent(
                  `আসসালামু আলাইকুম ${cmp.name}, Naturique থেকে বলছি। আপনার অভিযোগ (${cmp.complaint_code}) সম্পর্কে যোগাযোগ করছি:`
                );
                return (
                  <div
                    key={cmp.id}
                    className="rounded-xl border border-sand bg-ivory p-4 sm:p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-sm font-semibold text-forest">
                            {cmp.complaint_code}
                          </span>
                          <span className="rounded bg-linen px-2 py-0.5 text-xs font-medium text-espresso">
                            {cmp.category}
                          </span>
                          <span className="text-xs text-espresso-muted">
                            {new Date(cmp.created_at).toLocaleString("bn-BD")}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-espresso">
                          <button
                            type="button"
                            onClick={() =>
                              openCustomerProfile({
                                name: cmp.name,
                                phone: cmp.phone,
                                avatar_url: getAvatarForSender(
                                  cmp.phone,
                                  undefined,
                                  undefined,
                                  cmp.name
                                ),
                              })
                            }
                            className="inline-flex items-center gap-2 text-forest underline-offset-2 hover:underline"
                          >
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-[11px] font-semibold text-ivory">
                              {getAvatarForSender(
                                cmp.phone,
                                undefined,
                                undefined,
                                cmp.name
                              ) ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                  src={getAvatarForSender(
                                    cmp.phone,
                                    undefined,
                                    undefined,
                                    cmp.name
                                  )}
                                  alt={cmp.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                cmp.name.slice(0, 1)
                              )}
                            </span>
                            <span>{cmp.name}</span>
                          </button>
                          <span>• {cmp.phone}</span>
                          {cmp.order_code && <span>• অর্ডার: {cmp.order_code}</span>}
                        </div>
                        <p className="whitespace-pre-wrap text-sm leading-relaxed text-espresso-muted">
                          {cmp.details}
                        </p>
                        {cmp.image_path && (
                          <div className="pt-2">
                            <a
                              href={cmp.image_path}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-block overflow-hidden rounded-lg border border-sand bg-linen/60 p-1 hover:border-forest"
                            >
                              <img
                                src={cmp.image_path}
                                alt={`অভিযোগ ${cmp.complaint_code}`}
                                className="h-28 w-auto rounded object-cover"
                              />
                            </a>
                          </div>
                        )}
                        <div className="flex flex-wrap items-center gap-2 pt-2">
                          {cmp.phone && (
                            <>
                              <a
                                href={`https://wa.me/${waNumber}?text=${waText}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex h-8 items-center rounded-lg bg-[#25D366]/15 px-3 text-xs font-medium text-[#16793D] transition-colors hover:bg-[#25D366] hover:text-white"
                              >
                                WhatsApp-এ যোগাযোগ
                              </a>
                              <a
                                href={`tel:${cmp.phone}`}
                                className="inline-flex h-8 items-center rounded-lg border border-sand bg-linen/60 px-3 text-xs font-medium text-espresso transition-colors hover:border-forest hover:text-forest"
                              >
                                কল করুন
                              </a>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex w-full items-center gap-2 sm:w-auto">
                        <CustomSelect
                          value={cmp.status}
                          disabled={isPending}
                          onChange={(status) => {
                            startTransition(async () => {
                              await updateComplaintStatusAction(cmp.id, status);
                              notify(
                                status === "resolved"
                                  ? `অভিযোগ ${cmp.complaint_code} সমাধান হয়েছে — চলমান তালিকা থেকে সরানো হয়েছে`
                                  : `অভিযোগ ${cmp.complaint_code} এর স্ট্যাটাস আপডেট হয়েছে`
                              );
                              router.refresh();
                            });
                          }}
                          options={[
                            { value: "pending", label: "অপেক্ষমাণ" },
                            { value: "reviewing", label: "পর্যালোচনা চলছে" },
                            { value: "resolved", label: "সমাধান হয়েছে" },
                          ]}
                          wrapperClassName="flex-1 min-w-0 sm:w-[165px] sm:flex-none"
                          className="h-9 w-full rounded-lg border border-sand bg-linen px-2.5 font-sans text-xs font-medium text-espresso focus:border-forest focus:outline-none"
                        />
                        <button
                          type="button"
                          disabled={isPending}
                          aria-label="অভিযোগ মুছুন"
                          onClick={() => {
                            if (
                              !window.confirm(
                                `অভিযোগ ${cmp.complaint_code} স্থায়ীভাবে মুছে ফেলবেন?`
                              )
                            )
                              return;
                            startTransition(async () => {
                              await deleteComplaintAction(cmp.id);
                              notify(`অভিযোগ ${cmp.complaint_code} মুছে ফেলা হয়েছে`);
                              router.refresh();
                            });
                          }}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sand text-espresso-muted transition-colors hover:border-terracotta hover:text-terracotta"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </section>
        )}

        {/* Reviews Tab */}
        {activeTab === "reviews" && (
          <section className="mt-6 space-y-3">
            {reviews.length === 0 ? (
              <div className="rounded-xl border border-sand bg-ivory p-8 text-center text-sm text-espresso-muted">
                এখনও কোনো রিভিউ জমা পড়েনি
              </div>
            ) : (
              reviews.map((rev) => (
                <div
                  key={rev.id}
                  className="rounded-xl border border-sand bg-ivory p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            openCustomerProfile({
                              name: rev.customer_name,
                              avatar_url: rev.image_path,
                              location: rev.location,
                            })
                          }
                          className="inline-flex items-center gap-2 font-semibold text-forest underline-offset-2 hover:underline"
                        >
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-xs font-semibold text-ivory">
                            {rev.image_path ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={rev.image_path}
                                alt={rev.customer_name}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              rev.customer_name.slice(0, 1)
                            )}
                          </span>
                          <span>{rev.customer_name}</span>
                        </button>
                        <span className="text-xs text-espresso-muted">
                          {rev.location}
                        </span>
                        {rev.product_name && (
                          <span className="rounded bg-linen px-2 py-0.5 text-xs font-medium text-espresso">
                            {rev.product_name}
                          </span>
                        )}
                      </div>
                      <StarRatingDisplay rating={rev.rating} size="sm" showValue />
                      <p className="whitespace-pre-wrap text-sm leading-relaxed text-espresso-muted">
                        {rev.comment}
                      </p>
                      {rev.image_path && !rev.image_path.includes("/avatar-") && (
                        <div className="pt-2">
                          <a
                            href={rev.image_path}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-block overflow-hidden rounded-lg border border-sand bg-linen/60 p-1 hover:border-forest"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={rev.image_path}
                              alt={`রিভিউ ${rev.customer_name}`}
                              className="h-24 w-auto rounded object-cover"
                            />
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="flex w-full items-center gap-2 sm:w-auto">
                      <CustomSelect
                        value={rev.status}
                        disabled={isPending}
                        onChange={(status) => {
                          startTransition(async () => {
                            await updateReviewStatusAction(rev.id, status);
                            notify(`রিভিউ #${rev.id} এর স্ট্যাটাস আপডেট হয়েছে`);
                          });
                        }}
                        options={[
                          { value: "approved", label: "দৃশ্যমান" },
                          { value: "pending", label: "অপেক্ষমাণ" },
                          { value: "hidden", label: "লুকানো" },
                        ]}
                        wrapperClassName="min-w-[160px]"
                        className="h-9 rounded-lg border border-sand bg-linen px-2.5 text-xs font-medium text-espresso focus:border-forest focus:outline-none"
                      />

                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => {
                          startTransition(async () => {
                            await deleteReviewAction(rev.id);
                            notify(`রিভিউ #${rev.id} মুছে ফেলা হয়েছে`);
                          });
                        }}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-sand text-espresso-muted hover:border-terracotta hover:text-terracotta"
                        aria-label="রিভিউ মুছুন"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </section>
        )}

        {/* Coupons Tab */}
        {activeTab === "coupons" && (
          <section className="mt-6 space-y-6">
            <form
              action={(formData) => {
                startTransition(async () => {
                  const res = await createCouponAction(formData);
                  if (!res.ok) {
                    notify(res.error || "কুপন তৈরি করা যায়নি");
                    return;
                  }
                  notify("নতুন কুপন সফলভাবে তৈরি হয়েছে");
                });
              }}
              className="rounded-xl border border-sand bg-ivory p-5"
            >
              <h2 className="font-display text-lg font-semibold text-forest">
                নতুন কুপন যোগ করুন
              </h2>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <input
                  name="code"
                  required
                  placeholder="কোড (যেমন: EID100)"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm uppercase focus:border-forest focus:outline-none"
                />
                <input
                  name="title"
                  required
                  placeholder="শিরোনাম (যেমন: ঈদ ছাড়)"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
                <CustomSelect
                  name="type"
                  defaultValue="fixed"
                  options={[
                    { value: "fixed", label: "নির্দিষ্ট টাকা (৳)" },
                    { value: "percent", label: "শতাংশ (%)" },
                  ]}
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
                />
                <input
                  name="value"
                  type="number"
                  min={1}
                  required
                  placeholder="ছাড়ের মান (যেমন: 100)"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
                <input
                  name="minSubtotal"
                  type="number"
                  min={0}
                  defaultValue={0}
                  placeholder="ন্যূনতম অর্ডার (৳)"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <input
                  name="condition"
                  placeholder="শর্ত / বিবরণ (ঐচ্ছিক)"
                  className="h-10 flex-1 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-5 text-sm font-medium text-[#FFFDF8] transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
                >
                  কুপন যোগ করুন
                </button>
              </div>
            </form>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sand bg-ivory p-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded bg-photo-tile px-2 py-0.5 font-mono text-xs font-semibold text-forest">
                        {c.code}
                      </span>
                      <span className="text-xs font-semibold text-terracotta">
                        {c.badge}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          c.active
                            ? "bg-forest/10 text-forest"
                            : "bg-sand/50 text-espresso-muted"
                        }`}
                      >
                        {c.active ? "সক্রিয়" : "বন্ধ"}
                      </span>
                    </div>
                    <p className="mt-1 text-sm font-semibold text-forest">
                      {c.title}
                    </p>
                    <p className="text-xs text-espresso-muted">
                      ন্যূনতম অর্ডার: ৳{toBn(c.min_subtotal)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          await toggleCouponActiveAction(c.id, !c.active);
                          notify(
                            `কুপন ${c.code} ${!c.active ? "চালু" : "বন্ধ"} করা হয়েছে`
                          );
                        });
                      }}
                      className="inline-flex h-8 items-center rounded-lg border border-sand bg-linen px-3 text-xs font-medium text-forest hover:border-forest"
                    >
                      {c.active ? "বন্ধ করুন" : "চালু করুন"}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          await deleteCouponAction(c.id);
                          notify(`কুপন ${c.code} মুছে ফেলা হয়েছে`);
                        });
                      }}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-sand text-espresso-muted hover:border-terracotta hover:text-terracotta"
                      aria-label="কুপন মুছুন"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {editorState && (
        <ProductEditorModal
          mode={editorState.mode}
          product={editorState.product}
          categories={categoryList}
          onCategoriesChange={setCategoryList}
          onClose={() => setEditorState(null)}
          onSaved={(msg) => {
            notify(msg);
            router.refresh();
          }}
        />
      )}

      {profileModal && (
        <AdminCustomerModal
          profile={profileModal}
          onClose={() => setProfileModal(null)}
        />
      )}

      {invoiceOrder && (
        <AdminInvoiceModal
          order={invoiceOrder}
          siteName={settings.site_name || "Naturique"}
          phone={settings.phone || "01738625136"}
          address={settings.address || "ঢাকা, বাংলাদেশ"}
          onClose={() => setInvoiceOrder(null)}
        />
      )}
    </div>
  );
}
