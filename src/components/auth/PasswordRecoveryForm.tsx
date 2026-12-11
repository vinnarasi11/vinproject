"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { requestCustomerRecovery, resetCustomerPassword } from "@/app/forgot-password/actions";
import PasswordField from "./PasswordField";

const field = "mt-2 h-12 w-full rounded-lg border border-stone-300 bg-white px-3 text-stone-900 focus-visible:outline-violet-700";
const button = "h-12 w-full rounded-lg bg-primary-dark font-semibold text-white hover:bg-violet-950 disabled:opacity-55";

export default function PasswordRecoveryForm({ reset = false }: { reset?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setMessage("");
    try {
      const result = await (reset ? resetCustomerPassword(form) : requestCustomerRecovery(form));
      if (result.message) setMessage(result.message);
      else setDone(true);
    } catch {
      setMessage("Unable to complete the request. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-md">
      <h1 className="text-4xl font-semibold tracking-tight text-stone-900">Reset your password</h1>
      {done ? (
        <p className="mt-4 text-sm leading-6 text-stone-700" role="status">
          {reset ? "Your password was updated. Sign in with your new password."
            : "If an account matches this email, a password reset link will arrive in your inbox. Open it in this browser."}
        </p>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          {reset ? (
            <>
              <PasswordField name="password" label="New password" newPassword />
              <PasswordField name="confirmPassword" label="Confirm password" newPassword />
              <p className="text-sm text-stone-600">Use at least eight characters, including uppercase and lowercase letters and a number.</p>
            </>
          ) : (
            <label className="block text-sm font-medium">Email address
              <input className={field} name="email" type="email" autoComplete="email" maxLength={254} required />
            </label>
          )}
          {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
          <button type="submit" className={button} disabled={busy}>
            {busy ? "Please wait..." : reset ? "Update password" : "Send reset link"}
          </button>
        </form>
      )}
      <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-violet-700 hover:underline">Back to sign in</Link>
    </div>
  );
}
