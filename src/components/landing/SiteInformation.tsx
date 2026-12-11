import { ArrowUpRight, FileText, Mail } from "lucide-react";

export default function SiteInformation() {
  const supportEmail = process.env.INVITE_SUPPORT_EMAIL?.trim();
  const card = "scroll-mt-24 rounded-3xl border p-6 sm:p-8";

  return (
    <div className="section-container grid gap-5 pb-16 md:grid-cols-2 lg:grid-cols-3">
      <section id="privacy" className={`${card} border-violet-100 bg-violet-50/40 md:col-span-2 lg:col-span-1`}>
        <h2 className="text-2xl text-neutral-950">Privacy &amp; Security</h2>
        <p className="mt-3 text-sm leading-7 text-neutral-700">
          KV Studio uses your account details to sign you in. Invitation details and RSVP responses support
          event sharing and guest management. Anyone with the link can open an invitation you publish unless
          you enable PIN protection. Share invitation links and PINs with the people you intend to invite.
        </p>
      </section>
      <section id="terms" className={`${card} border-orange-200 bg-gradient-to-br from-amber-50 to-orange-100 text-amber-950`}>
        <div className="mb-5 inline-flex rounded-2xl bg-white/80 p-3 text-orange-800">
          <FileText size={23} aria-hidden="true" />
        </div>
        <h2 className="text-2xl">Terms &amp; Conditions</h2>
        <p className="mt-3 text-sm leading-7 text-amber-900">
          Use KV Studio to create and share invitations for your events.
        </p>
        <ul className="mt-4 list-disc space-y-2 border-t border-orange-200 pt-4 pl-5 text-sm leading-6 text-amber-900 marker:text-orange-700">
          <li>Upload only content you have permission to share.</li>
          <li>Use guest information for your event and keep your account credentials private.</li>
          <li>Refrain from using invitations to send spam, impersonate others or harass recipients.</li>
        </ul>
      </section>
      <section id="contact" className={`${card} flex flex-col border-teal-200 bg-gradient-to-br from-emerald-50 to-teal-100 text-teal-950`}>
        <div className="mb-5 inline-flex self-start rounded-2xl bg-white/80 p-3 text-teal-800">
          <Mail size={23} aria-hidden="true" />
        </div>
        <h2 className="text-2xl">Contact Us</h2>
        <p className="mt-3 mb-5 text-sm leading-7 text-teal-900">
          Get help with your account, ask a privacy question or share feedback.
        </p>
        {supportEmail ? (
          <a
            className="mt-auto inline-flex min-h-11 items-center justify-between gap-3 rounded-xl bg-teal-800 px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-teal-900"
            href={`mailto:${supportEmail}`}
          >
            <span className="min-w-0 break-all">{supportEmail}</span>
            <ArrowUpRight size={17} className="shrink-0" aria-hidden="true" />
          </a>
        ) : (
          <p className="mt-auto rounded-xl border border-teal-200 bg-white/70 px-4 py-3 text-sm text-teal-900">
            The support email address is currently unavailable.
          </p>
        )}
      </section>
    </div>
  );
}
