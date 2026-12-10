import { getTemplateCatalog } from "@/lib/repositories/catalog.repository";
import { Suspense } from "react";

import InvitationWizard from
  "@/components/editor/InvitationWizard";

interface Props {
  searchParams: Promise<{
    template?: string | string[];
    id?: string | string[];
    step?: string | string[];
  }>;
}

async function WizardContent({
  searchParams,
}: Props) {
  const params = await searchParams;

  const template =
    typeof params.template === "string"
      ? params.template
      : undefined;

  const id =
    typeof params.id === "string"
      ? params.id
      : undefined;

  const templates = await getTemplateCatalog();
  const initialTemplate = template ?? (!id && params.step === "details"
    ? (templates.find((item) => item.id === "lavender-dreams") ?? templates[0])?.id
    : undefined);

  return (
    <InvitationWizard
      key={template || id || initialTemplate}
      initialTemplateId={initialTemplate}
      templates={templates}
      invitationId={template ? undefined : id}
    />
  );
}

export default function CreateInvitationPage({
  searchParams,
}: Props) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-80 items-center justify-center">
          <p className="text-sm text-violet-700">
            Loading invitation builder...
          </p>
        </div>
      }
    >
      <WizardContent searchParams={searchParams} />
    </Suspense>
  );
}
