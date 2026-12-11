import "server-only";

import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { getSupabaseConfig } from "@/lib/supabase/config";

export function createIsolatedAuthClient(fetcher?: typeof fetch) {
  const { url, key } = getSupabaseConfig();
  return createSupabaseClient(url, key, {
    global: { fetch: fetcher },
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}

export async function createClient(fetcher?: typeof fetch) {
  // Ensure authentication runs at request time.
  await connection();

  const cookieStore = await cookies();

  const { url, key } = getSupabaseConfig();

  return createServerClient(url, key, {
    global: { fetch: fetcher },
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },

      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(
            ({ name, value, options }) => {
              cookieStore.set(name, value, options);
            }
          );
        } catch {
          // Session cookies are refreshed by the proxy
          // when called from a Server Component.
        }
      },
    },
  });
}
