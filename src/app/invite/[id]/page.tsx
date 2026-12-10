import { Suspense } from "react";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { invitationDesignSchema, invitationDraftDetailsSchema } from "@/schemas/invitation-api";
import { defaultInvitationDesign } from "@/types/invitation";
import GuestInvitation from "./GuestInvitation";

export const instant = false;

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ pin?: string }>;
}

async function InvitationContent({ params, searchParams }: PageProps) {
  const { id: token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) notFound();

  const supabase = await createClient();
  let accessToken = token;
  let { data, error } = await supabase.rpc("get_public_invitation", { p_token: token });
  if (error) throw error;
  if (!data) {
    const needsPin = await supabase.rpc("invitation_requires_pin", { p_token: token });
    if (needsPin.error) throw needsPin.error;
    if (!needsPin.data) notFound();
    const guest = (await cookies()).get("invitation_guest")?.value;
    if (guest && /^[a-f0-9]{64}$/.test(guest)) {
      ({ data, error } = await supabase.rpc("get_public_invitation", { p_token: guest }));
      if (error) throw error;
      // A credential must be bound to the URL even if a client supplies its own cookie.
      if (data?.linkToken !== token) data = null;
      if (data) accessToken = guest;
    }
    if (!data) {
      const retry = (await searchParams).pin === "retry";
      return (
        <main className="mx-auto mt-16 max-w-sm px-5">
          <form action={`/api/public/invitations/${token}/unlock`} method="post" className="space-y-4 rounded-2xl bg-violet-50 p-6 shadow-sm">
            <h1 className="text-xl font-semibold text-violet-950">Enter the invitation PIN</h1>
            <label className="block text-sm font-medium text-violet-950">
              PIN
              <input name="pin" type="password" inputMode="numeric" required minLength={6} maxLength={12}
                pattern="[0-9]{6,12}" className="mt-1 w-full rounded-lg border border-violet-200 bg-white p-3" />
            </label>
            {retry && <p role="alert" className="text-sm text-red-700">Check the PIN or try again in a minute.</p>}
            <button className="w-full rounded-lg bg-violet-600 p-3 font-semibold text-white">Open invitation</button>
          </form>
        </main>
      );
    }
  }

  const details = invitationDraftDetailsSchema.safeParse(data.details);
  const design = invitationDesignSchema.safeParse(data.design);
  if (!details.success || !design.success) notFound();

  const imageUrl = (id: string) => `/invite/${token}/media/${id}`;
  const { coverMediaId, backgroundMediaId, galleryMediaIds } = design.data;
  const coverImage = coverMediaId ? imageUrl(coverMediaId) : undefined;
  const backgroundImage = backgroundMediaId ? imageUrl(backgroundMediaId) : undefined;
  const galleryImages = galleryMediaIds?.map(imageUrl);

  return (
    <GuestInvitation invitation={{
      id: data.id,
      templateId: data.templateId,
      details: details.data,
      design: { ...defaultInvitationDesign, ...design.data, coverImage, backgroundImage, galleryImages },
    }} token={accessToken} />
  );
}

export default function InvitationPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<main className="p-8 text-center">Loading invitation...</main>}>
      <InvitationContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
