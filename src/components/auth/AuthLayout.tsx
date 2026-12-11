import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";

export default function AuthLayout({
  children,
  variant = "signin",
}: {
  children: React.ReactNode;
  variant?: "signin" | "signup";
}) {
  const signup = variant === "signup";
  return (
    <main className="grid h-dvh grid-rows-[minmax(0,1fr)] overflow-hidden bg-white lg:grid-cols-2">

      <section className={`hidden flex-col bg-violet-950 bg-cover p-8 text-white lg:flex xl:p-12 ${signup
        ? "bg-[linear-gradient(150deg,rgba(45,17,82,0.94),rgba(91,33,135,0.54)),url('/sign-in-stationery.webp')] bg-right"
        : "bg-[linear-gradient(135deg,rgba(33,20,41,0.88),rgba(37,22,45,0.46)),url('/sign-in-stationery.webp')] bg-center"
      }`}>

        <Link
          href="/"
          className="relative flex items-center gap-3"
        >
          <Mail size={30} />

          <span className="font-display text-3xl">
            KV Studio
          </span>
        </Link>

        <div className="my-auto max-w-lg py-8">
          <h2 className="text-4xl leading-tight xl:text-5xl">
            {signup ? "A workspace for your celebrations" : "Digital invitations for your events"}
          </h2>

          <p className="mt-5 max-w-sm leading-7 text-stone-100">
            {signup
              ? "Set up an account to save your designs and follow guest responses as they come in."
              : "Choose a design, add your event details, and manage guest responses in one place."}
          </p>
        </div>

      </section>

      <section className="flex min-h-0 flex-col overflow-y-auto overscroll-contain bg-[#fcfaff] px-6 py-4 md:px-10">

        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 text-sm font-medium text-gray-500 hover:text-primary-dark"
        >
          <ArrowLeft size={17} />
          Back to home
        </Link>

        <div className="studio-enter mx-auto my-auto flex w-full max-w-md shrink-0 flex-col py-6">

          <Link
            href="/"
            className="mb-6 flex items-center gap-3 lg:hidden"
          >
            <Mail
              size={30}
              className="text-primary-dark"
            />

            <span className="font-display text-3xl text-primary-dark">
              KV Studio
            </span>
          </Link>

          {children}

        </div>

        <p className="text-center text-xs text-gray-400">
          © 2026 KV Studio. All rights reserved.
        </p>

      </section>
    </main>
  );
}
