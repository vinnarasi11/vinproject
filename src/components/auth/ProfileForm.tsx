"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { profileSchema } from "@/schemas/auth";
import { getCurrentUser } from "@/services/auth.service";
import { useAuthStore } from "@/stores/auth.store";
import CustomerAvatar from "./CustomerAvatar";

const field = "mt-2 block min-h-12 w-full rounded-xl border border-gray-300 bg-white px-3 focus-visible:outline-violet-600";

export default function ProfileForm({ inSettings = false }: { inSettings?: boolean }) {
  const user = useAuthStore((state) => state.user);
  const login = useAuthStore((state) => state.login);
  const [saving, setSaving] = useState(false);

  if (!user) return null;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || saving) return;
    const form = new FormData(event.currentTarget);
    const result = profileSchema.safeParse({ name: form.get("name"), email: form.get("email"), language: form.get("language") });
    if (!result.success) { toast.error(result.error.issues[0].message); return; }
    setSaving(true);

    try {
      const supabase = createClient();
      const { error } = await supabase.from("profiles").update({
        full_name: result.data.name,
        contact_email: result.data.email || null,
        preferred_language: result.data.language,
      }).eq("id", user.id).select("id").single();
      if (error) throw error;

      const file = form.get("avatar");
      if (file instanceof File && file.size > 0) {
        const upload = new FormData();
        upload.set("avatar", file);
        const response = await fetch("/api/customer/avatar", { method: "POST", body: upload });
        if (!response.ok) {
          toast.error("Profile details saved. The photo could not be uploaded.");
          return;
        }
      }
      toast.success("Profile saved.");
    } catch {
      toast.error("Unable to save your profile.");
    } finally {
      try {
        const current = await getCurrentUser();
        if (current) login(current);
      } catch {
        toast.error("Refresh to see your latest profile.");
      } finally {
        setSaving(false);
      }
    }
  }

  return (
    <section className="mx-auto max-w-xl overflow-hidden rounded-2xl border border-violet-100 bg-white shadow-sm">
      {inSettings ? (
        <h2 className="border-b border-violet-100 bg-violet-50 px-5 py-4 text-lg font-semibold text-violet-950 sm:px-8">My Profile</h2>
      ) : (
        <h1 className="border-b border-violet-100 bg-gradient-to-r from-violet-100 to-white px-5 py-5 text-2xl font-semibold text-violet-950 sm:px-8">My Profile</h1>
      )}
      <form onSubmit={submit} className="space-y-5 p-5 sm:p-8">
        <div className="flex items-center gap-3">
          <CustomerAvatar user={user} />
          <label className="min-w-0 text-sm font-medium">Profile picture
            <input type="file" name="avatar" accept="image/jpeg,image/png,image/webp" className="mt-1 block w-full text-sm" />
          </label>
        </div>
        <label className="block text-sm font-medium">Full name
          <input className={field} name="name" autoComplete="name" required maxLength={100} defaultValue={user.needsName ? "" : user.name} />
        </label>
        {!inSettings && user.phone && (
          <div>
            <p className="text-sm font-medium">Mobile number</p>
            <p className="mt-2 break-words text-gray-700">{user.phone}</p>
          </div>
        )}
        <label className="block text-sm font-medium">Contact email (optional)
          <input className={field} name="email" type="email" autoComplete="email" maxLength={254} defaultValue={user.contactEmail ?? ""} />
        </label>
        <label className="block text-sm font-medium">Language preference
          <select className={field} name="language" defaultValue={user.language ?? "en"}>
            <option value="en">English</option>
            <option value="ta">Tamil</option>
          </select>
        </label>
        <button disabled={saving} className="min-h-12 rounded-xl bg-violet-700 px-5 font-semibold text-white disabled:opacity-60">
          {saving ? "Saving..." : "Save profile"}
        </button>
      </form>
    </section>
  );
}
