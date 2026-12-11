import Link from "next/link";
import AuthLayout from "@/components/auth/AuthLayout";

export default function CheckEmailPage() {
  return (
    <AuthLayout variant="signup">
      <h1 className="text-4xl font-semibold tracking-tight text-stone-900">Check your email</h1>
      <p className="mt-4 text-sm leading-6 text-stone-600">
        If your registration requires confirmation, open the link in your inbox on this browser. If you already have an account, sign in or reset your password.
      </p>
      <Link href="/login" className="mt-5 inline-block text-sm font-semibold text-violet-700 hover:underline">Back to sign in</Link>
    </AuthLayout>
  );
}
