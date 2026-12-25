"use client";

import { useRef, useState, useTransition } from "react";
import { motion } from "framer-motion";
import { EDITORIAL_EASE } from "@/components/common/MotionPrimitives";
import {
  Check,
  CreditCard,
  FileText,
  Pencil,
  Shield,
  Store,
  Trash2,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { updateSettingsAction } from "@/app/actions/settings";
import {
  createStaffUserAction,
  deleteStaffUserAction,
  saveRolePermissionsAction,
  toggleStaffActiveAction,
  updateOwnAdminProfileAction,
  updateStaffRoleAction,
} from "@/app/actions/staff";
import { AdminSecurityPanel } from "@/components/admin/AdminSecurityPanel";
import { CustomSelect } from "@/components/common/CustomSelect";
import {
  PERMISSION_LABELS,
  ROLE_OPTIONS,
  hasPermission,
  mergeRolePermissions,
  normalizeAdminRole,
  type AdminPermission,
  type AdminRole,
  type RolePermissionsMap,
} from "@/lib/permissions";
import type { SecurityLogRecord, StaffUserRecord } from "@/lib/db";

interface AdminSettingsViewProps {
  currentAdminId: number;
  currentAdminName: string;
  currentAdminAvatarUrl?: string;
  currentAdminBio?: string;
  currentAdminRole: AdminRole;
  settings: Record<string, string>;
  staffUsers: StaffUserRecord[];
  securityLogs: SecurityLogRecord[];
  totpEnabled: boolean;
  onNotify: (msg: string) => void;
}

type SettingsSubTab =
  | "store"
  | "policies"
  | "social"
  | "team"
  | "security";

export function AdminSettingsView({
  currentAdminId,
  currentAdminName,
  currentAdminAvatarUrl = "",
  currentAdminBio = "",
  currentAdminRole,
  settings,
  staffUsers,
  securityLogs,
  totpEnabled,
  onNotify,
}: AdminSettingsViewProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [subTab, setSubTab] = useState<SettingsSubTab>("store");
  const staffFormRef = useRef<HTMLFormElement>(null);
  const [avatarPreview, setAvatarPreview] = useState("");
  const [avatarFileName, setAvatarFileName] = useState("");
  const [profileError, setProfileError] = useState("");
  const [rolePerms, setRolePerms] = useState<RolePermissionsMap>(() =>
    mergeRolePermissions(settings.role_permissions_json)
  );
  const [newStaffRole, setNewStaffRole] = useState<string>("moderator");
  const [codEnabled, setCodEnabled] = useState<string>(
    settings.cod_enabled || "1"
  );
  const [permModalOpen, setPermModalOpen] = useState(false);
  const [draftRolePerms, setDraftRolePerms] = useState<RolePermissionsMap>(() =>
    mergeRolePermissions(settings.role_permissions_json)
  );
  const isOwner = currentAdminRole === "owner";

  const openPermissionModal = () => {
    setDraftRolePerms({
      owner: [...rolePerms.owner],
      manager: [...rolePerms.manager],
      moderator: [...rolePerms.moderator],
      support: [...rolePerms.support],
    });
    setPermModalOpen(true);
  };

  const toggleDraftPerm = (role: AdminRole, permKey: AdminPermission) => {
    if (role === "owner") return;
    setDraftRolePerms((prev) => {
      const exists = prev[role].includes(permKey);
      const next = exists
        ? prev[role].filter((p) => p !== permKey)
        : [...prev[role], permKey];
      return { ...prev, [role]: next };
    });
  };

  const canManageSettings = hasPermission(currentAdminRole, "settings:manage", rolePerms);
  const canManageStaff = hasPermission(currentAdminRole, "staff:manage", rolePerms);
  const canViewSecurity = hasPermission(currentAdminRole, "security:view", rolePerms);

  const tabs: { key: SettingsSubTab; label: string; icon: typeof Store; show: boolean }[] = [
    { key: "store", label: "স্টোর ও ডেলিভারি", icon: Store, show: canManageSettings },
    { key: "policies", label: "পলিসি, FAQ ও SEO", icon: FileText, show: canManageSettings },
    { key: "social", label: "সোশ্যাল ও COD", icon: CreditCard, show: canManageSettings },
    { key: "team", label: "টিম ও কর্মী", icon: Users, show: canManageStaff },
    { key: "security", label: "নিরাপত্তা ও লগ", icon: Shield, show: true },
  ];

  const visibleTabs = tabs.filter((t) => t.show);
  const activeSubTab: SettingsSubTab = visibleTabs.some((t) => t.key === subTab)
    ? subTab
    : visibleTabs[0]?.key || "security";

  const saveForm = (formData: FormData, successText: string) => {
    startTransition(async () => {
      const res = await updateSettingsAction(formData);
      if (res.ok) {
        onNotify(successText);
        router.refresh();
      } else {
        onNotify(res.error || "সেভ করা যায়নি");
      }
    });
  };

  return (
    <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
      {/* Left Navigation Sidebar */}
      <aside className="grid grid-cols-2 gap-1.5 rounded-xl border border-sand bg-ivory p-2 sm:grid-cols-3 lg:flex lg:flex-col lg:self-start">
        {visibleTabs.map((item) => {
          const Icon = item.icon;
          const active = activeSubTab === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setSubTab(item.key)}
              className={`relative inline-flex items-center justify-center gap-2 overflow-hidden rounded-lg px-2.5 py-2 text-center text-xs font-medium transition-colors sm:justify-start sm:px-3.5 sm:py-2.5 sm:text-left sm:text-sm ${
                active
                  ? "text-ivory"
                  : "text-espresso-muted hover:bg-linen hover:text-forest"
              }`}
            >
              {active && (
                <motion.span
                  layoutId="settings-subtab-bg"
                  transition={{ duration: 0.28, ease: EDITORIAL_EASE }}
                  className="absolute inset-0 bg-forest"
                />
              )}
              <Icon className="relative z-10 h-4 w-4 shrink-0" strokeWidth={1.6} />
              <span className="relative z-10">{item.label}</span>
            </button>
          );
        })}
      </aside>

      {/* Right Content Panel */}
      <div className="min-w-0 space-y-6">
        {/* 1. STORE & DELIVERY */}
        {activeSubTab === "store" && canManageSettings && (
          <form
            action={(formData) =>
              saveForm(formData, "স্টোর ও ডেলিভারি সেটিংস সেভ হয়েছে")
            }
            className="space-y-6 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-forest">
                স্টোর ও ডেলিভারি সেটিংস
              </h2>
              <p className="mt-1 text-xs text-espresso-muted">
                এখান থেকে পরিবর্তন করলে ওয়েবসাইটের হেডার, ফুটার, যোগাযোগ ও চেকআউট পেজে আপডেট হবে।
              </p>
            </div>

            {/* Brand Info */}
            <div className="grid grid-cols-1 gap-4 border-b border-sand/70 pb-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  স্টোরের নাম
                </label>
                <input
                  name="site_name"
                  defaultValue={settings.site_name || "Naturique"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  অফিস/সাপোর্ট সময়
                </label>
                <input
                  name="business_hours"
                  defaultValue={
                    settings.business_hours || "প্রতিদিন সকাল ৯টা – রাত ১০টা"
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-espresso-muted">
                  ট্যাগলাইন (স্লোগান)
                </label>
                <input
                  name="site_tagline"
                  defaultValue={
                    settings.site_tagline || "প্রকৃতির বিশুদ্ধতা, সুস্থতার নিশ্চয়তা"
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            {/* Contact Info */}
            <div className="grid grid-cols-1 gap-4 border-b border-sand/70 pb-5 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ফোন নম্বর
                </label>
                <input
                  name="phone"
                  defaultValue={settings.phone || "01738625136"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  WhatsApp নম্বর (880...)
                </label>
                <input
                  name="whatsapp"
                  defaultValue={settings.whatsapp || "8801738625136"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ইমেইল
                </label>
                <input
                  name="email"
                  type="email"
                  defaultValue={settings.email || "support@naturique.com.bd"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  অফিসের ঠিকানা
                </label>
                <input
                  name="address"
                  defaultValue={
                    settings.address || "বাড়ি ১৪, রোড ৬, ব্লক বি, বনানী, ঢাকা-১২১৩"
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            {/* Delivery Settings */}
            <div className="grid grid-cols-1 gap-4 border-b border-sand/70 pb-5 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ঢাকার ভেতরে চার্জ (৳)
                </label>
                <input
                  name="delivery_inside_dhaka"
                  type="number"
                  min={0}
                  defaultValue={settings.delivery_inside_dhaka || "80"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ঢাকার বাইরে চার্জ (৳)
                </label>
                <input
                  name="delivery_outside_dhaka"
                  type="number"
                  min={0}
                  defaultValue={settings.delivery_outside_dhaka || "150"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ফ্রি ডেলিভারি সীমা (৳)
                </label>
                <input
                  name="free_delivery_threshold"
                  type="number"
                  min={0}
                  defaultValue={settings.free_delivery_threshold || "1500"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm tabular-nums focus:border-forest focus:outline-none"
                />
              </div>
              <div className="sm:col-span-1">
                <label className="block text-xs font-medium text-espresso-muted">
                  ঢাকার ভেতরে সময়
                </label>
                <input
                  name="delivery_time_inside"
                  defaultValue={settings.delivery_time_inside || "২৪ ঘণ্টা"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-espresso-muted">
                  ঢাকার বাইরে সময়
                </label>
                <input
                  name="delivery_time_outside"
                  defaultValue={settings.delivery_time_outside || "৪৮–৭২ ঘণ্টা"}
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-ivory transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
            >
              সেটিংস সেভ করুন
            </button>
          </form>
        )}

        {/* 1D. POLICIES, FAQ & SEO */}
        {activeSubTab === "policies" && canManageSettings && (
          <form
            action={(formData) =>
              saveForm(formData, "পলিসি, FAQ ও SEO সেটিংস সেভ হয়েছে")
            }
            className="space-y-5 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-forest">
                পলিসি, সাধারণ প্রশ্ন (FAQ) ও SEO
              </h2>
              <p className="mt-1 text-xs text-espresso-muted">
                গুগল সার্চ টাইটেল/বর্ণনা এবং পলিসি পেজের মূল তথ্য এখান থেকে আপডেট করে রাখতে পারবেন।
              </p>
            </div>

            <div className="space-y-4 border-b border-sand/70 pb-5">
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  SEO টাইটেল (Google Search Title)
                </label>
                <input
                  name="seo_meta_title"
                  defaultValue={
                    settings.seo_meta_title ||
                    "Naturique | খাঁটি ও বিশুদ্ধ অর্গানিক খাদ্যপণ্য"
                  }
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  SEO বিবরণ (Meta Description)
                </label>
                <textarea
                  name="seo_meta_description"
                  rows={2}
                  defaultValue={
                    settings.seo_meta_description ||
                    "বাংলাদেশে সরাসরি খামার ও বিশ্বস্ত উৎস থেকে সংগ্রহ করা ১০০% খাঁটি ঘি, মধু, তেল ও মশলা।"
                  }
                  className="mt-1 w-full rounded-lg border border-sand bg-linen/60 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  FAQ পেজের ভূমিকা
                </label>
                <input
                  name="faq_intro"
                  defaultValue={settings.faq_intro || ""}
                  placeholder="অর্ডার, ডেলিভারি ও পণ্যের মান সম্পর্কে সাধারণ প্রশ্নোত্তর"
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  রিটার্ন ও রিফান্ড পলিসি সারাংশ
                </label>
                <textarea
                  name="return_policy_summary"
                  rows={2}
                  defaultValue={settings.return_policy_summary || ""}
                  placeholder="পণ্য হাতে পাওয়ার ২৪ ঘণ্টার মধ্যে সমস্যা জানালে পরিবর্তন বা রিফান্ড করা হবে..."
                  className="mt-1 w-full rounded-lg border border-sand bg-linen/60 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  প্রাইভেসি পলিসি নোট
                </label>
                <textarea
                  name="privacy_policy_note"
                  rows={2}
                  defaultValue={settings.privacy_policy_note || ""}
                  placeholder="গ্রাহকের নাম, নম্বর ও ঠিকানা শুধু অর্ডার ডেলিভারির কাজে ব্যবহৃত হয়..."
                  className="mt-1 w-full rounded-lg border border-sand bg-linen/60 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  শর্তাবলী (Terms) নোট
                </label>
                <textarea
                  name="terms_note"
                  rows={2}
                  defaultValue={settings.terms_note || ""}
                  placeholder="অর্ডার কনফার্ম করার পর ডেলিভারি সময় ও মূল্য সম্পর্কিত শর্তাবলী..."
                  className="mt-1 w-full rounded-lg border border-sand bg-linen/60 px-3 py-2 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-ivory transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
            >
              সেভ করুন
            </button>
          </form>
        )}

        {/* 2. TEAM & ROLES */}
        {activeSubTab === "team" && canManageStaff && (
          <div className="space-y-6">
            {/* Add Staff Form */}
            <form
              ref={staffFormRef}
              action={(formData) => {
                startTransition(async () => {
                  const res = await createStaffUserAction(formData);
                  if (res.ok) {
                    staffFormRef.current?.reset();
                    onNotify("নতুন কর্মী সফলভাবে যোগ করা হয়েছে");
                    router.refresh();
                  } else {
                    onNotify(res.error || "কর্মী যোগ করা যায়নি");
                  }
                });
              }}
              className="space-y-4 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
            >
              <div className="flex items-center gap-2">
                <UserPlus className="h-5 w-5 text-forest" />
                <h2 className="font-display text-base font-semibold text-forest">
                  নতুন কর্মী / মডারেটর যোগ করুন
                </h2>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <input
                  name="name"
                  required
                  placeholder="কর্মীর নাম (যেমন: রাকিব)"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
                <input
                  name="email"
                  required
                  placeholder="ইউজারনেম বা ইমেইল"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
                <input
                  name="password"
                  type="password"
                  required
                  minLength={8}
                  placeholder="পাসওয়ার্ড (কমপক্ষে ৮ অক্ষর)"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
                <CustomSelect
                  name="role"
                  value={newStaffRole}
                  onChange={setNewStaffRole}
                  options={ROLE_OPTIONS.map((r) => ({
                    value: r.value,
                    label: r.label,
                  }))}
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
              >
                কর্মী যোগ করুন
              </button>
            </form>

            {/* Staff Users Table */}
            <section className="overflow-hidden rounded-xl border border-sand bg-ivory">
              <div className="border-b border-sand px-5 py-4">
                <h2 className="font-display text-base font-semibold text-forest">
                  বর্তমান টিম সদস্যরা ({staffUsers.length})
                </h2>
              </div>
              {/* Mobile Staff Cards */}
              <div className="divide-y divide-sand lg:hidden">
                {staffUsers.map((member) => {
                  const role = normalizeAdminRole(member.role);
                  const isSelf = member.id === currentAdminId;
                  return (
                    <div key={member.id} className="space-y-2.5 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-espresso">
                            {member.name}
                            {isSelf && (
                              <span className="ml-1.5 rounded bg-forest/10 px-1.5 py-0.5 text-[10px] font-medium text-forest">
                                আপনি
                              </span>
                            )}
                          </div>
                          <div className="truncate font-mono text-[11px] text-espresso-muted">
                            {member.email}
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={isPending || isSelf}
                          onClick={() => {
                            startTransition(async () => {
                              const res = await toggleStaffActiveAction(
                                member.id,
                                !member.is_active
                              );
                              onNotify(
                                res.ok
                                  ? member.is_active
                                    ? "অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে"
                                    : "অ্যাকাউন্ট সক্রিয় করা হয়েছে"
                                  : res.error || "আপডেট ব্যর্থ"
                              );
                              if (res.ok) router.refresh();
                            });
                          }}
                          className={`shrink-0 rounded-md px-2.5 py-1 text-[11px] font-medium disabled:opacity-60 ${
                            member.is_active
                              ? "bg-forest/10 text-forest"
                              : "bg-terracotta/15 text-terracotta-dark"
                          }`}
                        >
                          {member.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                        </button>
                      </div>
                      <div className="flex items-center gap-2">
                        <CustomSelect
                          value={role}
                          disabled={isPending || isSelf}
                          onChange={(val) => {
                            const nextRole = val as AdminRole;
                            startTransition(async () => {
                              const res = await updateStaffRoleAction(
                                member.id,
                                nextRole
                              );
                              onNotify(
                                res.ok
                                  ? "পদ আপডেট হয়েছে"
                                  : res.error || "আপডেট করা যায়নি"
                              );
                              if (res.ok) router.refresh();
                            });
                          }}
                          options={ROLE_OPTIONS.map((r) => ({
                            value: r.value,
                            label: r.label,
                          }))}
                          wrapperClassName="flex-1 min-w-0"
                          className="h-9 w-full rounded-lg border border-sand bg-linen/60 px-2.5 text-xs font-medium text-espresso focus:border-forest focus:outline-none disabled:opacity-60"
                        />
                        <button
                          type="button"
                          disabled={isPending || isSelf}
                          aria-label="কর্মী মুছুন"
                          onClick={() => {
                            if (
                              !window.confirm(
                                `"${member.name}" (${member.email}) অ্যাকাউন্টটি মুছে ফেলবেন?`
                              )
                            ) {
                              return;
                            }
                            startTransition(async () => {
                              const res = await deleteStaffUserAction(member.id);
                              onNotify(
                                res.ok
                                  ? "কর্মী অ্যাকাউন্ট মুছে ফেলা হয়েছে"
                                  : res.error || "মুছে ফেলা যায়নি"
                              );
                              if (res.ok) router.refresh();
                            });
                          }}
                          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-sand bg-linen/50 text-espresso-muted hover:border-terracotta hover:text-terracotta disabled:opacity-40"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Desktop Staff Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="border-b border-sand bg-linen/70 text-xs font-medium text-espresso-muted">
                    <tr>
                      <th className="px-4 py-3">নাম ও লগইন আইডি</th>
                      <th className="px-4 py-3">পদ (Role)</th>
                      <th className="px-4 py-3">স্ট্যাটাস</th>
                      <th className="px-4 py-3 text-right">অ্যাকশন</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/70">
                    {staffUsers.map((member) => {
                      const role = normalizeAdminRole(member.role);
                      const isSelf = member.id === currentAdminId;
                      return (
                        <tr key={member.id}>
                          <td className="px-4 py-3">
                            <div className="font-medium text-espresso">
                              {member.name}
                              {isSelf && (
                                <span className="ml-2 rounded bg-forest/10 px-1.5 py-0.5 text-[10px] font-medium text-forest">
                                  আপনি
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-xs text-espresso-muted">
                              {member.email}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <CustomSelect
                              value={role}
                              disabled={isPending || isSelf}
                              onChange={(val) => {
                                const nextRole = val as AdminRole;
                                startTransition(async () => {
                                  const res = await updateStaffRoleAction(
                                    member.id,
                                    nextRole
                                  );
                                  onNotify(
                                    res.ok
                                      ? "পদ আপডেট হয়েছে"
                                      : res.error || "আপডেট করা যায়নি"
                                  );
                                  if (res.ok) router.refresh();
                                });
                              }}
                              options={ROLE_OPTIONS.map((r) => ({
                                value: r.value,
                                label: r.label,
                              }))}
                              wrapperClassName="w-44"
                              className="h-8 rounded-lg border border-sand bg-linen/60 px-2.5 text-xs font-medium text-espresso focus:border-forest focus:outline-none disabled:opacity-60"
                            />
                          </td>
                          <td className="px-4 py-3">
                            <button
                              type="button"
                              disabled={isPending || isSelf}
                              onClick={() => {
                                startTransition(async () => {
                                  const res = await toggleStaffActiveAction(
                                    member.id,
                                    !member.is_active
                                  );
                                  onNotify(
                                    res.ok
                                      ? member.is_active
                                        ? "অ্যাকাউন্ট নিষ্ক্রিয় করা হয়েছে"
                                        : "অ্যাকাউন্ট সক্রিয় করা হয়েছে"
                                      : res.error || "আপডেট ব্যর্থ"
                                  );
                                  if (res.ok) router.refresh();
                                });
                              }}
                              className={`rounded-md px-2.5 py-1 text-xs font-medium disabled:opacity-60 ${
                                member.is_active
                                  ? "bg-forest/10 text-forest"
                                  : "bg-terracotta/15 text-terracotta-dark"
                              }`}
                            >
                              {member.is_active ? "সক্রিয়" : "নিষ্ক্রিয়"}
                            </button>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              type="button"
                              disabled={isPending || isSelf}
                              aria-label="কর্মী মুছুন"
                              onClick={() => {
                                if (
                                  !window.confirm(
                                    `"${member.name}" (${member.email}) অ্যাকাউন্টটি মুছে ফেলবেন?`
                                  )
                                ) {
                                  return;
                                }
                                startTransition(async () => {
                                  const res = await deleteStaffUserAction(member.id);
                                  onNotify(
                                    res.ok
                                      ? "কর্মী অ্যাকাউন্ট মুছে ফেলা হয়েছে"
                                      : res.error || "মুছে ফেলা যায়নি"
                                  );
                                  if (res.ok) router.refresh();
                                });
                              }}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-espresso-muted transition-colors hover:bg-terracotta/10 hover:text-terracotta disabled:opacity-40"
                            >
                              <Trash2 className="h-4 w-4" strokeWidth={1.6} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Permission Matrix (Read-only view + Owner-only Edit popup) */}
            <section className="overflow-hidden rounded-xl border border-sand bg-ivory">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-sand px-5 py-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-forest">
                    কার কতটুকু অনুমতি (Permission Matrix)
                  </h2>
                  <p className="mt-1 text-xs text-espresso-muted">
                    {isOwner
                      ? "অনুমতি পরিবর্তন করতে ডান পাশের “এডিট করুন” বাটনে ক্লিক করুন।"
                      : "শুধুমাত্র মালিক (Owner) এই অনুমতি তালিকা পরিবর্তন করতে পারবেন।"}
                  </p>
                </div>
                {isOwner && (
                  <button
                    type="button"
                    onClick={openPermissionModal}
                    className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-forest px-3.5 text-xs font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8]"
                  >
                    <Pencil className="h-3.5 w-3.5" strokeWidth={1.8} />
                    <span>এডিট করুন</span>
                  </button>
                )}
              </div>
              {/* Mobile Permission Matrix Cards */}
              <div className="divide-y divide-sand lg:hidden">
                {PERMISSION_LABELS.map((perm) => (
                  <div key={perm.key} className="space-y-2 p-3">
                    <p className="text-xs font-medium text-espresso">{perm.label}</p>
                    <div className="grid grid-cols-4 gap-1.5">
                      {ROLE_OPTIONS.map((r) => {
                        const allowed =
                          r.value === "owner"
                            ? true
                            : rolePerms[r.value].includes(perm.key);
                        return (
                          <div
                            key={r.value}
                            className={`flex flex-col items-center justify-center rounded-lg border py-1.5 text-[10px] font-medium ${
                              allowed
                                ? "border-forest/25 bg-forest/10 text-forest"
                                : "border-terracotta/25 bg-terracotta/10 text-terracotta"
                            }`}
                          >
                            <span className="truncate">{r.label.split(" ")[0]}</span>
                            {allowed ? (
                              <Check className="mt-0.5 h-3 w-3" strokeWidth={2.4} />
                            ) : (
                              <X className="mt-0.5 h-3 w-3" strokeWidth={2.4} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Permission Matrix Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full min-w-[600px] text-left text-xs">
                  <thead className="border-b border-sand bg-linen/70 text-espresso-muted">
                    <tr>
                      <th className="px-4 py-3 font-medium">সুবিধা / অ্যাক্সেস</th>
                      {ROLE_OPTIONS.map((r) => (
                        <th key={r.value} className="px-3 py-3 text-center font-medium">
                          {r.label.split(" ")[0]}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-sand/60">
                    {PERMISSION_LABELS.map((perm) => (
                      <tr key={perm.key}>
                        <td className="px-4 py-2.5 text-espresso">{perm.label}</td>
                        {ROLE_OPTIONS.map((r) => {
                          const allowed =
                            r.value === "owner"
                              ? true
                              : rolePerms[r.value].includes(perm.key);
                          return (
                            <td key={r.value} className="px-3 py-2 text-center">
                              <span
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-md border ${
                                  allowed
                                    ? "border-forest/25 bg-forest/10 text-forest"
                                    : "border-terracotta/25 bg-terracotta/10 text-terracotta"
                                }`}
                              >
                                {allowed ? (
                                  <Check className="h-4 w-4" strokeWidth={2.2} />
                                ) : (
                                  <X className="h-4 w-4" strokeWidth={2.2} />
                                )}
                              </span>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Owner-only Edit Permissions Popup Modal */}
            {isOwner && permModalOpen && (
              <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-espresso/50 p-4 backdrop-blur-[2px]"
                role="dialog"
                aria-modal="true"
                aria-label="অনুমতি সম্পাদনা"
                onClick={(e) => {
                  if (e.target === e.currentTarget && !isPending) {
                    setPermModalOpen(false);
                  }
                }}
              >
                <div className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-2xl border border-sand bg-ivory shadow-xl">
                  <div className="flex items-start justify-between gap-4 border-b border-sand px-5 py-4">
                    <div>
                      <h3 className="font-display text-lg font-semibold text-forest">
                        অনুমতি সম্পাদনা করুন (Permission Matrix)
                      </h3>
                      <p className="mt-1 text-xs text-espresso-muted">
                        যেকোনো টিক (✓) বা ক্রস (✕) চিহ্নে ক্লিক করে ম্যানেজার, মডারেটর বা সাপোর্ট কর্মীর অনুমতি ঠিক করুন, তারপর “সেভ করুন” চাপুন।
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setPermModalOpen(false)}
                      aria-label="বন্ধ করুন"
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-espresso-muted transition-colors hover:bg-linen hover:text-espresso disabled:opacity-50"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-auto">
                    <table className="w-full min-w-[560px] text-left text-xs">
                      <thead className="sticky top-0 z-10 border-b border-sand bg-linen text-espresso-muted">
                        <tr>
                          <th className="px-4 py-3 font-medium">সুবিধা / অ্যাক্সেস</th>
                          {ROLE_OPTIONS.map((r) => (
                            <th key={r.value} className="px-3 py-3 text-center font-medium">
                              {r.label.split(" ")[0]}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-sand/60">
                        {PERMISSION_LABELS.map((perm) => (
                          <tr key={perm.key}>
                            <td className="px-4 py-2.5 text-espresso">{perm.label}</td>
                            {ROLE_OPTIONS.map((r) => {
                              const isOwnerCol = r.value === "owner";
                              const allowed = isOwnerCol
                                ? true
                                : draftRolePerms[r.value].includes(perm.key);
                              return (
                                <td key={r.value} className="px-3 py-2 text-center">
                                  {isOwnerCol ? (
                                    <span
                                      title="মালিকের পূর্ণ অনুমতি সবসময় চালু থাকে"
                                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-forest/25 bg-forest/10 text-forest"
                                    >
                                      <Check className="h-4 w-4" strokeWidth={2.2} />
                                    </span>
                                  ) : (
                                    <button
                                      type="button"
                                      disabled={isPending}
                                      onClick={() =>
                                        toggleDraftPerm(r.value, perm.key as AdminPermission)
                                      }
                                      title={
                                        allowed
                                          ? "ক্লিক করলে এই অনুমতি বন্ধ হবে"
                                          : "ক্লিক করলে এই অনুমতি চালু হবে"
                                      }
                                      className={`inline-flex h-8 w-8 items-center justify-center rounded-md border transition-colors disabled:opacity-50 ${
                                        allowed
                                          ? "border-forest/30 bg-forest/10 text-forest hover:border-terracotta hover:bg-terracotta/15 hover:text-terracotta"
                                          : "border-terracotta/30 bg-terracotta/10 text-terracotta hover:border-forest hover:bg-forest/15 hover:text-forest"
                                      }`}
                                    >
                                      {allowed ? (
                                        <Check className="h-4 w-4" strokeWidth={2.2} />
                                      ) : (
                                        <X className="h-4 w-4" strokeWidth={2.2} />
                                      )}
                                    </button>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="flex items-center justify-end gap-2.5 border-t border-sand bg-linen/50 px-5 py-3.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => setPermModalOpen(false)}
                      className="inline-flex h-9 items-center justify-center rounded-lg border border-sand bg-ivory px-4 text-xs font-medium text-espresso transition-colors hover:border-espresso/40 disabled:opacity-50"
                    >
                      বাতিল করুন
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => {
                        startTransition(async () => {
                          const res = await saveRolePermissionsAction(
                            JSON.stringify(draftRolePerms)
                          );
                          if (!res.ok) {
                            onNotify(res.error || "অনুমতি সেভ করা যায়নি");
                            return;
                          }
                          if (res.permissionsJson) {
                            setRolePerms(mergeRolePermissions(res.permissionsJson));
                          } else {
                            setRolePerms(draftRolePerms);
                          }
                          setPermModalOpen(false);
                          onNotify("পদ অনুযায়ী অনুমতি সফলভাবে সেভ হয়েছে");
                          router.refresh();
                        });
                      }}
                      className="inline-flex h-9 items-center justify-center rounded-lg bg-forest px-5 text-xs font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
                    >
                      {isPending ? "সেভ হচ্ছে..." : "সেভ করুন"}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* 3. SOCIAL & PAYMENT */}
        {activeSubTab === "social" && canManageSettings && (
          <form
            action={(formData) =>
              saveForm(formData, "সোশ্যাল ও পেমেন্ট সেটিংস সেভ হয়েছে")
            }
            className="space-y-6 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
          >
            <div>
              <h2 className="font-display text-base font-semibold text-forest">
                সোশ্যাল মিডিয়া ও পেমেন্ট সেটিংস
              </h2>
              <p className="mt-1 text-xs text-espresso-muted">
                ফুটারের সোশ্যাল লিংক এবং চেকআউটের পেমেন্ট তথ্য এখান থেকে আপডেট করুন।
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 border-b border-sand/70 pb-5 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-espresso-muted">
                  Facebook পেজ লিংক
                </label>
                <input
                  name="facebook_url"
                  type="url"
                  defaultValue={settings.facebook_url || ""}
                  placeholder="https://facebook.com/naturiquebd"
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  Instagram লিংক
                </label>
                <input
                  name="instagram_url"
                  type="url"
                  defaultValue={settings.instagram_url || ""}
                  placeholder="https://instagram.com/naturiquebd"
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  YouTube চ্যানেল লিংক
                </label>
                <input
                  name="youtube_url"
                  type="url"
                  defaultValue={settings.youtube_url || ""}
                  placeholder="https://youtube.com/@naturiquebd"
                  className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-xs font-medium text-espresso-muted">
                  ক্যাশ অন ডেলিভারি
                </label>
                <CustomSelect
                  name="cod_enabled"
                  value={codEnabled}
                  onChange={setCodEnabled}
                  options={[
                    { value: "1", label: "চালু" },
                    { value: "0", label: "বন্ধ" },
                  ]}
                  wrapperClassName="mt-1"
                  className="h-10 rounded-lg border border-sand bg-linen/60 px-3 text-sm text-espresso focus:border-forest focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-terracotta px-6 text-sm font-medium text-ivory transition-colors hover:bg-forest hover:text-cream disabled:opacity-60"
            >
              সেটিংস সেভ করুন
            </button>
          </form>
        )}

        {/* 4. SECURITY & AUDIT LOG */}
        {activeSubTab === "security" && (
          <div className="space-y-6">
            {/* Staff Own Profile Photo & Bio */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setProfileError("");
                const formData = new FormData(e.currentTarget);
                startTransition(async () => {
                  try {
                    const res = await updateOwnAdminProfileAction(formData);
                    if (res.ok) {
                      setAvatarPreview("");
                      setAvatarFileName("");
                      onNotify("আপনার প্রোফাইল ও ছবি সেভ হয়েছে");
                      router.refresh();
                    } else {
                      setProfileError(res.error || "আপডেট করা যায়নি");
                      onNotify(res.error || "আপডেট করা যায়নি");
                    }
                  } catch {
                    setProfileError("ছবি আপলোড করতে সমস্যা হয়েছে (সর্বোচ্চ ৪ MB, JPG/PNG/WebP)");
                  }
                });
              }}
              className="space-y-4 rounded-xl border border-sand bg-ivory p-5 sm:p-6"
            >
              <div>
                <h2 className="font-display text-base font-semibold text-forest">
                  আমার প্রোফাইল (ছবি ও পরিচিতি)
                </h2>
                <p className="mt-1 text-xs text-espresso-muted">
                  এখানে যোগ করা ছবিটি উপরের অ্যাডমিন/মডারেটর হেডারে আপনার নামের পাশে দেখাবে।
                </p>
              </div>

              {profileError && (
                <div className="rounded-lg border border-terracotta/40 bg-terracotta/10 px-3.5 py-2 text-xs text-terracotta-dark">
                  {profileError}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-sand bg-forest text-lg font-semibold text-ivory">
                  {avatarPreview || currentAdminAvatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={avatarPreview || currentAdminAvatarUrl}
                      alt={currentAdminName}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <span>{(currentAdminName || "A").slice(0, 1).toUpperCase()}</span>
                  )}
                </div>
                <div>
                  <label className="inline-flex cursor-pointer items-center rounded-lg border border-forest/40 bg-linen/60 px-3.5 py-2 text-xs font-medium text-forest transition-colors hover:bg-forest hover:text-ivory">
                    প্রোফাইল ছবি বেছে নিন
                    <input
                      type="file"
                      name="avatar"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) {
                          setAvatarPreview("");
                          setAvatarFileName("");
                          return;
                        }
                        setProfileError("");
                        setAvatarFileName(file.name);
                        setAvatarPreview(URL.createObjectURL(file));
                      }}
                    />
                  </label>
                  <p className="mt-1 text-[11px] text-espresso-muted">
                    {avatarFileName
                      ? `নির্বাচিত: ${avatarFileName} (এবার "প্রোফাইল সেভ করুন"-এ ক্লিক করুন)`
                      : "JPG, PNG বা WebP (সর্বোচ্চ ৪ MB)"}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-espresso-muted">
                    নাম
                  </label>
                  <input
                    name="name"
                    required
                    defaultValue={currentAdminName}
                    className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-espresso-muted">
                    সংক্ষিপ্ত পরিচিতি / নোট
                  </label>
                  <input
                    name="bio"
                    defaultValue={currentAdminBio}
                    placeholder="যেমন: অর্ডার ও সাপোর্ট দায়িত্বপ্রাপ্ত"
                    className="mt-1 h-10 w-full rounded-lg border border-sand bg-linen/60 px-3 text-sm focus:border-forest focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isPending}
                className="inline-flex h-10 items-center justify-center rounded-lg bg-forest px-5 text-sm font-medium text-ivory transition-colors hover:bg-terracotta hover:text-[#FFFDF8] disabled:opacity-60"
              >
                প্রোফাইল সেভ করুন
              </button>
            </form>

            <AdminSecurityPanel
              initialTotpEnabled={totpEnabled}
              securityLogs={canViewSecurity ? securityLogs : []}
              onNotify={onNotify}
            />
          </div>
        )}
      </div>
    </div>
  );
}
