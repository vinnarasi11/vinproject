"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { toast } from "sonner";
import { getInvitationShareLink, updateInvitationSharing } from "@/services/invitation.service";

const control = "rounded-lg bg-violet-50 px-3 py-2 text-sm font-medium text-violet-800 disabled:opacity-50";

export default function InvitationSharing({ id, title }: { id: string; title: string }) {
  const [url, setUrl] = useState("");
  const [pin, setPin] = useState("");
  const [busy, setBusy] = useState(false);

  async function showLink() {
    setBusy(true);
    try {
      const result = await getInvitationShareLink(id);
      if (!result.success) { toast.error(result.message); return; }
      setUrl(new URL(result.data.path, location.origin).href);
    } finally {
      setBusy(false);
    }
  }

  async function changeLink(change: Parameters<typeof updateInvitationSharing>[1]) {
    setBusy(true);
    try {
      const result = await updateInvitationSharing(id, change);
      if (!result.success) { toast.error(result.message); return; }
      if (result.data.path) setUrl(new URL(result.data.path, location.origin).href);
      setPin("");
      toast.success(change.action === "rotate" ? "Old link revoked. New link ready to share." : result.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={url ? "w-full min-w-0 space-y-4 rounded-xl border border-violet-100 p-4" : ""}>
      {!url ? (
        <button type="button" disabled={busy} className={control} onClick={() => void showLink()}>Share invitation</button>
      ) : (
        <>
          <div className="flex flex-col items-start gap-4 sm:flex-row">
            <div className="rounded-lg bg-white p-2">
              <QRCodeSVG value={url} size={120} marginSize={2} title="Invitation QR code" />
            </div>
            <div className="min-w-0 flex-1 space-y-3">
              <label className="block text-sm font-medium text-violet-950">
                Public link
                <input readOnly value={url} onFocus={(event) => event.currentTarget.select()}
                  className="mt-1 block w-full rounded-lg border border-violet-200 px-3 py-2 text-sm" />
              </label>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={control} onClick={async () => {
                  try { await navigator.clipboard.writeText(url); toast.success("Public link copied."); }
                  catch { toast.error("Select the public link to copy it."); }
                }}>Copy</button>
                <a className={control} href={`https://wa.me/?text=${encodeURIComponent(`${title} ${url}`)}`} target="_blank" rel="noreferrer">WhatsApp</a>
                <a className={control} href={`sms:?body=${encodeURIComponent(`${title} ${url}`)}`}>SMS</a>
                {typeof navigator !== "undefined" && typeof navigator.share === "function" && (
                  <button type="button" className={control} onClick={async () => {
                    try { await navigator.share({ title, url }); }
                    catch (error) { if (!(error instanceof DOMException && error.name === "AbortError")) toast.error("Sharing is unavailable."); }
                  }}>Share via device</button>
                )}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-end gap-2 border-t border-violet-100 pt-4">
            <label className="text-sm font-medium text-violet-950">
              Guest PIN
              <input type="password" inputMode="numeric" autoComplete="new-password" maxLength={12}
                placeholder="6 to 12 digits" value={pin} onChange={(event) => setPin(event.target.value)}
                className="mt-1 block rounded-lg border border-violet-200 px-3 py-2 text-sm" />
            </label>
            <button type="button" disabled={busy || !/^[0-9]{6,12}$/.test(pin)} className={control}
              onClick={() => void changeLink({ action: "pin", pin })}>Set PIN</button>
            <button type="button" disabled={busy} className={control}
              onClick={() => void changeLink({ action: "pin", pin: null })}>Remove PIN</button>
            <button type="button" disabled={busy} className={control} onClick={() => {
              if (window.confirm("Replace this link? The current link and QR code will stop working.")) {
                void changeLink({ action: "rotate" });
              }
            }}>Replace public link</button>
            <button type="button" disabled={busy} className={control} onClick={() => setUrl("")}>Close</button>
          </div>
        </>
      )}
    </div>
  );
}
