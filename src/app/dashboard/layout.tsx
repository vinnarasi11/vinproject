import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

import AuthGuard from "@/components/auth/AuthGuard";
import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";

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

  return (
    <AuthGuard>

      <div className="flex min-h-screen flex-col bg-gray-50 lg:flex-row">

        <Sidebar />

        <div className="min-w-0 flex-1">

          <DashboardHeader />

          <main className="p-4 md:p-8">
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