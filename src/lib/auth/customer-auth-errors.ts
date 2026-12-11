type AuthFailure = { code?: string; status?: number; message?: string };
type AuthTrace = { requestId?: string; status?: number; code?: string; sqlstate?: string };

export function createCustomerAuthTrace(fetcher: typeof fetch = fetch) {
  let trace: AuthTrace | undefined;
  const tracedFetch: typeof fetch = async (input, init) => {
    const response = await fetcher(input, init);
    const requestId = [
      response.headers.get("sb-request-id"),
      response.headers.get("x-request-id"),
      response.headers.get("cf-ray"),
    ].find((value) => value && /^(?:[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}|[a-f0-9]{32}|[a-f0-9]{16}-[a-z]{3})$/i.test(value));
    trace = { status: response.status, requestId: requestId ?? undefined };
    // auth-js drops the provider code when it converts a 5xx into a retryable error.
    if (response.status >= 500 && response.headers.get("content-type")?.includes("application/json")) {
      const body: { code?: unknown; error_code?: unknown; msg?: unknown; message?: unknown } | null =
        await response.clone().json().catch(() => null);
      const code = body?.code ?? body?.error_code;
      const message = body?.msg ?? body?.message;
      if (typeof code === "string" && /^[a-z][a-z0-9_]{1,60}$/.test(code)) trace.code = code;
      if (typeof code === "string" && /^[0-9A-Z]{5}$/.test(code)) trace.sqlstate = code;
      if (typeof message === "string" && !trace.sqlstate) {
        trace.sqlstate = /\bSQLSTATE[ :]+([0-9A-Z]{5})\b/.exec(message)?.[1];
      }
    }
    return response;
  };
  return { fetch: tracedFetch, get: () => trace };
}

const messages: Record<string, string> = {
  invalid_credentials: "Incorrect email address or password.",
  email_not_confirmed: "Confirm your email address using the link in your inbox, then sign in.",
  email_provider_disabled: "Email sign-in is currently unavailable.",
  over_email_send_rate_limit: "Please wait before requesting another email.",
  phone_not_confirmed: "Verify your mobile number before signing in.",
  signup_disabled: "Account registration is currently unavailable.",
  phone_provider_disabled: "Mobile authentication is currently unavailable.",
  sms_send_failed: "A verification code could not be sent. Try again later.",
  sms_provider_disabled: "SMS verification is currently unavailable.",
  weak_password: "Choose a stronger password with uppercase and lowercase letters and a number.",
  otp_expired: "The code is invalid or has expired. Request a new code.",
  over_sms_send_rate_limit: "Please wait before requesting another code.",
  over_request_rate_limit: "Too many attempts. Please wait and try again.",
  user_banned: "Unable to access this account. Please contact support.",
  same_password: "Choose a password different from your current password.",
};

const diagnostics: Record<string, string> = {
  ...messages,
  user_already_exists: "GoTrue rejected a repeated signup.",
  phone_exists: "GoTrue rejected a repeated phone signup.",
  user_not_found: "GoTrue could not start the requested account operation.",
  unexpected_failure: "GoTrue reported an internal failure. Check Auth and PostgreSQL logs for the request.",
  profile_missing: "The authenticated user has no readable profile row. Check the signup trigger and profile RLS.",
  "42P01": "The expected database relation is missing.",
  "42501": "The database rejected the operation because privileges are missing.",
  "23505": "The database rejected a duplicate key.",
  "23503": "The database rejected a foreign-key reference.",
  "42703": "The expected database column is missing.",
};

export function customerAuthMessage(error: AuthFailure, fallback: string): string {
  if (error.code && Object.hasOwn(messages, error.code)) return messages[error.code];
  if (error.message === "Invalid login credentials") return messages.invalid_credentials;
  if (error.status === 429) return messages.over_request_rate_limit;
  if (error.status === 0 || (error.status ?? 0) >= 500) return "Authentication is temporarily unavailable. Try again shortly.";
  return fallback;
}

export function reportCustomerAuthFailure(operation: string, error: AuthFailure, trace?: AuthTrace) {
  if (process.env.NODE_ENV !== "development" &&
      (typeof window !== "undefined" || process.env.CUSTOMER_AUTH_DIAGNOSTICS !== "true")) return;
  const code = error.code && /^[A-Za-z0-9_]{1,60}$/.test(error.code) ? error.code : trace?.code;
  console.warn("[customer auth]", {
    operation,
    code,
    sqlstate: trace?.sqlstate ?? (code && /^[0-9A-Z]{5}$/.test(code) ? code : undefined),
    status: error.status ?? trace?.status,
    requestId: trace?.requestId,
    message: error.message === "Database error saving new user"
      ? "Database error saving new user. Check Auth and PostgreSQL logs for the trigger error."
      : code && Object.hasOwn(diagnostics, code) ? diagnostics[code] : "Authentication request failed. See the provider logs for details.",
  });
}
