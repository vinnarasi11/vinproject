"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { loginCustomer, registerCustomer } from "@/app/signup/actions";
import type { EventCategory } from "@/types/template";
import PasswordField from "./PasswordField";

const field = "mt-2 h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-stone-900 focus-visible:outline-violet-700";

export default function LoginForm({ signup = false, collection }: { signup?: boolean; collection?: EventCategory }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const result = await (signup ? registerCustomer(form) : loginCustomer(form));
      if (result.signedIn) {
        router.replace(collection ? `/dashboard/templates?category=${encodeURIComponent(collection)}` : "/dashboard");
        router.refresh();
      } else if (result.checkEmail) {
        router.replace("/check-email");
      } else {
        setMessage(result.message);
      }
    } catch {
      setMessage("Unable to complete the request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = signup ? "Create your account" : "Sign in";
  return (
    <div className="w-full max-w-md">
      <h1 className="text-4xl font-semibold tracking-tight text-stone-900">{title}</h1>
      <p className="mb-6 mt-2 text-sm leading-6 text-stone-600">
        {signup ? "Set up your KV Studio account with your email address." : "Use your email address and password to access your workspace."}
      </p>

      <form onSubmit={submit}>
        <fieldset disabled={busy} className="min-w-0 space-y-4">
          {signup && (
            <label className="block text-sm font-medium">Full name
              <input className={field} name="name" autoComplete="name" maxLength={100} required />
            </label>
          )}
          <label className="block text-sm font-medium">Email address
            <input className={field} name="email" type="email" autoComplete={signup ? "email" : "username"} maxLength={254} required />
          </label>
          <PasswordField name="password" label="Password" newPassword={signup} />
          {signup && <PasswordField name="confirmPassword" label="Confirm password" newPassword />}
          {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
          <button type="submit" disabled={busy} className="h-12 w-full rounded-lg bg-primary-dark font-semibold text-white hover:bg-violet-950 disabled:opacity-55">
            {busy ? "Please wait..." : title}
          </button>
        </fieldset>
      </form>

      {!signup && <Link href="/forgot-password" className="mt-5 block text-sm font-semibold text-violet-700 hover:underline">Forgot password?</Link>}
      <Link href={signup ? "/login" : "/signup"} className="mt-5 inline-block text-sm font-semibold text-violet-700 hover:underline">
        {signup ? "Back to sign in" : "New to KV Studio? Sign up"}
      </Link>
    </div>
  );
}
