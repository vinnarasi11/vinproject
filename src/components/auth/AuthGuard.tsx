"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { createClient } from "@/lib/supabase/client";

import { useAuthStore } from "@/stores/auth.store";
import type { AuthUser } from "@/types/auth";


import { getCurrentUser } from "@/services/auth.service";

interface AuthGuardProps {
  children: ReactNode;
  initialUser?: AuthUser;
}

export default function AuthGuard({
  children,
  initialUser,
}: AuthGuardProps) {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const loading = useAuthStore((state) => state.loading);

  const login = useAuthStore((state) => state.login);
  const logout = useAuthStore((state) => state.logout);

  useEffect(() => {
    let active = true;

    const supabase = createClient();

    async function initialize() {
      try {


        const user = await getCurrentUser();

        if (!active) return;

        if (!user) {
          logout();
          router.replace("/login");
          return;
        }

        login(user);
      } catch {
        if (active) {
          logout();
          router.replace("/login");
        }
      }
    }

    if (initialUser) {
      login(initialUser);
    } else {
      void initialize();
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (!active) return;

        if (event === "SIGNED_OUT") {
          logout();
          router.replace("/login");
        }

        if (event === "USER_UPDATED" && session?.user) {
          setTimeout(() => {
            if (active) void initialize();
          }, 0);
        }
      }
    );

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [initialUser, router, login, logout]);

  if (loading || !user || (initialUser && initialUser.id !== user.id)) {
    return (
      <div className="flex min-h-screen items-center
                      justify-center bg-violet-50">

        <div className="text-center">

          <Loader2 className="mx-auto h-9 w-9
                              animate-spin text-violet-600" />

          <p className="mt-4 text-gray-500">
            Verifying your session...
          </p>

        </div>

      </div>
    );
  }

  return <>{children}</>;
}
