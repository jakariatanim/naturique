"use server";

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { getCurrentAdmin, hashPassword } from "@/lib/auth";
import { getDb } from "@/lib/db";
import {
  PERMISSION_LABELS,
  hasPermission,
  mergeRolePermissions,
  normalizeAdminRole,
  type AdminPermission,
  type AdminRole,
} from "@/lib/permissions";
import { detectImageFormat, logSecurityEvent } from "@/lib/security";

const AVATAR_UPLOAD_DIR = path.join(process.cwd(), "public", "uploads", "avatars");
const MAX_AVATAR_BYTES = 4 * 1024 * 1024;

export async function updateOwnAdminProfileAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin) {
    return { ok: false, error: "আগে লগইন করুন" };
  }

  const name = String(formData.get("name") || "").trim();
  const bio = String(formData.get("bio") || "").trim().slice(0, 240);
  const avatarFile = formData.get("avatar");

  if (name.length < 2) {
    return { ok: false, error: "সঠিক নাম লিখুন" };
  }

  let nextAvatarUrl = admin.avatar_url || "";
  if (avatarFile instanceof File && avatarFile.size > 0) {
    if (avatarFile.size > MAX_AVATAR_BYTES) {
      return { ok: false, error: "প্রোফাইল ছবি ৪ MB-এর বেশি হতে পারবে না" };
    }
    const buffer = Buffer.from(await avatarFile.arrayBuffer());
    const fmt = detectImageFormat(buffer);
    if (!fmt) {
      return { ok: false, error: "শুধু JPG, PNG বা WebP ছবি আপলোড করুন" };
    }
    fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
    const filename = `staff-${admin.id}-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${fmt.ext}`;
    fs.writeFileSync(path.join(AVATAR_UPLOAD_DIR, filename), buffer);
    nextAvatarUrl = `/uploads/avatars/${filename}`;
  }

  const db = getDb();
  db.prepare(
    "UPDATE admin_users SET name = ?, bio = ?, avatar_url = ? WHERE id = ?"
  ).run(name, bio, nextAvatarUrl, admin.id);

  logSecurityEvent("profile_updated", admin.email, "Updated staff profile & avatar");
  revalidatePath("/admin");
  return { ok: true };
}

export async function createStaffUserAction(formData: FormData): Promise<{
  ok: boolean;
  error?: string;
}> {
  const admin = await getCurrentAdmin();
  if (!admin || !hasPermission(admin.role, "staff:manage")) {
    return { ok: false, error: "শুধুমাত্র মালিক (Owner) নতুন কর্মী যোগ করতে পারবেন" };
  }

  const name = String(formData.get("name") || "").trim();
  const email = String(formData.get("email") || "")
    .trim()
    .toLowerCase();
  const password = String(formData.get("password") || "");
  const role = normalizeAdminRole(String(formData.get("role") || "moderator"));

  if (name.length < 2) {
    return { ok: false, error: "কর্মীর নাম লিখুন" };
  }
  if (email.length < 3 || /\s/.test(email)) {
    return { ok: false, error: "সঠিক ইমেইল বা ইউজারনেম দিন (ফাঁকা স্থান ছাড়া)" };
  }
  if (password.length < 8) {
    return { ok: false, error: "পাসওয়ার্ড কমপক্ষে ৮ অক্ষরের হতে হবে" };
  }

  const db = getDb();
  const existing = db
    .prepare("SELECT id FROM admin_users WHERE email = ?")
    .get(email);
  if (existing) {
    return { ok: false, error: "এই ইমেইল/ইউজারনেম দিয়ে আগেই অ্যাকাউন্ট খোলা আছে" };
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const passwordHash = hashPassword(password, salt);

  db.prepare(
    `INSERT INTO admin_users (email, name, role, is_active, password_hash, salt)
     VALUES (?, ?, ?, 1, ?, ?)`
  ).run(email, name, role, passwordHash, salt);

  logSecurityEvent(
    "staff_created",
    admin.email,
    `Added ${email} as ${role}`
  );

  revalidatePath("/admin");
  return { ok: true };
}

export async function updateStaffRoleAction(
  staffId: number,
  roleInput: AdminRole
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !hasPermission(admin.role, "staff:manage")) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  const role = normalizeAdminRole(roleInput);
  if (Number(staffId) === admin.id && role !== "owner") {
    return { ok: false, error: "নিজের মালিক (Owner) পদ পরিবর্তন করা যাবে না" };
  }

  const db = getDb();
  const target = db
    .prepare("SELECT id, email, role FROM admin_users WHERE id = ?")
    .get(Number(staffId)) as { id: number; email: string; role: string } | undefined;
  if (!target) {
    return { ok: false, error: "ব্যবহারকারী পাওয়া যায়নি" };
  }

  db.prepare("UPDATE admin_users SET role = ? WHERE id = ?").run(
    role,
    Number(staffId)
  );
  logSecurityEvent(
    "staff_role_updated",
    admin.email,
    `Changed ${target.email} role from ${target.role} to ${role}`
  );

  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleStaffActiveAction(
  staffId: number,
  active: boolean
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !hasPermission(admin.role, "staff:manage")) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  if (Number(staffId) === admin.id && !active) {
    return { ok: false, error: "নিজের অ্যাকাউন্ট নিষ্ক্রিয় করা যাবে না" };
  }

  const db = getDb();
  const target = db
    .prepare("SELECT id, email FROM admin_users WHERE id = ?")
    .get(Number(staffId)) as { id: number; email: string } | undefined;
  if (!target) {
    return { ok: false, error: "ব্যবহারকারী পাওয়া যায়নি" };
  }

  db.prepare("UPDATE admin_users SET is_active = ? WHERE id = ?").run(
    active ? 1 : 0,
    Number(staffId)
  );
  if (!active) {
    db.prepare("DELETE FROM sessions WHERE user_id = ?").run(Number(staffId));
  }

  logSecurityEvent(
    active ? "staff_enabled" : "staff_disabled",
    admin.email,
    `${active ? "Enabled" : "Disabled"} ${target.email}`
  );

  revalidatePath("/admin");
  return { ok: true };
}

