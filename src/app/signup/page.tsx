import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";

export const metadata: Metadata = { title: "Sign Up" };

export default function SignUpPage() {
  return <AuthLayout variant="signup"><LoginForm signup /></AuthLayout>;
}
