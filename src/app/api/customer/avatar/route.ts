import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { processUploadedImage } from "@/lib/storage/invitation-storage";
import { validateImageFile } from "@/schemas/media";

const bucket = "customer-avatars";
const headers = { "Cache-Control": "private, no-store" };

export async function GET() {
  await connection();
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401, headers });

  const { data, error } = await supabase.storage.from(bucket).download(user.id + "/avatar.webp");
  if (error || !data) return new Response(null, { status: 404, headers });
  return new Response(data, { headers: { ...headers, "Content-Type": "image/webp" } });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response(null, { status: 401, headers });
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return new Response(null, { status: 403, headers });
  const length = Number(request.headers.get("content-length"));
  if (length > 6 * 1024 * 1024) return new Response(null, { status: 413, headers });

  let image;
  try {
    const file = (await request.formData()).get("avatar");
    if (!(file instanceof File)) return new Response(null, { status: 400, headers });
    validateImageFile(file);
    image = await processUploadedImage(file);
  } catch {
    return new Response(null, { status: 400, headers });
  }

  const { error } = await supabase.storage.from(bucket).upload(user.id + "/avatar.webp", image.buffer, {
    upsert: true, contentType: image.mimeType,
  });
  if (error) return new Response(null, { status: 500, headers });

  const avatarUrl = "/api/customer/avatar?v=" + Date.now();
  const { error: profileError } = await supabase.from("profiles").update({ avatar_url: avatarUrl }).eq("id", user.id);
  if (profileError) return new Response(null, { status: 500, headers });
  return Response.json({ avatarUrl }, { headers });
}
