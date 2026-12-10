import { createClient } from "@/lib/supabase/client";

import { isAdminRole } from "@/lib/auth/permissions";

import type {
  AdminUser,
  AdminAuthResponse,
} from "@/types/admin";

export async function getCurrentAdmin(): Promise<AdminUser | null> {
  try {
    const response = await fetch("/api/admin/session", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
    });

    if (!response.ok) {
      return null;
    }

    const result = await response.json();

    if (
      !result.success ||
      !result.admin ||
      !isAdminRole(result.admin.role)
    ) {
      return null;
    }

    return result.admin as AdminUser;
  } catch (error) {
    console.error("Admin verification failed:", error);

    return null;
  }
}

export async function signInAdmin(email: string, password: string): Promise<AdminAuthResponse> {
  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password });
  if (error || !data.user) return { success: false, message: "Invalid email or password." };

  const admin = await getCurrentAdmin();
  if (!admin) {
    await supabase.auth.signOut({ scope: "local" });
    return { success: false, message: "Administrator access denied." };
  }

  return { success: true, message: "Admin login successful.", user: admin };
}

export async function signOutAdmin(): Promise<AdminAuthResponse> {
  try {
    const supabase = createClient();

    const { error } = await supabase.auth.signOut({
      scope: "local",
    });

    if (error) {
      return {
        success: false,
        message: "Unable to log out.",
      };
    }

    return {
      success: true,
      message: "Admin logged out successfully.",
    };
  } catch (error) {
    console.error("Admin logout failed:", error);

    return {
      success: false,
      message: "Something went wrong during logout.",
    };
  }
}