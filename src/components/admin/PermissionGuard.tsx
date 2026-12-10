"use client";

import type { ReactNode } from "react";
import { ShieldAlert } from "lucide-react";

import { useAdminStore } from "@/stores/admin.store";
import { hasPermission } from "@/lib/auth/permissions";

import type { AdminSection } from "@/types/admin";

interface PermissionGuardProps {
  section: AdminSection;
  children: ReactNode;
  fallback?: ReactNode;
}

export default function PermissionGuard({
  section,
  children,
  fallback,
}: PermissionGuardProps) {
  const admin = useAdminStore((state) => state.admin);

  if (!admin || !hasPermission(admin.role, section)) {
    return (
      fallback ?? (
        <div className="flex min-h-[400px] items-center justify-center p-6">
          <div className="max-w-md rounded-3xl border border-red-100 bg-white p-8 text-center shadow-sm">

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50">
              <ShieldAlert className="h-8 w-8 text-red-600" />
            </div>

            <h2 className="text-xl font-bold text-gray-900">
              Access Restricted
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              Your administrator role does not have permission
              to access this section.
            </p>

            <p className="mt-2 text-sm text-gray-500">
              Contact your Super Administrator for assistance.
            </p>

          </div>
        </div>
      )
    );
  }

  return <>{children}</>;
}