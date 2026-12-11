import Link from "next/link";
import { Heart } from "lucide-react";
import InvitationRenderer from "@/components/invitations/InvitationRenderer";
import RSVPForm from "@/components/invitations/RSVPForm";
import CalendarButton from "@/components/invitations/CalendarButton";
import type { EventDetails, InvitationDesign } from "@/types/invitation";

interface Props {
  invitation: {
    id: string;
    templateId: string;
    details: EventDetails;
    design: InvitationDesign;
  };
  token: string;
}

export default function GuestInvitation({ invitation, token }: Props) {
  return (
    <main
      className="min-h-screen sm:px-6 sm:py-10"
      style={{
        backgroundColor: invitation.design.backgroundColor,
        backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${invitation.design.primaryColor} 14%, transparent), transparent 55%)`,
      }}
    >
      <div className="mx-auto max-w-3xl overflow-hidden sm:rounded-2xl sm:border sm:border-current/15 sm:shadow-xl"
        style={{ color: invitation.design.textColor, backgroundColor: invitation.design.backgroundColor }}>
        <InvitationRenderer
          templateId={invitation.templateId}
          details={invitation.details}
          design={invitation.design}
        />

        <div className="px-6 pb-8 text-center">
          <CalendarButton
            invitationId={invitation.id}
            details={invitation.details}
          />
        </div>

        <div className="mx-auto max-w-lg px-5 pb-12">
          <RSVPForm
            token={token}
            primaryColor={
              invitation.design.primaryColor
            }
          />
        </div>

        <footer className="pb-10 text-center">
          <Heart
            size={24}
            className="mx-auto"
            style={{
              color:
                invitation.design.primaryColor,
            }}
          />

          <Link
            href="/"
            className="mt-4 inline-block text-xs"
            style={{
              color:
                invitation.design.textColor,
            }}
          >
            Create your own invitation with
            KV Studio
          </Link>
        </footer>
      </div>
    </main>
  );
}