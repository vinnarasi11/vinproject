import AuthGuard from "@/components/auth/AuthGuard";

import Sidebar from "@/components/dashboard/Sidebar";
import DashboardHeader from "@/components/dashboard/DashboardHeader";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AuthGuard>

      <div className="flex min-h-screen flex-col bg-violet-50/40 lg:flex-row">

        <Sidebar />

        <div className="min-w-0 flex-1">

          <DashboardHeader />

          <main className="p-5 md:p-8">
            {children}
          </main>

        </div>

      </div>

    </AuthGuard>
  );
}