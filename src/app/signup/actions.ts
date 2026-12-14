"use server";

import { createCustomerAuthTrace, customerAuthMessage, reportCustomerAuthFailure } from "@/lib/auth/customer-auth-errors";
import { createClient } from "@/lib/supabase/server";
import { customerLoginSchema, registrationSchema } from "@/schemas/auth";

type AuthResult = { signedIn: true; message?: never }
  | { message: string; signedIn?: never };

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
      data: { full_name: name, contact_email: email },
    },
  });

  if (error) {
    reportCustomerAuthFailure("signup", error, trace.get());
    if (error.code === "user_already_exists" || error.code === "email_exists") {
      return { message: "An account with this email already exists. Please sign in." };
    }
    return { message: customerAuthMessage(error, "We couldn't create an account. Try again later.") };
  }
  if (data.session && data.user) return { signedIn: true };
  return {
    message: data.user
      ? "Your account was created, but automatic sign-in failed. Email confirmation must be disabled in Supabase Auth."
      : "We couldn't complete account creation. Please try again.",
  };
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
