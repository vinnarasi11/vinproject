import type { Metadata } from "next";
import AuthLayout from "@/components/auth/AuthLayout";
import PasswordRecoveryForm from "@/components/auth/PasswordRecoveryForm";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return <AuthLayout><PasswordRecoveryForm reset /></AuthLayout>;
}
