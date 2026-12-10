import Link from "next/link";
import { Heart, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer id="contact" className="scroll-mt-24 border-t border-violet-900 bg-violet-950 text-white">
      <div className="section-container py-14">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link href="/" className="flex items-center gap-3 text-violet-200 hover:text-white">
              <Mail size={25} />
              <span className="font-display text-2xl font-semibold">Invite Studio</span>
            </Link>
            <p className="mt-5 max-w-sm text-sm leading-7 text-violet-200">
              Beautiful digital invitations for life&apos;s most meaningful celebrations.
            </p>
          </div>
          <div>
            <h3 className="mb-5 font-semibold">Explore</h3>
            <div className="space-y-3 text-sm text-violet-200">
              <Link className="block hover:text-white" href="/">Home</Link>
              <Link className="block hover:text-white" href="/templates">Templates</Link>
              <Link className="block hover:text-white" href="/#how-it-works">How It Works</Link>
            </div>
          </div>
          <div>
            <h3 className="mb-5 font-semibold">Company</h3>
            <div className="space-y-3 text-sm text-violet-200">
              <Link className="block hover:text-white" href="/#about">About Us</Link>
              <p>Contact &mdash; Coming soon</p>
              <p>Privacy Policy &mdash; Coming soon</p>
              <p>Terms &mdash; Coming soon</p>
            </div>
          </div>
        </div>
        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-violet-800 pt-7 text-xs text-violet-200">
          <p>&copy; 2026 Invite Studio. All rights reserved.</p>
          <p className="flex items-center gap-2">
            Made with <Heart size={14} className="text-pink-300" aria-hidden="true" /> for every celebration.
          </p>
        </div>
      </div>
    </footer>
  );
}
