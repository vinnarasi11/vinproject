export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;

  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase environment variables are missing."
    );
  }

  if (key.startsWith("sb_secret_")) {
    throw new Error("Supabase browser authentication requires a publishable or anon key.");
  }

  const parts = key.split(".");
  if (parts.length === 3) {
    let claims: { role?: string; ref?: string };
    try {
      claims = JSON.parse(atob(parts[1].replaceAll("-", "+").replaceAll("_", "/")));
    } catch {
      throw new Error("The legacy Supabase anon key is malformed.");
    }
    if (claims.role !== "anon") throw new Error("Use the legacy anon key for browser authentication.");
    const project = new URL(url).hostname.match(/^([a-z0-9]+)\.supabase\.co$/)?.[1];
    if (project && claims.ref && claims.ref !== project) throw new Error("The Supabase URL and anon key reference different projects.");
  }

  return { url, key };
}