export async function deleteStaffUserAction(
  staffId: number
): Promise<{ ok: boolean; error?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || !hasPermission(admin.role, "staff:manage")) {
    return { ok: false, error: "অনুমতি নেই" };
  }

  if (Number(staffId) === admin.id) {
    return { ok: false, error: "নিজের অ্যাকাউন্ট মুছে ফেলা যাবে না" };
  }

  const db = getDb();
  const target = db
    .prepare("SELECT id, email, role FROM admin_users WHERE id = ?")
    .get(Number(staffId)) as { id: number; email: string; role: string } | undefined;
  if (!target) {
    return { ok: false, error: "ব্যবহারকারী পাওয়া যায়নি" };
  }

  db.prepare("DELETE FROM sessions WHERE user_id = ?").run(Number(staffId));
  db.prepare("DELETE FROM admin_users WHERE id = ?").run(Number(staffId));

  logSecurityEvent("staff_deleted", admin.email, `Deleted ${target.email}`);

  revalidatePath("/admin");
  return { ok: true };
}

export async function toggleRolePermissionAction(
  role: AdminRole,
  permission: AdminPermission,
  allowed: boolean
): Promise<{ ok: boolean; error?: string; permissionsJson?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "owner") {
    return { ok: false, error: "শুধুমাত্র মালিক (Owner) অনুমতি পরিবর্তন করতে পারবেন" };
  }
  if (role === "owner") {
    return { ok: false, error: "মালিকের (Owner) পূর্ণ অনুমতি সবসময় চালু থাকবে" };
  }

  const validPerms = new Set(PERMISSION_LABELS.map((p) => p.key));
  if (!validPerms.has(permission)) {
    return { ok: false, error: "অবৈধ অনুমতি" };
  }

  const db = getDb();
  const row = db
    .prepare("SELECT value FROM site_settings WHERE key = 'role_permissions_json'")
    .get() as { value: string } | undefined;
  const currentMap = mergeRolePermissions(row?.value);
  const nextSet = new Set<AdminPermission>(currentMap[role]);
  if (allowed) {
    nextSet.add(permission);
  } else {
    nextSet.delete(permission);
  }
  currentMap[role] = Array.from(nextSet);

  const permissionsJson = JSON.stringify(currentMap);
  db.prepare(
    `INSERT INTO site_settings (key, value) VALUES ('role_permissions_json', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(permissionsJson);

  logSecurityEvent(
    "role_permission_updated",
    admin.email,
    `${allowed ? "Granted" : "Revoked"} ${permission} for ${role}`
  );
  revalidatePath("/admin");
  return { ok: true, permissionsJson };
}

export async function saveRolePermissionsAction(
  rawPermissionsJson: string
): Promise<{ ok: boolean; error?: string; permissionsJson?: string }> {
  const admin = await getCurrentAdmin();
  if (!admin || admin.role !== "owner") {
    return { ok: false, error: "শুধুমাত্র মালিক (Owner) অনুমতি পরিবর্তন করতে পারবেন" };
  }

  const safeMap = mergeRolePermissions(rawPermissionsJson);
  const permissionsJson = JSON.stringify(safeMap);

  const db = getDb();
  db.prepare(
    `INSERT INTO site_settings (key, value) VALUES ('role_permissions_json', ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`
  ).run(permissionsJson);

  logSecurityEvent(
    "role_permissions_saved",
    admin.email,
    "Updated role permission matrix"
  );
  revalidatePath("/admin");
  return { ok: true, permissionsJson };
}
