import { Suspense, type ReactNode } from "react";
import { connection } from "next/server";


import { Loader2 } from "lucide-react";

import AdminGuard from "@/components/admin/AdminGuard";

import { requireAdmin } from "@/lib/auth/require-admin";

export const instant = false;

async function ProtectedAdmin({
  children,
}: {
  children: ReactNode;
}) {
  // Prevent authentication from running during prerendering.
  await connection();

  await requireAdmin();

  return (
    <AdminGuard>
      {children}
    </AdminGuard>
  );
}

function AdminLoading() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-violet-50">

      <div className="text-center">

        <Loader2 className="mx-auto h-10 w-10 animate-spin text-violet-600" />

        <h2 className="mt-5 font-semibold text-gray-900">
          Verifying Administrator
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Checking your access permissions...
        </p>

      </div>

    </div>
  );
}

export default function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <Suspense fallback={<AdminLoading />}>
      <ProtectedAdmin>
        {children}
      </ProtectedAdmin>
    </Suspense>
  );
}