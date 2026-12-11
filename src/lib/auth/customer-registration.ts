import "server-only";

export function canUseSignupSession() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return false;

  try {
    const { hostname, protocol } = new URL(url);
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
    return local && ["http:", "https:"].includes(protocol)
      && process.env.NODE_ENV === "development"
      && process.env.ALLOW_UNVERIFIED_PHONE_SIGNUP === "true";
  } catch {
    return false;
  }
}
