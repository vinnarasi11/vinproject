import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { reportCustomerAuthFailure } from "@/lib/auth/customer-auth-errors";

function failureRedirect(requestUrl: URL, error: "link_expired" | "authentication_failed") {
  const destination = new URL("/login", requestUrl.origin);
  destination.searchParams.set("error", error);
  return NextResponse.redirect(destination);
}

function dashboardPath(requestUrl: URL) {
  const next = requestUrl.searchParams.get("next");
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\") ||
      /[\u0000-\u001f]/.test(next)) return "/dashboard";

  try {
    const destination = new URL(next, requestUrl.origin);
    if (destination.origin !== requestUrl.origin || !/^\/dashboard(?:\/|$)/.test(destination.pathname)) {
      return "/dashboard";
    }
    return `${destination.pathname}${destination.search}${destination.hash}`;
  } catch {
    return "/dashboard";
  }
}

function isRecoverySession(amr: unknown) {
  return Array.isArray(amr) && amr.some((entry) =>
    entry === "recovery" ||
    (typeof entry === "object" && entry !== null && "method" in entry && entry.method === "recovery")
  );
}

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const errorCode = requestUrl.searchParams.get("error_code");
  if (errorCode) {
    return failureRedirect(
      requestUrl,
      errorCode === "otp_expired" || errorCode === "flow_state_expired"
        ? "link_expired"
        : "authentication_failed"
    );
  }
  if (requestUrl.searchParams.has("error")) return failureRedirect(requestUrl, "authentication_failed");
  const code = requestUrl.searchParams.get("code");

  if (!code) return failureRedirect(requestUrl, "authentication_failed");

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    reportCustomerAuthFailure("auth_callback", error);
    return failureRedirect(
      requestUrl,
      error.code === "otp_expired" || error.code === "flow_state_expired"
        ? "link_expired"
        : "authentication_failed"
    );
  }
  if (!data.session || !data.user) {
    reportCustomerAuthFailure("auth_callback", { code: "missing_session" });
    return failureRedirect(requestUrl, "authentication_failed");
  }

  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  if (claimsError) {
    reportCustomerAuthFailure("auth_callback_claims", claimsError);
    return failureRedirect(requestUrl, "authentication_failed");
  }
  if (!claimsData?.claims) {
    reportCustomerAuthFailure("auth_callback_claims", { code: "missing_claims" });
    return failureRedirect(requestUrl, "authentication_failed");
  }

  const destination = isRecoverySession(claimsData.claims.amr)
    ? new URL("/reset-password", requestUrl.origin)
    : new URL(dashboardPath(requestUrl), requestUrl.origin);
  return NextResponse.redirect(destination);
}
