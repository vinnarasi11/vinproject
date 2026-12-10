"use client";

import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { useAdminStore } from "@/stores/admin.store";


import { createClient } from "@/lib/supabase/client";
import { getCurrentAdmin } from "@/services/admin.service";

interface AdminGuardProps {
  children: ReactNode;
}

export default function AdminGuard({
  children,
}: AdminGuardProps) {
  const router = useRouter();

  const admin = useAdminStore((state) => state.admin);
  const loading = useAdminStore((state) => state.loading);
  const login = useAdminStore((state) => state.login);
  const logout = useAdminStore((state) => state.logout);

  useEffect(() => {
    let active = true;

    const supabase = createClient();

    async function initialize() {
      try {
        const currentAdmin = await getCurrentAdmin();

        if (!active) return;

        if (!currentAdmin) {
          logout();
          router.replace("/admin/login");
          return;
        }



        if (active) {
          login(currentAdmin);
        }
      } catch {
        if (active) {
          logout();
          router.replace("/admin/login");
        }
      }
    }

    void initialize();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "SIGNED_OUT") {
        logout();
        router.replace("/admin/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router, login, logout]);

  if (loading || !admin) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-violet-50">

        <div className="text-center">

          <Loader2 className="mx-auto h-10 w-10 animate-spin text-violet-600" />

          <h2 className="mt-5 font-semibold text-gray-900">
            Verifying administrator
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Checking your access permissions...
          </p>

        </div>

      </div>
    );
  }

  return <>{children}</>;
}