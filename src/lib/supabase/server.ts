import "server-only";

import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { connection } from "next/server";

import { getSupabaseConfig } from "@/lib/supabase/config";

export async function createClient() {
  // Ensure authentication runs at request time.
  await connection();

  const cookieStore = await cookies();

  const { url, key } = getSupabaseConfig();

  return createServerClient(url, key, {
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