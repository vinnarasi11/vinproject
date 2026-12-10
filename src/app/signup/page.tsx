import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import { allowDevelopmentRegistration } from "@/lib/auth/customer-registration";

export const metadata: Metadata = { title: "Sign Up" };

export default function SignUpPage() {
  return <AuthLayout><LoginForm signup registrationAvailable={allowDevelopmentRegistration()} /></AuthLayout>;
}
