import { dbGetSettings } from "@/lib/db";
import {
  mergeRolePermissions,
  type AdminPermission,
  type AdminRole,
  type RolePermissionsMap,
} from "@/lib/permissions";

export async function getServerRolePermissions(): Promise<RolePermissionsMap> {
  const settings = await dbGetSettings();
  return mergeRolePermissions(settings.role_permissions_json);
}

export async function serverHasPermission(
  role: AdminRole | string | undefined,
  permission: AdminPermission
): Promise<boolean> {
  const map = await getServerRolePermissions();
  const normalized: AdminRole =
    role === "owner" ||
    role === "manager" ||
    role === "moderator" ||
    role === "support"
      ? role
      : "owner";
  if (normalized === "owner") return true;
  return map[normalized].includes(permission);
}
