"use client";

import Link from "next/link";
import CustomerAvatar from "@/components/auth/CustomerAvatar";
import { useState } from "react";
import { useRouter } from "next/navigation";

import {

  LogOut,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { useAuthStore } from "@/stores/auth.store";
import { signOut } from "@/services/auth.service";

export default function DashboardHeader() {
  const router = useRouter();

  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);

  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);

    try {
      const response = await signOut();

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      logout();

      toast.success("Logged out successfully");

      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Unable to log out. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 flex items-center
                       justify-between border-b border-gray-100
                       bg-white px-6 py-4">

      <div>

        <h2 className="font-semibold text-gray-900">
          Invite Studio
        </h2>

        <p className="text-sm text-gray-500">
          Customer workspace
        </p>

      </div>

      <div className="flex items-center gap-4">

        <Link href="/dashboard/profile" aria-label="My Profile" className="flex min-w-0 items-center gap-2 rounded-xl focus-visible:outline-violet-600">
          <CustomerAvatar user={user} />
          <span className="hidden max-w-40 truncate text-sm font-semibold text-gray-900 sm:block">
            {user?.needsName ? "My Profile" : user?.name || "Customer"}
          </span>
        </Link>

        <button
          onClick={handleLogout}
          disabled={loading}
          className="flex items-center gap-2 rounded-lg
                     border border-red-100 bg-red-50
                     px-4 py-2 text-sm font-medium
                     text-red-600 hover:bg-red-100
                     disabled:opacity-50"
        >

          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <LogOut className="h-4 w-4" />
          )}

          Logout

        </button>

      </div>

    </header>
  );
}