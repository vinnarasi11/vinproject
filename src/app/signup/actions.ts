"use server";

import { emailAuthCallbackUrl } from "@/lib/auth/email-callback";
import { createCustomerAuthTrace, customerAuthMessage, reportCustomerAuthFailure } from "@/lib/auth/customer-auth-errors";
import { createClient } from "@/lib/supabase/server";
import { customerLoginSchema, registrationSchema } from "@/schemas/auth";

type AuthResult = { signedIn: true; checkEmail?: never; message?: never }
  | { checkEmail: true; signedIn?: never; message?: never }
  | { message: string; signedIn?: never; checkEmail?: never };

export async function registerCustomer(form: FormData): Promise<AuthResult> {
  const parsed = registrationSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: parsed.error.issues[0].message };

  const { name, email, password } = parsed.data;
  const trace = createCustomerAuthTrace();
  const supabase = await createClient(trace.fetch);
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: await emailAuthCallbackUrl(),
      data: { full_name: name, contact_email: email },
    },
  });

  if (error) {
    reportCustomerAuthFailure("signup", error, trace.get());
    if (error.code === "user_already_exists" || error.code === "email_exists") return { checkEmail: true };
    return { message: customerAuthMessage(error, "We couldn't create an account. Try again later.") };
  }
  if (data.session && data.user) return { signedIn: true };
  return { checkEmail: true };
}

export async function loginCustomer(form: FormData): Promise<AuthResult> {
  const parsed = customerLoginSchema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return { message: parsed.error.issues[0].message };

  const trace = createCustomerAuthTrace();
  const supabase = await createClient(trace.fetch);
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    reportCustomerAuthFailure("password_login", error, trace.get());
    return { message: customerAuthMessage(error, "Unable to sign in. Try again shortly.") };
  }
  if (!data.user || !data.session) return { message: "Unable to establish a sign-in session. Try again." };
  return { signedIn: true };
}
