"use server";

import { allowDevelopmentRegistration } from "@/lib/auth/customer-registration";
import { createClient } from "@/lib/supabase/server";
import { registrationSchema } from "@/schemas/auth";

export async function registerCustomer(form: FormData) {
  if (!allowDevelopmentRegistration()) return { message: "Customer registration is currently closed." };

  const result = registrationSchema.safeParse({
    name: form.get("name"),
    email: form.get("email"),
    phone: { countryCode: form.get("countryCode"), mobile: form.get("mobile") },
    password: form.get("password"),
    confirmPassword: form.get("confirmPassword"),
  });
  if (!result.success) return { message: result.error.issues[0].message };

  const { name, email, phone, password } = result.data;
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    phone, password, options: { data: { full_name: name, contact_email: email || null } },
  });

  if (error?.code === "weak_password") return { message: "Choose a stronger password with uppercase and lowercase letters and a number." };
  if (error || !data.session) return { message: "Unable to register. If you already have an account, sign in." };
  return { message: "" };
}
