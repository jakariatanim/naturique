import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import {
  dbGetAdminCustomers,
  dbGetCategories,
  dbGetComplaints,
  dbGetContactMessages,
  dbGetCoupons,
  dbGetOrders,
  dbGetProducts,
  dbGetReviews,
  dbGetSecurityLogs,
  dbGetSettings,
  dbGetStaffUsers,
} from "@/lib/db";
import { hasPermission, mergeRolePermissions } from "@/lib/permissions";
import { AdminDashboardClient } from "@/components/admin/AdminDashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await getCurrentAdmin();
  if (!admin) {
    redirect("/admin/login");
  }

  const settings = await dbGetSettings();
  const customPerms = mergeRolePermissions(settings.role_permissions_json);
  const orders = hasPermission(admin.role, "orders:view", customPerms)
    ? await dbGetOrders()
    : [];
  const products = hasPermission(admin.role, "products:view", customPerms)
    ? await dbGetProducts()
    : [];
  const categories = await dbGetCategories();
  const contactMessages = hasPermission(admin.role, "messages:manage", customPerms)
    ? await dbGetContactMessages()
    : [];
  const complaints = hasPermission(admin.role, "complaints:manage", customPerms)
    ? await dbGetComplaints()
    : [];
  const reviews = hasPermission(admin.role, "reviews:manage", customPerms)
    ? await dbGetReviews()
    : [];
  const coupons = hasPermission(admin.role, "coupons:manage", customPerms)
    ? await dbGetCoupons()
    : [];
  const securityLogs = hasPermission(admin.role, "security:view", customPerms)
    ? await dbGetSecurityLogs(25)
    : [];
  const staffUsers = hasPermission(admin.role, "staff:manage", customPerms)
    ? await dbGetStaffUsers()
    : [];
  const customers = hasPermission(admin.role, "orders:view", customPerms)
    ? await dbGetAdminCustomers()
    : [];

  return (
    <AdminDashboardClient
      adminId={admin.id}
      adminName={admin.name}
      adminEmail={admin.email}
      adminRole={admin.role}
      adminAvatarUrl={admin.avatar_url}
      adminBio={admin.bio}
      totpEnabled={admin.totp_enabled}
      securityLogs={securityLogs}
      staffUsers={staffUsers}
      customers={customers}
      orders={orders}
      products={products}
      categories={categories}
      settings={settings}
      contactMessages={contactMessages}
      complaints={complaints}
      reviews={reviews}
      coupons={coupons}
    />
  );
}
