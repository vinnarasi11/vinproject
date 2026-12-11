import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";
import { readCustomerProfile } from "@/services/auth.service";

export const instant = false;

async function ProtectedDashboard({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    redirect("/login");
  }

  const profile = await readCustomerProfile(supabase, user);

  return (
    <AuthGuard initialUser={profile}>

      <div className="studio-workspace flex min-h-screen flex-col lg:flex-row">

        <Sidebar />

        <div className="min-w-0 flex-1">

          <DashboardHeader />

          <main className="mx-auto w-full max-w-[1680px] p-4 md:p-8">
            {children}
          </main>

        </div>

      </div>

    </AuthGuard>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center
                        justify-center">
          Loading dashboard...
        </div>
      }
    >
      <ProtectedDashboard>
        {children}
      </ProtectedDashboard>
    </Suspense>
  );
}
