"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ChartNoAxesCombined,
} from "lucide-react";
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Mail,
  LayoutTemplate,
  UserCheck,
  Bell,
  ClipboardList,
  LogOut,
  Loader2,
  ChevronRight,
} from "lucide-react";

import { toast } from "sonner";

import { useAdminStore } from "@/stores/admin.store";
import { signOutAdmin } from "@/services/admin.service";

import {
  hasPermission,
  getRoleLabel,
} from "@/lib/auth/permissions";

import type { AdminSection } from "@/types/admin";

interface AdminSidebarProps {
  active: AdminSection;
  onChange: (section: AdminSection) => void;
}

const navigation = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
  },
  {
    id: "users",
    label: "Users",
    icon: Users,
  },
  {
    id: "invitations",
    label: "Invitations",
    icon: Mail,
  },
  {
    id: "templates",
    label: "Templates",
    icon: LayoutTemplate,
  },
  {
    id: "guests",
    label: "Guests",
    icon: UserCheck,
  },
  {
    id: "reminders",
    label: "Reminders",
    icon: Bell,
  },
  {
    id: "audit",
    label: "Audit Logs",
    icon: ClipboardList,
  },
  {
  id: "analytics",
  label: "Analytics",
  icon: ChartNoAxesCombined,
},
] satisfies {
  id: AdminSection;
  label: string;
  icon: typeof LayoutDashboard;
}[];

export default function AdminSidebar({
  active,
  onChange,
}: AdminSidebarProps) {
  const router = useRouter();

  const admin = useAdminStore((state) => state.admin);
  const logout = useAdminStore((state) => state.logout);

  const [loggingOut, setLoggingOut] = useState(false);

  // Display only permitted navigation items.

  const visibleNavigation = navigation.filter(
    (item) =>
      admin && hasPermission(admin.role, item.id)
  );

  // Real Supabase logout.

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      const response = await signOutAdmin();

      if (!response.success) {
        toast.error(response.message);
        return;
      }

      logout();

      toast.success("Admin logged out successfully.");

      router.replace("/admin/login");
      router.refresh();
    } catch {
      toast.error("Unable to log out. Please try again.");
    } finally {
      setLoggingOut(false);
    }
  }

  if (!admin) {
    return null;
  }

  const initials = admin.name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((name) => name.charAt(0).toUpperCase())
    .join("") || "A";

  return (
    <aside
      className="
        flex w-full shrink-0 flex-col
        border-b border-violet-100 bg-white
        lg:sticky lg:top-0 lg:h-screen
        lg:w-64 lg:border-b-0 lg:border-r
      "
    >
      {/* Brand Header */}

      <div className="flex items-center gap-3 border-b border-violet-100 px-5 py-6">

        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-violet-600 shadow-md shadow-violet-200">

          <ShieldCheck className="h-6 w-6 text-white" />

        </div>

        <div className="min-w-0">

          <h1 className="text-lg font-bold tracking-tight text-gray-900">
            Invite Studio
          </h1>

          <p className="mt-0.5 text-xs font-medium text-violet-600">
            Administration Portal
          </p>

        </div>

      </div>

      {/* Administrator Profile */}

      <div className="mx-4 mt-5 hidden rounded-2xl border border-violet-100 bg-violet-50 p-3 lg:block">

        <div className="flex items-center gap-3">

          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-600 text-sm font-bold text-white">

            {initials}

          </div>

          <div className="min-w-0 flex-1">

            <p className="truncate text-sm font-semibold text-gray-900">
              {admin.name}
            </p>

            <p className="mt-1 truncate text-xs text-gray-500">
              {admin.email}
            </p>

          </div>

        </div>

        <div className="mt-3 flex items-center gap-2 rounded-lg bg-white px-3 py-2">

          <ShieldCheck className="h-4 w-4 text-violet-600" />

          <span className="text-xs font-semibold text-violet-700">
            {getRoleLabel(admin.role)}
          </span>

        </div>

      </div>

      {/* Navigation */}

      <nav
        aria-label="Admin navigation"
        className="flex flex-1 flex-col overflow-hidden px-4 py-5"
      >

        <p className="mb-3 hidden px-3 text-[11px] font-semibold uppercase tracking-widest text-gray-400 lg:block">
          Management
        </p>

        <div className="flex gap-2 overflow-x-auto lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto">

          {visibleNavigation.map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;

            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onChange(item.id)}
                className={`
                  group flex shrink-0 items-center gap-3
                  whitespace-nowrap rounded-xl px-4 py-3
                  text-left text-sm font-medium
                  transition-all duration-200 lg:w-full
                  ${
                    isActive
                      ? "bg-violet-600 text-white shadow-md shadow-violet-200"
                      : "text-gray-600 hover:bg-violet-50 hover:text-violet-700"
                  }
                `}
              >

                <Icon
                  className={`
                    h-5 w-5 shrink-0
                    ${
                      isActive
                        ? "text-white"
                        : "text-gray-400 group-hover:text-violet-600"
                    }
                  `}
                />

                <span className="flex-1">
                  {item.label}
                </span>

                {isActive && (
                  <ChevronRight className="hidden h-4 w-4 lg:block" />
                )}

              </button>
            );
          })}

        </div>

      </nav>

      {/* Bottom Section */}

      <div className="border-t border-gray-100 p-4">

        <div className="mb-4 hidden items-center gap-2 rounded-xl bg-gray-50 px-3 py-3 lg:flex">

          <ShieldCheck className="h-4 w-4 text-violet-600" />

          <span className="text-xs font-medium text-gray-600">
            Administrator session
          </span>

        </div>

        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="
            flex w-full items-center justify-center
            gap-3 rounded-xl border border-red-100
            bg-red-50 px-4 py-3 text-sm font-semibold
            text-red-600 transition-colors
            hover:bg-red-100 disabled:cursor-not-allowed
            disabled:opacity-60 lg:justify-start
          "
        >

          {loggingOut ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <LogOut className="h-5 w-5" />
          )}

          {loggingOut ? "Signing out..." : "Logout"}

        </button>

        <p className="mt-4 hidden text-center text-[11px] text-gray-400 lg:block">
          Invite Studio Admin v1.0
        </p>

      </div>

    </aside>
  );
}