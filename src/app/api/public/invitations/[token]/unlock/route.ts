import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  if (!/^[a-f0-9]{64}$/.test(token)) return new Response(null, { status: 404 });
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const url = origin ? URL.parse(origin) : null;
  if (!url || url.host !== host || !["http:", "https:"].includes(url.protocol)) {
    return new Response(null, { status: 403 });
  }

  const form = await request.formData().catch(() => null);
  const pin = form?.get("pin");
  const supabase = await createClient();
  const { data: accessToken } = typeof pin === "string" && /^[0-9]{6,12}$/.test(pin)
    ? await supabase.rpc("unlock_invitation", { p_token: token, p_pin: pin })
    : { data: null };
  const path = `/invite/${token}`;
  const response = NextResponse.redirect(new URL(accessToken ? path : `${path}?pin=retry`, url), 303);
  if (accessToken) {
    response.cookies.set("invitation_guest", accessToken, {
      path,
      httpOnly: true,
      secure: url.protocol === "https:",
      sameSite: "lax",
      maxAge: 7200,
    });
  }
  return response;
}
