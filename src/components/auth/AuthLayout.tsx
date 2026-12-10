import Link from "next/link";
import {
  Mail,
  Heart,
  Sparkles,
  ArrowLeft,
} from "lucide-react";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-screen bg-white lg:grid-cols-2">

      <section className="relative hidden overflow-hidden bg-primary-dark p-14 text-white lg:flex lg:flex-col lg:justify-between">

        <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />

        <div className="absolute -bottom-24 -left-24 h-96 w-96 rounded-full border border-white/10" />

        <Link
          href="/"
          className="relative flex items-center gap-3"
        >
          <Mail size={30} />

          <span className="font-display text-3xl">
            Invite Studio
          </span>
        </Link>

        <div className="relative mx-auto max-w-lg">

          <div className="mb-10 flex h-24 w-24 items-center justify-center rounded-full border border-white/20 bg-white/10">
            <Heart size={44} strokeWidth={1} />
          </div>

          <p className="mb-5 text-xs tracking-[0.3em] text-violet-200">
            CELEBRATE BEAUTIFULLY
          </p>

          <h2 className="text-5xl leading-tight xl:text-6xl">
            Every moment deserves
            <span className="mt-3 block italic text-violet-200">
              a beautiful invitation.
            </span>
          </h2>

          <p className="mt-7 leading-8 text-violet-200">
            Create unforgettable invitations and share your
            special moments with the people you love.
          </p>
        </div>

        <div className="relative flex items-center gap-3 text-sm text-violet-200">
          <Sparkles size={18} />
          Design. Celebrate. Remember.
        </div>

      </section>

      <section className="flex min-h-screen flex-col px-6 py-8 md:px-14">

        <Link
          href="/"
          className="flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-primary-dark"
        >
          <ArrowLeft size={17} />
          Back to Home
        </Link>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">

          <Link
            href="/"
            className="mb-10 flex items-center gap-3 lg:hidden"
          >
            <Mail
              size={30}
              className="text-primary-dark"
            />

            <span className="font-display text-3xl text-primary-dark">
              Invite Studio
            </span>
          </Link>

          {children}

        </div>

        <p className="text-center text-xs text-gray-400">
          © 2026 Invite Studio. All rights reserved.
        </p>

      </section>
    </main>
  );
}