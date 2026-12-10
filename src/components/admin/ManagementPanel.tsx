"use client";

import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

type UserRow = {
  id: string;
  name: string;
  phone: string;
  email?: string;
  protected: boolean;
};
type TemplateRow = { id: string; name: string; category: string };
type Listing = { rows: (UserRow | TemplateRow)[]; lastPage?: number };

const inputClass = "mt-1 w-full rounded-lg border border-gray-300 p-2";
const buttonClass = "rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50";

export default function ManagementPanel({ section }: { section: "users" | "templates" }) {
  const users = section === "users";
  const [listing, setListing] = useState<Listing | null>(null);
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [editing, setEditing] = useState<UserRow | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const response = await fetch(`/api/admin/manage?section=${section}&page=${page}`, {
          signal: controller.signal,
          cache: "no-store",
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.message);
        if (controller.signal.aborted) return;
        if (page > 1 && data.rows.length === 0) {
          setPage(page - 1);
          return;
        }
        setListing(data);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof Error ? error.message : "Unable to load records.");
      }
    }
    void load();
    return () => controller.abort();
  }, [page, revision, section]);

  async function mutate(command: Record<string, FormDataEntryValue>, form?: HTMLFormElement) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(command),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message);
      form?.reset();
      setEditing(null);
      setListing(null);
      setRevision((value) => value + 1);
      toast.success("Changes saved.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to save changes.");
    } finally {
      setBusy(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    if (editing && !values.password) delete values.password;
    const action = users ? (editing ? "editUser" : "addUser") : "addTemplate";
    void mutate({ ...values, action, ...(editing ? { id: editing.id } : {}) }, form);
  }

  function remove(row: UserRow | TemplateRow) {
    const label = row.name || ("email" in row && row.email) || row.id;
    const prompt = users
      ? `Permanently delete ${label} and their invitations?`
      : `Remove ${label} from the template catalog?`;
    if (window.confirm(prompt)) void mutate({ action: users ? "deleteUser" : "deleteTemplate", id: row.id });
  }

  function changePage(next: number) {
    setError("");
    setListing(null);
    setPage(next);
  }

  return (
    <section className="space-y-6 rounded-2xl bg-white p-5 shadow-sm">
      <h2 className="text-lg font-semibold">{users ? (editing ? "Edit user" : "Add user") : "Add template"}</h2>
      <form key={editing?.id ?? "new"} onSubmit={submit} className="space-y-4">
        <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
          <label className="text-sm font-medium">
            Name
            <input className={inputClass} name="name" defaultValue={editing?.name} maxLength={120} required />
          </label>
          {users ? (
            <>
              <label className="text-sm font-medium">
                Phone number
                <input className={inputClass} name="phone" type="tel" placeholder="+91 98765 43210" defaultValue={editing?.phone} required />
              </label>
              <label className="text-sm font-medium">
                {editing ? "New password (optional)" : "Initial password"}
                <input className={inputClass} name="password" type="password" autoComplete="new-password" minLength={8} maxLength={72} required={!editing} />
              </label>
            </>
          ) : (
            <>
              <label className="text-sm font-medium">
                Category
                <select className={inputClass} name="category">
                  <option value="wedding">Wedding</option>
                  <option value="birthday">Birthday</option>
                  <option value="engagement">Engagement</option>
                  <option value="celebration">Celebration</option>
                </select>
              </label>
              <label className="text-sm font-medium sm:col-span-2">
                Description
                <textarea className={inputClass} name="description" maxLength={500} />
              </label>
              <label className="text-sm font-medium">
                Background color
                <input className="mt-2 block h-9 w-16" name="background" type="color" defaultValue="#faf5ff" />
              </label>
              <label className="text-sm font-medium">
                Accent color
                <input className="mt-2 block h-9 w-16" name="accent" type="color" defaultValue="#6d28d9" />
              </label>
            </>
          )}
        </fieldset>
        <div className="flex gap-3">
          <button disabled={busy} className={buttonClass}>
            {busy ? "Saving…" : editing ? "Save user" : users ? "Add user" : "Add template"}
          </button>
          {editing && <button type="button" disabled={busy} onClick={() => setEditing(null)} className="px-3 text-sm">Cancel</button>}
        </div>
      </form>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {!listing && !error && <p role="status" className="text-sm text-gray-500">Loading records…</p>}
      {listing?.rows.length === 0 && <p className="text-sm text-gray-500">No records found.</p>}
      {listing && listing.rows.length > 0 && (
        <ul className="divide-y divide-gray-100 border-y border-gray-100">
          {listing.rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0 break-words">
                <p className="font-medium">{row.name || ("phone" in row && (row.phone || row.email)) || row.id}</p>
                <p className="text-sm text-gray-500">
                  {"phone" in row ? [row.phone, row.email].filter(Boolean).join(" · ") : row.category}
                </p>
              </div>
              {"protected" in row && row.protected ? (
                <span className="text-sm text-gray-500">Administrator</span>
              ) : (
                <div className="flex gap-3">
                  {"phone" in row && <button type="button" disabled={busy} className="text-sm font-semibold text-violet-700" onClick={() => setEditing(row)}>Edit</button>}
                  <button type="button" disabled={busy} className="text-sm font-semibold text-red-700" onClick={() => remove(row)}>Delete</button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {users && (
        <div className="flex items-center gap-4 text-sm">
          <button type="button" disabled={busy || page === 1} className={buttonClass} onClick={() => changePage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button type="button" disabled={busy || page >= (listing?.lastPage ?? page)} className={buttonClass} onClick={() => changePage(page + 1)}>Next</button>
        </div>
      )}
    </section>
  );
}
