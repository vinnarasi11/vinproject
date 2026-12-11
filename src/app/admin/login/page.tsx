"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

import {
  ShieldCheck,
  Mail,
  Lock,
  Eye,
  EyeOff,
  Loader2,
  ArrowLeft,
  LogIn,
} from "lucide-react";

import { toast } from "sonner";

import { signInAdmin } from "@/services/admin.service";
import { useAdminStore } from "@/stores/admin.store";

export default function AdminLoginPage() {
  const router = useRouter();

  const login = useAdminStore((state) => state.login);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;
    if (!email.trim() || !password) {
      toast.error("Enter your email and password.");
      return;
    }

    setLoading(true);

    try {
      const response = await signInAdmin(email, password);

      if (!response.success || !response.user) {
        toast.error(response.message);
        return;
      }

      login(response.user);

      toast.success("Admin login successful.");

      router.replace("/admin");
      router.refresh();
    } catch {
      toast.error("Unable to sign in. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-violet-950 via-[#321650] to-violet-800 p-6">

      <div className="studio-enter w-full max-w-md rounded-2xl border border-violet-100 bg-white p-8 shadow-xl md:p-10">

        <Link
          href="/"
          className="mb-8 inline-flex items-center gap-2 text-sm text-gray-500 hover:text-violet-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to website
        </Link>

        <div className="mb-8 text-center">

          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-100">

            <ShieldCheck className="h-10 w-10 text-violet-600" />

          </div>

          <h1 className="text-3xl font-bold text-gray-900">
            Admin Portal
          </h1>

          <p className="mt-3 text-sm text-gray-500">
            Sign in to manage KV Studio.
          </p>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          <div>

            <label
              htmlFor="admin-email"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Admin email
            </label>

            <div className="relative">

              <Mail className="absolute left-4 top-4 h-5 w-5 text-gray-400" />

              <input
                id="admin-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) =>
                  setEmail(event.target.value)
                }
                placeholder="admin@example.com"
                className="h-14 w-full rounded-xl border border-gray-200 pl-12 pr-4 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />

            </div>

          </div>

          <div>

            <label
              htmlFor="admin-password"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Password
            </label>

            <div className="relative">

              <Lock className="absolute left-4 top-4 h-5 w-5 text-gray-400" />

              <input
                id="admin-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) =>
                  setPassword(event.target.value)
                }
                placeholder="Enter your password"
                className="h-14 w-full rounded-xl border border-gray-200 pl-12 pr-12 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100"
              />

              <button
                type="button"
                aria-label={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                onClick={() =>
                  setShowPassword(!showPassword)
                }
                className="absolute right-4 top-4 text-gray-400 hover:text-gray-600"
              >

                {showPassword ? (
                  <EyeOff className="h-5 w-5" />
                ) : (
                  <Eye className="h-5 w-5" />
                )}

              </button>

            </div>

          </div>

          <button
            type="submit"
            disabled={loading}
            className="flex h-14 w-full items-center justify-center gap-3 rounded-xl bg-violet-600 font-semibold text-white transition hover:bg-violet-700 disabled:opacity-60"
          >

            {loading ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" />
                Verifying credentials...
              </>
            ) : (
              <>
                <LogIn className="h-5 w-5" />
                Admin Login
              </>
            )}

          </button>

        </form>

        <div className="mt-8 flex items-center justify-center gap-2 text-xs text-gray-500">

          <ShieldCheck className="h-4 w-4 text-violet-600" />

          Authorized administrators only

        </div>

      </div>

    </main>
  );
}