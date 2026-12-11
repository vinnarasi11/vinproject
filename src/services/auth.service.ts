import { createClient } from "@/lib/supabase/client";
import type { AuthResponse, AuthUser } from "@/types/auth";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { reportCustomerAuthFailure } from "@/lib/auth/customer-auth-errors";

export function mapAuthUser(user: User): AuthUser {
  const fullName = user.user_metadata?.full_name;
  return {
    id: user.id,
    name:
      (typeof fullName === "string" ? fullName.trim() : "") ||
      user.email?.split("@")[0] ||
      (user.phone ? "+" + user.phone.replace(/^\+/, "") : "Customer"),
    email: user.email,
    phone: user.phone || "",
    needsName: !(typeof fullName === "string" && fullName.trim()),
    role: "customer",
  };
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const supabase = createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  return readCustomerProfile(supabase, user);
}

export async function readCustomerProfile(supabase: SupabaseClient, user: User): Promise<AuthUser> {
  const identity = mapAuthUser(user);
  const { data: profile, error, status } = await supabase.from("profiles")
    .select("full_name,contact_email,avatar_url,preferred_language")
    .eq("id", user.id).maybeSingle();
  if (!profile) {
    reportCustomerAuthFailure("customer_profile_read", error ? { ...error, status } : { code: "profile_missing", status });
    return identity;
  }

  const name = profile.full_name?.trim();
  return {
    ...identity,
    name: name || identity.name,
    needsName: !name && identity.needsName,
    contactEmail: profile.contact_email ?? "",
    avatarUrl: typeof profile.avatar_url === "string" && /^\/api\/customer\/avatar\?v=\d+$/.test(profile.avatar_url)
      ? profile.avatar_url : undefined,
    language: profile.preferred_language === "ta" ? "ta" : "en",
  };
}

export async function signOut(): Promise<AuthResponse> {
  const supabase = createClient();

  const { error } = await supabase.auth.signOut();

  if (error) {
    return {
      success: false,
      message: error.message,
    };
  }

  return {
    success: true,
    message: "Logged out successfully",
  };
}
