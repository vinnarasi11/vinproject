"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Phone } from "lucide-react";
import { registerCustomer } from "@/app/signup/actions";
import { createClient } from "@/lib/supabase/client";
import { customerPhoneSchema } from "@/schemas/auth";
import PasswordField from "./PasswordField";

const field = "mt-2 h-12 w-full rounded-xl border border-gray-300 px-3 focus-visible:outline-violet-600";

export default function LoginForm({ signup = false, registrationAvailable = false } = {}) {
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
      if (signup) {
        const result = await registerCustomer(form);
        if (result.message) { setMessage(result.message); return; }
      } else {
        const phone = customerPhoneSchema.safeParse({
          countryCode: form.get("countryCode"), mobile: form.get("mobile"),
        });
        if (!phone.success) { setMessage(phone.error.issues[0].message); return; }
        const { error } = await createClient().auth.signInWithPassword({
          phone: phone.data, password: String(form.get("password") ?? ""),
        });
        if (error) {
          setMessage("Unable to sign in. Check your mobile number and password.");
          return;
        }
      }
      router.replace("/dashboard");
      router.refresh();
    } catch {
      setMessage("Unable to complete the request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const title = signup ? "Create your account" : "Sign in";
  return (
    <div className="w-full max-w-md">
      <Phone className="mb-5 h-8 w-8 text-violet-600" aria-hidden="true" />
      <h1 className="mb-6 text-3xl font-bold text-gray-900">{title}</h1>
      {signup && !registrationAvailable ? (
        <p className="mb-5 text-sm text-gray-700">New customer registration is currently closed.</p>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          {signup && <>
            <label className="block text-sm font-medium">Full name
              <input className={field} name="name" autoComplete="name" maxLength={100} required />
            </label>
            <label className="block text-sm font-medium">Contact email (optional)
              <input className={field} name="email" type="email" autoComplete="email" maxLength={254} />
            </label>
          </>}
          <div className="grid grid-cols-[6rem_minmax(0,1fr)] gap-3">
            <label className="block text-sm font-medium">Country code
              <input className={field} name="countryCode" type="tel" autoComplete="tel-country-code" defaultValue="+91" maxLength={4} required />
            </label>
            <label className="block text-sm font-medium">Mobile number
              <input className={field} name="mobile" type="tel" autoComplete="tel-national" maxLength={24} required />
            </label>
          </div>
          <PasswordField name="password" label="Password" newPassword={signup} />
          {signup && <PasswordField name="confirmPassword" label="Confirm password" newPassword />}
          {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
          <button disabled={busy} className="h-12 w-full rounded-xl bg-violet-700 font-semibold text-white hover:bg-violet-800 disabled:opacity-60">
            {busy ? "Please wait..." : title}
          </button>
        </form>
      )}
      <Link href={signup ? "/login" : "/signup"} className="mt-5 inline-block text-sm font-semibold text-violet-700 hover:underline">
        {signup ? "Back to sign in" : "New to Invite Studio? Sign up"}
      </Link>
    </div>
  );
}
