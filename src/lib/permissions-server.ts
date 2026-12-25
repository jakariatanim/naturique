import { dbGetSettings } from "@/lib/db";
import {
  mergeRolePermissions,
  type AdminPermission,
  type AdminRole,
  type RolePermissionsMap,
} from "@/lib/permissions";

export function getServerRolePermissions(): RolePermissionsMap {
  const settings = dbGetSettings();
  return mergeRolePermissions(settings.role_permissions_json);
}

export function serverHasPermission(
  role: AdminRole | string | undefined,
  permission: AdminPermission
): boolean {
  const map = getServerRolePermissions();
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
