import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { MEDIA_BUCKET } from "@/lib/storage/invitation-storage";
import { invitationIdSchema } from "@/schemas/invitation-api";
import { cookies } from "next/headers";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string; mediaId: string }> }) {
  const { id: token, mediaId } = await params;
  const unavailable = () => new Response(null, { status: 404, headers: { "Cache-Control": "private, no-store" } });
  if (!/^[a-f0-9]{64}$/.test(token) || !invitationIdSchema.safeParse(mediaId).success) return unavailable();

  const supabase = await createClient();
  let lookup = await supabase.rpc("get_public_invitation_media", { p_token: token, p_media_id: mediaId });
  if (!lookup.data) {
    const guest = (await cookies()).get("invitation_guest")?.value;
    if (!guest || !/^[a-f0-9]{64}$/.test(guest)) return unavailable();
    const { data } = await supabase.rpc("get_public_invitation", { p_token: guest });
    if (data?.linkToken !== token) return unavailable();
    lookup = await supabase.rpc("get_public_invitation_media", { p_token: guest, p_media_id: mediaId });
  }
  if (!lookup.data) return unavailable();

  const { data: image } = await createAdminClient().storage.from(MEDIA_BUCKET).download(lookup.data);
  if (!image) return unavailable();

  return new Response(image, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
