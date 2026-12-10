import { createClient } from "@/lib/supabase/client";
import type { AuthResponse, AuthUser } from "@/types/auth";
import type { User } from "@supabase/supabase-js";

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

  const identity = mapAuthUser(user);
  const { data: profile } = await supabase.from("profiles")
    .select("full_name,contact_email,avatar_url,preferred_language")
    .eq("id", user.id).maybeSingle();
  if (!profile) return identity;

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
