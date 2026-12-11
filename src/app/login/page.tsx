import type { Metadata } from "next";
import { Suspense } from "react";

import AuthLayout from "@/components/auth/AuthLayout";
import LoginForm from "@/components/auth/LoginForm";
import { eventCategorySchema } from "@/schemas/invitation-api";

export const metadata: Metadata = {
  title: "Login",
};

type Props = { searchParams: Promise<{ collection?: string | string[] }> };

async function LoginContent({ searchParams }: Props) {
  const { collection } = await searchParams;
  const category = eventCategorySchema.safeParse(collection);
  return <LoginForm collection={category.data} />;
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
