"use client";

import Link from "next/link";
import CustomerAvatar from "@/components/auth/CustomerAvatar";
import { useAuthStore } from "@/stores/auth.store";

export default function DashboardHeader() {
  const user = useAuthStore((state) => state.user);

  return (
    <header className="sticky top-0 z-30 flex items-center
                       justify-between border-b border-violet-100
                       bg-white/95 backdrop-blur px-6 py-4">

      <div>

        <h2 className="font-semibold text-gray-900">
          KV Studio
        </h2>

        <p className="text-sm text-gray-500">
          Customer workspace
        </p>

      </div>

      <Link href="/dashboard/profile" aria-label="My Profile" className="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-violet-600">
        <CustomerAvatar user={user} />
        <span className="hidden max-w-40 truncate text-sm font-semibold text-gray-900 sm:block">
          {user?.needsName ? "My Profile" : user?.name || "Customer"}
        </span>
      </Link>

    </header>
  );
}