"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePathname } from "next/navigation";
import {
  Mail,
  LayoutDashboard,
  LayoutTemplate,
  CalendarDays,
  Users,
  Bell,
  Settings,
  LogOut,
  Plus,
} from "lucide-react";

import { toast } from "sonner";
import { useState } from "react";
import { signOut } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";

const menu = [
  {
    name: "Overview",
    href: "/dashboard",
    icon: LayoutDashboard,
    enabled: true,
  },
  {
    name: "My Invitations",
    href: "/dashboard/invitations",
    icon: Mail,
    enabled: true,
  },
  {
    name: "Templates",
    href: "/templates",
    icon: LayoutTemplate,
    enabled: true,
  },
  {
    name: "Events",
    href: "/dashboard/events",
    icon: CalendarDays,
    enabled: true,
  },
  {
    name: "Guests",
    href: "/dashboard/guests",
    icon: Users,
    enabled: true,
  },
  {
    name: "Reminders",
    href: "/dashboard/reminders",
    icon: Bell,
    enabled: true,
  },
  {
    name: "Settings",
    href: "/dashboard/settings",
    icon: Settings,
    enabled: true,
  },
  {
  label: "Guests",
  href: "/dashboard/guests",
  icon: Users,
},
{
  label: "Reminders",
  href: "/dashboard/reminders",
  icon: Bell,
},
];

export default function Sidebar() {
  const router = useRouter();
  const pathname = usePathname();
  const logout = useAuthStore((state) => state.logout);

  const [signingOut, setSigningOut] = useState(false);

  async function handleLogout() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      const response = await signOut();
      if (!response.success) { toast.error(response.message); return; }
      logout();
      router.replace("/login");
      router.refresh();
    } catch {
      toast.error("Unable to log out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <aside className="flex w-full shrink-0 flex-col border-r border-violet-100 bg-white p-5 lg:min-h-screen lg:w-64">

      <Link
        href="/"
        className="mb-8 flex items-center gap-3"
      >
        <div className="rounded-xl bg-lavender p-2.5">
          <Mail
            size={23}
            className="text-primary-dark"
          />
        </div>

        <span className="font-display text-xl font-semibold text-primary-dark">
          Invite Studio
        </span>
      </Link>

      <Link
        href="/templates"
        className="mb-8 flex items-center justify-center gap-2 rounded-xl bg-primary-dark px-4 py-3.5 text-sm font-semibold text-white"
      >
        <Plus size={19} />
        Create Invitation
      </Link>

      <p className="mb-4 px-3 text-xs font-semibold tracking-widest text-gray-400">
        WORKSPACE
      </p>

      <nav className="space-y-2">

        {menu.map((item) => {
          const Icon = item.icon;

          if (!item.enabled) {
            return (
              <button
                key={item.href}
                onClick={() =>
                  toast.info(
                    `${item.name} will be available in the next stage.`
                  )
                }
                className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm text-gray-500 hover:bg-violet-50"
              >
                <Icon size={19} />
                {item.name}
              </button>
            );
          }

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm ${
                pathname === item.href
                  ? "bg-lavender font-semibold text-primary-dark"
                  : "text-gray-600 hover:bg-violet-50"
              }`}
            >
              <Icon size={19} />
              {item.name}
            </Link>
          );
        })}

      </nav>

      <div className="mt-auto pt-10">

        <button
          onClick={handleLogout}
        disabled={signingOut}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut size={19} />
          Logout
        </button>

      </div>

    </aside>
  );
}