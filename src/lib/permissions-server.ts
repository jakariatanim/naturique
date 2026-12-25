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
  if (
    role !== "owner" &&
    role !== "manager" &&
    role !== "moderator" &&
    role !== "support"
  ) {
    return false;
  }
  if (role === "owner") return true;
  const map = await getServerRolePermissions();
  return map[role].includes(permission);
}
