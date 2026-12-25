export type AdminRole = "owner" | "manager" | "moderator" | "support";

export type AdminPermission =
  | "orders:view"
  | "orders:update"
  | "products:view"
  | "products:manage"
  | "coupons:manage"
  | "messages:manage"
  | "complaints:manage"
  | "reviews:manage"
  | "settings:manage"
  | "staff:manage"
  | "security:view";

export interface RoleMeta {
  value: AdminRole;
  label: string;
  shortDesc: string;
  badgeClass: string;
  permissions: AdminPermission[];
}

export const ROLE_META: Record<AdminRole, RoleMeta> = {
  owner: {
    value: "owner",
    label: "মালিক (Owner)",
    shortDesc: "সম্পূর্ণ নিয়ন্ত্রণ — টিম, সেটিংস, পণ্য, অর্ডার ও নিরাপত্তা লগ",
    badgeClass: "bg-forest text-ivory",
    permissions: [
      "orders:view",
      "orders:update",
      "products:view",
      "products:manage",
      "coupons:manage",
      "messages:manage",
      "complaints:manage",
      "reviews:manage",
      "settings:manage",
      "staff:manage",
      "security:view",
    ],
  },
  manager: {
    value: "manager",
    label: "ম্যানেজার (Manager)",
    shortDesc: "অর্ডার, পণ্য, কুপন, বার্তা, অভিযোগ ও রিভিউ পরিচালনা (সেটিংস ও টিম ছাড়া)",
    badgeClass: "bg-terracotta/15 text-terracotta-dark",
    permissions: [
      "orders:view",
      "orders:update",
      "products:view",
      "products:manage",
      "coupons:manage",
      "messages:manage",
      "complaints:manage",
      "reviews:manage",
    ],
  },
  moderator: {
    value: "moderator",
    label: "মডারেটর (Moderator)",
    shortDesc: "অর্ডার স্ট্যাটাস আপডেট, বার্তা, অভিযোগ ও রিভিউ মডারেশন",
    badgeClass: "bg-honey/25 text-espresso",
    permissions: [
      "orders:view",
      "orders:update",
      "products:view",
      "messages:manage",
      "complaints:manage",
      "reviews:manage",
    ],
  },
  support: {
    value: "support",
    label: "সাপোর্ট কর্মী (Support)",
    shortDesc: "শুধু অর্ডার দেখা এবং কাস্টমার বার্তা ও অভিযোগ দেখা/আপডেট",
    badgeClass: "bg-sand/80 text-espresso",
    permissions: [
      "orders:view",
      "messages:manage",
      "complaints:manage",
    ],
  },
};

export const ROLE_OPTIONS: RoleMeta[] = [
  ROLE_META.owner,
  ROLE_META.manager,
  ROLE_META.moderator,
  ROLE_META.support,
];

export const PERMISSION_LABELS: { key: AdminPermission; label: string }[] = [
  { key: "orders:view", label: "অর্ডার দেখা" },
  { key: "orders:update", label: "অর্ডার স্ট্যাটাস পরিবর্তন" },
  { key: "products:view", label: "পণ্যের তালিকা দেখা" },
  { key: "products:manage", label: "পণ্য যোগ, এডিট ও ডিলিট" },
  { key: "coupons:manage", label: "কুপন তৈরি ও পরিচালনা" },
  { key: "messages:manage", label: "গ্রাহক বার্তা পরিচালনা" },
  { key: "complaints:manage", label: "অভিযোগ পরিচালনা" },
  { key: "reviews:manage", label: "রিভিউ অনুমোদন ও ডিলিট" },
  { key: "settings:manage", label: "স্টোর ও ডেলিভারি সেটিংস" },
  { key: "staff:manage", label: "কর্মী/মডারেটর যুক্ত ও নিয়ন্ত্রণ" },
  { key: "security:view", label: "নিরাপত্তা লগ (Audit Log)" },
];

export function normalizeAdminRole(role?: string | null): AdminRole {
  if (
    role === "owner" ||
    role === "manager" ||
    role === "moderator" ||
    role === "support"
  ) {
    return role;
  }
  return "support";
}

export function hasPermission(
  role: AdminRole | string | undefined,
  permission: AdminPermission,
  customMap?: Partial<Record<AdminRole, AdminPermission[]>> | null
): boolean {
  const normalized = normalizeAdminRole(role);
  if (normalized === "owner") return true;
  if (customMap && Array.isArray(customMap[normalized])) {
    return customMap[normalized]!.includes(permission);
  }
  return ROLE_META[normalized].permissions.includes(permission);
}

export type RolePermissionsMap = Record<AdminRole, AdminPermission[]>;

export function getDefaultRolePermissionsMap(): RolePermissionsMap {
  return {
    owner: [...ROLE_META.owner.permissions],
    manager: [...ROLE_META.manager.permissions],
    moderator: [...ROLE_META.moderator.permissions],
    support: [...ROLE_META.support.permissions],
  };
}

export function mergeRolePermissions(rawJson?: string | null): RolePermissionsMap {
  const base = getDefaultRolePermissionsMap();
  if (!rawJson) return base;
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return base;
    const validPerms = new Set(PERMISSION_LABELS.map((p) => p.key));
    for (const role of ["manager", "moderator", "support"] as AdminRole[]) {
      const list = parsed[role];
      if (Array.isArray(list)) {
        base[role] = list
          .map((v) => String(v) as AdminPermission)
          .filter((v) => validPerms.has(v));
      }
    }
    return base;
  } catch {
    return base;
  }
}
