import Link from "next/link";
import { Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t border-violet-800 bg-violet-950 text-white">
      <div className="section-container py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-3 text-violet-200 hover:text-white">
              <Mail size={25} />
              <span className="font-display text-2xl font-semibold">KV Studio</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-violet-200">
              Design and share digital invitations, and keep track of guest responses.
            </p>
          </div>
          <div>
            <h3 className="mb-5 font-semibold">Explore</h3>
            <div className="space-y-3 text-sm text-violet-200">
              <Link className="block hover:text-white" href="/">Home</Link>
              <Link className="block hover:text-white" href="/#collections">Collections</Link>
              <Link className="block hover:text-white" href="/#how-it-works">How It Works</Link>
            </div>
          </div>
          <div>
            <h3 className="mb-5 font-semibold">Company</h3>
            <div className="space-y-3 text-sm text-violet-200">
              <Link className="block hover:text-white" href="/#about">About Us</Link>
              <Link className="block hover:text-white" href="/#privacy">Privacy &amp; Security</Link>
              <Link className="block hover:text-white" href="/#terms">Terms &amp; Conditions</Link>
              <Link className="block hover:text-white" href="/#contact">Contact Us</Link>
              <Link className="block hover:text-white" href="/#feedback">Feedback</Link>
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-violet-800 pt-7 text-xs text-violet-200">
          <p>&copy; 2026 KV Studio. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
