import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import PasswordRecoveryForm from "@/components/auth/PasswordRecoveryForm";

export const metadata: Metadata = { title: "Reset password" };

export default function ForgotPasswordPage() {
  return <AuthLayout><PasswordRecoveryForm /></AuthLayout>;
}
