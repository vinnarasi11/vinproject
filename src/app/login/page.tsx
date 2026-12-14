import type { Metadata } from "next";
import { Suspense } from "react";

import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import { eventCategorySchema } from "@/schemas/invitation-api";

export const metadata: Metadata = {
  title: "Login",
};

type Props = { searchParams: Promise<{ collection?: string | string[]; error?: string | string[] }> };

async function LoginContent({ searchParams }: Props) {
  const { collection, error } = await searchParams;
  const category = eventCategorySchema.safeParse(collection);
  const errorCode = Array.isArray(error) ? error[0] : error;
  const errorMessage = errorCode === "link_expired"
    ? "This sign-in or password-reset link has expired. Request a new link and try again."
    : errorCode === "authentication_failed"
      ? "This authentication link is invalid or could not be verified. Request a new link and try again."
      : undefined;
  return <LoginForm collection={category.data} errorMessage={errorMessage} />;
}

export default function LoginPage({ searchParams }: Props) {
  return (
    <AuthLayout>
      <Suspense fallback={<p role="status">Loading sign-in…</p>}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthLayout>
  );
}
