import "server-only";

import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import {
  isAdminRole,
  hasPermission,
} from "@/lib/auth/permissions";

import type {
  AdminUser,
  AdminSection,
} from "@/types/admin";

export async function getAdminUser(): Promise<AdminUser | null> {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return null;
  }

  const {
    data: adminRole,
    error: roleError,
  } = await supabase
    .from("admin_roles")
    .select("role, is_active")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .maybeSingle();

  if (
    roleError ||
    !adminRole ||
    !isAdminRole(adminRole.role)
  ) {
    return null;
  }

  return {
    id: user.id,

    name:
      user.user_metadata?.full_name ||
      user.email?.split("@")[0] ||
      "Administrator",

    email: user.email || "",

    role: adminRole.role,
  };
}

export async function requireAdmin(): Promise<AdminUser> {
  const admin = await getAdminUser();

  if (!admin) {
    redirect("/admin/login");
  }

  return admin;
}

export async function requireAdminPermission(
  section: AdminSection
): Promise<AdminUser> {
  const admin = await requireAdmin();

  if (!hasPermission(admin.role, section)) {
    redirect("/admin");
  }

  return admin;
}