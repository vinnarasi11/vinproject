import "server-only";

export function allowDevelopmentRegistration() {
  if (process.env.NODE_ENV !== "development" || process.env.ALLOW_UNVERIFIED_PHONE_SIGNUP !== "true") return false;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!url) return false;

  try {
    const { hostname, protocol } = new URL(url);
    return ["localhost", "127.0.0.1", "[::1]"].includes(hostname)
      && ["http:", "https:"].includes(protocol);
  } catch {
    return false;
  }
}
