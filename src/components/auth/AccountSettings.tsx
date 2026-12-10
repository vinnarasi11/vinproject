"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { passwordChangeSchema } from "@/schemas/auth";
import PasswordField from "./PasswordField";

export default function AccountSettings() {
  const [status, setStatus] = useState("");
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const fields = new FormData(form);
    const result = passwordChangeSchema.safeParse(Object.fromEntries(fields));
    if (!result.success) { setStatus(result.error.issues[0].message); return; }
    setSaving(true);
    setStatus("");
    try {
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({
        current_password: result.data.currentPassword, password: result.data.password,
      });
      if (error) { setStatus("Could not change your password. Check your current password and sign in again if needed."); return; }
      form.reset();
      const { error: revokeError } = await supabase.auth.signOut({ scope: "others" });
      setStatus(revokeError ? "Password changed. Other sessions could not be signed out." : "Password changed. Other sessions have been signed out.");
    } catch {
      setStatus("Unable to change your password. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl rounded-3xl border border-violet-100 bg-white p-5 sm:p-8">
      <h1 className="mb-5 text-2xl font-semibold text-gray-900">Account Settings</h1>
      <h2 className="mb-4 text-lg font-semibold">Change password</h2>
      <form onSubmit={submit} className="space-y-4">
        <PasswordField name="currentPassword" label="Current password" />
        <PasswordField name="password" label="New password" newPassword />
        <PasswordField name="confirmPassword" label="Confirm new password" newPassword />
        {status && <p role="status" className="text-sm text-violet-900">{status}</p>}
        <button disabled={saving} className="min-h-12 rounded-xl bg-violet-700 px-5 font-semibold text-white disabled:opacity-60">
          {saving ? "Saving..." : "Change password"}
        </button>
      </form>
    </section>
  );
}
