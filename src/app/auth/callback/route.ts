import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportCustomerAuthFailure } from "@/lib/auth/customer-auth-errors";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);

  const code = requestUrl.searchParams.get("code");

  if (code) {
    const supabase = await createClient();

    const { data, error } =
      await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.session) {
      return NextResponse.redirect(
        new URL(data.redirectType === "recovery" ? "/reset-password" : "/dashboard", requestUrl.origin)
      );
    }

    if (error) reportCustomerAuthFailure("auth_callback", error);
  }

  return NextResponse.redirect(
    new URL(
      "/login?error=authentication_failed",
      requestUrl.origin
    )
  );
}
