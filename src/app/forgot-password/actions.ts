"use server";

import { emailAuthCallbackUrl } from "@/lib/auth/email-callback";
import { createCustomerAuthTrace, customerAuthMessage, reportCustomerAuthFailure } from "@/lib/auth/customer-auth-errors";
import { createClient } from "@/lib/supabase/server";
import { customerEmailSchema, passwordResetSchema } from "@/schemas/auth";

export async function requestCustomerRecovery(form: FormData) {
  const email = customerEmailSchema.safeParse(form.get("email"));
  if (!email.success) return { message: email.error.issues[0].message };

  const trace = createCustomerAuthTrace();
  const supabase = await createClient(trace.fetch);
  const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: await emailAuthCallbackUrl(),
  });
  if (error) {
    reportCustomerAuthFailure("recovery_email_request", error, trace.get());
    if (error.code !== "user_not_found" && error.code !== "user_banned") {
      return { message: customerAuthMessage(error, "Unable to send a reset link. Please try again.") };
    }
  }
  return { sent: true };
}

export async function resetCustomerPassword(form: FormData) {
  const parsed = passwordResetSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: parsed.error.issues[0].message };

  const trace = createCustomerAuthTrace();
  const supabase = await createClient(trace.fetch);
  const { data } = await supabase.auth.getClaims();
  const amr = data?.claims.amr;
  if (!amr?.some((entry) => (typeof entry === "string" ? entry : entry.method) === "recovery")) {
    return { message: "Open a valid password reset link to continue." };
  }

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    reportCustomerAuthFailure("recovery_password_update", error, trace.get());
    return { message: customerAuthMessage(error, "Unable to update your password. Please try again.") };
  }

  const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
  if (signOutError) reportCustomerAuthFailure("recovery_sign_out", signOutError, trace.get());
  return { reset: true };
}
