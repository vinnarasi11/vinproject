"use client";

import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { getCurrentUser } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";

export default function CustomerNameForm() {
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  async function saveName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving || !user) return;
    const name = String(new FormData(event.currentTarget).get("name") ?? "").trim();
    if (!name || name.length > 100) {
      setError("Enter your name using 100 characters or fewer.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const { error } = await createClient().from("profiles")
        .update({ full_name: name }).eq("id", user.id).select("id").single();
      if (error) throw error;
      const updated = await getCurrentUser();
      if (updated) login(updated);
    } catch {
      setError("Unable to save your name. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={saveName} className="flex flex-wrap items-end gap-3 rounded-2xl border bg-white p-4">
      <label className="block text-sm font-medium text-gray-800">
        Add your name
        <input name="name" autoComplete="name" required maxLength={100}
          className="mt-1 block rounded-lg border border-gray-300 px-3 py-2" />
      </label>
      <button disabled={saving} className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white">
        {saving ? "Saving..." : "Save name"}
      </button>
      {error && <p role="alert" className="w-full text-sm text-red-700">{error}</p>}
    </form>
  );
}
