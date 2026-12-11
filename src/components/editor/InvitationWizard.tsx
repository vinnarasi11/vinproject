"use client";

import {
  useState,
  useEffect,
  useRef,
  useCallback,
} from "react";

import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Save,
  CheckCircle2,
  Loader2,
  LayoutTemplate,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import { toast } from "sonner";
import { getInvitationMedia, uploadInvitationImage } from "@/services/media.service";

import type { InvitationTemplate } from "@/types/template";

import { useAuthStore } from "@/stores/auth.store";
import { useInvitationDraft } from "@/hooks/useInvitationDraft";
import DraftSaveStatus from "./DraftSaveStatus";
import { editInvitationSchema } from "@/schemas/invitation-api";

import {
  defaultEventDetails,
  defaultInvitationDesign,
} from "@/types/invitation";

import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

import { eventDetailsSchema } from "@/schemas/invitation";

import TemplateStep from "./TemplateStep";
import EventDetailsStep from "./EventDetailsStep";
import DesignStep from "./DesignStep";
import PreviewPanel from "./PreviewPanel";

interface InvitationWizardProps {
  templates: InvitationTemplate[];
  initialTemplateId?: string;
  invitationId?: string;
}

const steps = [
  {
    id: 1,
    title: "Template",
    description: "Choose your design",
  },
  {
    id: 2,
    title: "Event Details",
    description: "Add event information",
  },
  {
    id: 3,
    title: "Customize",
    description: "Personalize your invitation",
  },
  {
    id: 4,
    title: "Preview",
    description: "Review your invitation",
  },
  {
    id: 5,
    title: "Save Draft",
    description: "Save your celebration",
  },
];

export default function InvitationWizard({ templates, initialTemplateId, invitationId }: InvitationWizardProps) {
  const router = useRouter();
  const user = useAuthStore((state) => state.user);
  const authLoading = useAuthStore((state) => state.loading);
  const userId = user?.id;
  const initialTemplate = templates.find((item) => item.id === initialTemplateId);
  const [currentStep, setCurrentStep] = useState(invitationId || initialTemplate ? 2 : 1);
  const [templateId, setTemplateId] = useState(initialTemplate?.id ?? "");
  const [details, setDetails] = useState<EventDetails>({
    ...defaultEventDetails,
    hostName: !invitationId && !user?.needsName ? user?.name ?? "" : "",
    agenda: [],
  });
  const [design, setDesign] = useState<InvitationDesign>({
    ...defaultInvitationDesign,
    ...(initialTemplate ? { backgroundColor: initialTemplate.background, primaryColor: initialTemplate.accent, textColor: initialTemplate.accent } : {}),
  });
  const [initialized, setInitialized] = useState(!invitationId);
  const [errorMessage, setErrorMessage] = useState("");
  const [exiting, setExiting] = useState(false);
  const [savedData, setSavedData] = useState("");
  const { invitationId: savedId, status, error, errorCode, lastSaved, isSaving: saving, loadDraft, saveDraft } = useInvitationDraft();
  const saveLock = useRef(false);
  const [uploading, setUploading] = useState(false);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const retriedData = useRef<string | null>(null);
  const autosaveRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const currentData = JSON.stringify({ templateId, details, design });
  const dirty = (currentData !== savedData || errorCode === "NETWORK_ERROR") && Boolean(templateId || details.title);

  useEffect(() => {
    if (authLoading) return;
    if (!userId) { router.replace("/login"); return; }
    if (!invitationId) return;
    let active = true;
    const timer = setTimeout(async () => {
      const data = await loadDraft(invitationId);
      if (!active) return;
      if (!data) { setErrorMessage("Unable to load this draft. Check access and try again."); setInitialized(true); return; }
      setTemplateId(data.templateId);
      setDetails(data.details);
      setDesign(data.design);
      setSavedData(JSON.stringify({ templateId: data.templateId, details: data.details, design: data.design }));
      setInitialized(true);
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [authLoading, userId, invitationId, loadDraft, router]);

  function handleTemplateSelect(id: string) {
    if (savedId || saveLock.current) return;
    const selected = templates.find((item) => item.id === id);
    if (!selected) return;
    setTemplateId(id);
    setDesign((previous) => ({ ...previous, backgroundColor: selected.background, primaryColor: selected.accent, textColor: selected.accent }));
  }

  useEffect(() => {
    if (!savedId) return;
    let active = true;
    let fetching = false;
    let refreshAt = 0;
    const refresh = async () => {
      if (fetching || Date.now() < refreshAt) return;
      fetching = true;
      try {
        const result = await getInvitationMedia(savedId);
        if (!active || !result.success) return;
        const urls = result.data.flatMap((image) => image.previewUrl ? [[image.id, image.previewUrl]] : []);
        setImageUrls((previous) => ({ ...previous, ...Object.fromEntries(urls) }));
        refreshAt = Date.now() + 45 * 60_000;
      } finally {
        fetching = false;
      }
    };
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    void refresh();
    const timer = window.setInterval(onVisible, 60_000);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [savedId]);

  async function uploadImage(file: File, purpose: "cover" | "background" | "gallery", replacedId?: string) {
    if (!savedId || uploading || saveLock.current) return;
    setUploading(true);
    try {
      const result = await uploadInvitationImage(savedId, file, purpose);
      if (!result.success) { toast.error(result.message); return; }
      const { id, previewUrl } = result.data;
      if (previewUrl) setImageUrls((previous) => ({ ...previous, [id]: previewUrl }));
      setDesign((previous) => purpose === "gallery"
        ? { ...previous, galleryMediaIds: (replacedId ? previous.galleryMediaIds?.map((item) => item === replacedId ? id : item) : [...(previous.galleryMediaIds ?? []), id]) }
        : { ...previous, [purpose + "MediaId"]: id });
    } finally {
      setUploading(false);
    }
  }

  const previewDesign = {
    ...design,
    galleryImages: design.galleryMediaIds?.flatMap((id) => imageUrls[id] ? [imageUrls[id]] : []),
    coverImage: design.coverMediaId ? imageUrls[design.coverMediaId] : undefined,
    backgroundImage: design.backgroundMediaId ? imageUrls[design.backgroundMediaId] : undefined,
  };

  const handleSaveDraft = useCallback(async (notify = true) => {
    if (!userId || !initialized || errorMessage || saveLock.current) return false;
    if (!templateId || !details.title.trim()) {
      if (notify) toast.error("Select a template and enter an event title.");
      return false;
    }
    if (currentData === savedData && savedId && errorCode !== "NETWORK_ERROR") return true;
    const validation = editInvitationSchema.safeParse({ details, design });
    if (!validation.success) {
      if (notify) toast.error(validation.error.issues[0]?.message ?? "Complete the draft details.");
      return false;
    }
    saveLock.current = true;
    try {
      const payload = { templateId, details, design };
      let result = await saveDraft(payload);
      if (result.success && JSON.stringify(result.payload) !== currentData) {
        setSavedData(JSON.stringify(result.payload));
        result = await saveDraft(payload);
      }
      if (!result.success) { if (notify) toast.error(result.message); return false; }
      setSavedData(currentData);
      if (notify) toast.success("Invitation draft saved.");
      return true;
    } finally { saveLock.current = false; }
  }, [userId, initialized, errorMessage, templateId, details, design, currentData, savedData, savedId, saveDraft, errorCode]);

  useEffect(() => {
    if (!initialized || !userId || !dirty || !templateId || !details.title.trim() || saving || exiting || errorMessage) return;
    if (errorCode === "EDIT_CONFLICT") return;
    if (status === "error" && (errorCode !== "NETWORK_ERROR" || retriedData.current === currentData)) return;
    const delay = status === "error" ? 3000 : 1500;
    autosaveRef.current = setTimeout(() => {
      if (status === "error") retriedData.current = currentData;
      void handleSaveDraft(false);
    }, delay);
    return () => { if (autosaveRef.current) clearTimeout(autosaveRef.current); };
  }, [initialized, userId, dirty, templateId, details.title, saving, exiting, errorMessage, status, errorCode, currentData, handleSaveDraft]);

  useEffect(() => {
    if (!dirty || errorCode !== "NETWORK_ERROR") return;
    const retry = () => {
      retriedData.current = currentData;
      void handleSaveDraft(false);
    };
    window.addEventListener("online", retry);
    return () => window.removeEventListener("online", retry);
  }, [currentData, dirty, errorCode, handleSaveDraft]);

  useEffect(() => {
    if (!dirty && !saving) return;
    function warn(event: BeforeUnloadEvent) { event.preventDefault(); event.returnValue = ""; }
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  function handleNext() {
    if (currentStep === 1 && !templateId) { toast.error("Select a template."); return; }
    if (currentStep === 2) {
      const result = eventDetailsSchema.safeParse(details);
      if (!result.success) { toast.error(result.error.issues[0]?.message ?? "Complete event details."); return; }
    }
    setCurrentStep((previous) => Math.min(previous + 1, steps.length));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function handlePrevious() { setCurrentStep((previous) => Math.max(savedId ? 2 : 1, previous - 1)); }
  function handleStepClick(stepId: number) { if (stepId < currentStep && !(savedId && stepId === 1)) setCurrentStep(stepId); }
  function handleBack() {
    if (saveLock.current || exiting) return;
    if (dirty && !window.confirm("Leave without saving your latest changes?")) return;
    router.push("/dashboard/invitations");
  }
  async function handleSaveAndExit() {
    if (saveLock.current || exiting) return;
    setExiting(true);
    if (autosaveRef.current) clearTimeout(autosaveRef.current);
    try { if (await handleSaveDraft(true)) router.push("/dashboard/invitations"); }
    finally { setExiting(false); }
  }

  // ==========================================
  // LOADING STATE
  // ==========================================

  if (authLoading || !initialized || !user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">

        <div className="text-center">

          <Loader2 className="mx-auto h-10 w-10 animate-spin text-violet-600" />

          <h2 className="mt-5 text-lg font-semibold text-gray-900">
            Loading invitation editor
          </h2>

          <p className="mt-2 text-sm text-gray-500">
            Preparing your workspace...
          </p>

        </div>

      </div>
    );
  }

  // ==========================================
  // ERROR STATE
  // ==========================================

  if (errorMessage) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">

        <div className="w-full max-w-lg rounded-3xl border border-gray-100 bg-white p-10 text-center shadow-sm">

          <div className="mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-full bg-red-50">

            <AlertCircle className="h-10 w-10 text-red-500" />

          </div>

          <h2 className="text-2xl font-bold text-gray-900">
            Unable to open invitation
          </h2>

          <p className="mt-4 leading-relaxed text-gray-500">
            {errorMessage}
          </p>

          <button
            type="button"
            onClick={handleBack}
            className="mt-8 rounded-xl bg-violet-600 px-6 py-3 font-medium text-white hover:bg-violet-700"
          >
            Back to My Invitations
          </button>

        </div>

      </div>
    );
  }

  const selectedTemplate = templates.find(
    (template) => template.id === templateId
  );

  const progress =
    (currentStep / steps.length) * 100;

  // ==========================================
  // MAIN WIZARD
  // ==========================================

  return (
    <div className="mx-auto max-w-[1600px] space-y-8">

      {/* PAGE HEADER */}

      <div data-page="editor" className="studio-page-heading flex flex-wrap items-center justify-between gap-4">

        <div>

          <button
            type="button"
            onClick={handleBack}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-gray-500 hover:text-violet-600"
          >

            <ArrowLeft className="h-4 w-4" />

            Back to My Invitations

          </button>

          <h1 className="text-3xl font-bold text-gray-900">

            {invitationId
              ? "Edit Invitation"
              : "Create Invitation"}

          </h1>

          <p className="mt-2 text-gray-500">
            Add your event details, customize the design, and preview your invitation.
          </p>

        </div>

        <div className="flex flex-wrap items-center gap-3">

          <DraftSaveStatus status={dirty && status === "saved" ? "idle" : status} lastSaved={lastSaved} error={error} />

          <button
            type="button"
            disabled={saving || exiting}
            onClick={() => void handleSaveDraft(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-violet-200 bg-white px-5 py-3 text-sm font-semibold text-violet-700 transition hover:bg-violet-50 disabled:opacity-50"
          >

            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}

            Save Draft

          </button>

        </div>

      </div>

      {/* WIZARD PROGRESS */}

      <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-7">

        <div className="mb-5 flex items-center justify-between">

          <span className="text-sm font-semibold text-violet-600">

            Step {currentStep} of {steps.length}

          </span>

          <span className="text-sm text-gray-500">

            {Math.round(progress)}% completed

          </span>

        </div>

        <div className="mb-8 h-2 overflow-hidden rounded-full bg-violet-100">

          <div
            className="h-full rounded-full bg-violet-600 transition-all duration-500"
            style={{
              width: `${progress}%`,
            }}
          />

        </div>

        <div className="grid grid-cols-5 gap-2 md:gap-5">

          {steps.map((step) => {
            const completed = step.id < currentStep;

            const active = step.id === currentStep;

            return (
              <button
                key={step.id}
                type="button"
                disabled={step.id >= currentStep || saving || exiting || (step.id === 1 && Boolean(savedId))}
                aria-current={active ? "step" : undefined}
                onClick={() => handleStepClick(step.id)}
                className="flex flex-col items-center gap-3 text-center"
              >

                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold transition md:h-12 md:w-12 ${
                    completed
                      ? "bg-green-100 text-green-600"
                      : active
                      ? "bg-violet-600 text-white shadow-md"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >

                  {completed ? (
                    <CheckCircle2 className="h-5 w-5" />
                  ) : (
                    step.id
                  )}

                </div>

                <div>

                  <p
                    className={`text-xs font-semibold md:text-sm ${
                      active
                        ? "text-violet-600"
                        : completed
                        ? "text-gray-800"
                        : "text-gray-400"
                    }`}
                  >

                    {step.title}

                  </p>

                  <p className="mt-1 hidden text-xs text-gray-400 lg:block">

                    {step.description}

                  </p>

                </div>

              </button>
            );
          })}

        </div>

      </div>

      {/* MAIN EDITOR GRID */}

      <div
        className={`grid items-start gap-8 ${
          currentStep <= 3
            ? "xl:grid-cols-[minmax(0,1fr)_420px]"
            : "grid-cols-1"
        }`}
      >

        {/* EDITOR CONTENT */}

        <div className="min-w-0">

          <div className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm md:p-8">

            <fieldset disabled={saving || exiting} className="min-w-0">
            {/* STEP 1: TEMPLATE */}

            {currentStep === 1 && (

              <TemplateStep
                templates={templates}
                selected={templateId}
                onSelect={handleTemplateSelect}
              />

            )}

            {/* STEP 2: EVENT DETAILS */}

            {currentStep === 2 && (

              <EventDetailsStep
                details={details}
                onChange={setDetails}
              />

            )}


            {/* STEP 3: CUSTOMIZATION */}

            {currentStep === 3 && (

              <DesignStep
                design={design}
                onChange={setDesign}
              />

            )}

            {currentStep === 3 && (
              <div className="mt-6 space-y-4">
                {!savedId && <p className="text-sm text-gray-600">Save the draft to upload images.</p>}
                {(["cover", "background"] as const).map((purpose) => {
                  const field = purpose === "cover" ? "coverMediaId" : "backgroundMediaId";
                  return (
                    <div key={purpose} className="flex flex-wrap items-center gap-3">
                      <label className="text-sm font-medium">
                        {purpose === "cover" ? "Cover image" : "Background image"}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block text-sm"
                          disabled={!savedId || uploading}
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            if (file) void uploadImage(file, purpose);
                          }}
                        />
                      </label>
                      {design[field] && (
                        <button type="button" className="text-sm font-medium text-red-700" disabled={uploading}
                          onClick={() => setDesign((previous) => ({ ...previous, [field]: undefined }))}
                        >Remove image</button>
                      )}
                    </div>
                  );
                })}
                <label className="block text-sm font-medium">
                  Gallery images ({design.galleryMediaIds?.length ?? 0}/12)
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="mt-1 block max-w-full text-sm"
                    disabled={!savedId || uploading || (design.galleryMediaIds?.length ?? 0) >= 12}
                    onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      if (file) void uploadImage(file, "gallery");
                    }}
                  />
                </label>
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {design.galleryMediaIds?.map((id, index) => (
                    <li key={id} className="overflow-hidden rounded-lg border border-violet-100">
                      <div role="img" aria-label={`Gallery image ${index + 1}`} className="aspect-square bg-violet-50 bg-cover bg-center"
                        style={{ backgroundImage: imageUrls[id] ? `url("${imageUrls[id]}")` : undefined }} />
                      <label className="block cursor-pointer px-2 py-2 text-center text-sm text-violet-800 focus-within:ring-2 focus-within:ring-violet-500">
                        Replace image {index + 1}
                        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={uploading}
                          onChange={(event) => {
                            const file = event.currentTarget.files?.[0];
                            event.currentTarget.value = "";
                            if (file) void uploadImage(file, "gallery", id);
                          }}
                        />
                      </label>
                      <button type="button" className="w-full px-2 py-2 text-sm text-red-700" disabled={uploading}
                        onClick={() => setDesign((previous) => ({ ...previous, galleryMediaIds: previous.galleryMediaIds?.filter((item) => item !== id) }))}
                      >Remove image {index + 1}</button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {/* STEP 4: PREVIEW */}

            {currentStep === 4 && (

              <div>

                <div className="mb-8 text-center">

                  <h2 className="text-2xl font-bold text-gray-900">
                    Preview Your Invitation
                  </h2>

                  <p className="mt-2 text-gray-500">
                    Review your design before saving.
                  </p>

                </div>

                <PreviewPanel
                  templateId={templateId}
                  details={details}
                  design={previewDesign}
                />

              </div>

            )}

            {/* STEP 5: PUBLISH */}

            {currentStep === 5 && (

              <div className="mx-auto max-w-2xl py-8">

                <div className="text-center">

                  <div className="mx-auto mb-6 flex h-24 w-24 items-center justify-center rounded-full bg-violet-100">

                    <Sparkles className="h-12 w-12 text-violet-600" />

                  </div>

                  <h2 className="text-3xl font-bold text-gray-900">

                    Ready to Save?

                  </h2>

                  <p className="mt-4 text-gray-500">

                    Review your invitation summary and
                    save your celebration as a draft.

                  </p>

                </div>

                {/* INVITATION SUMMARY */}

                <div className="mt-8 space-y-5 rounded-2xl border border-violet-100 bg-violet-50 p-6">

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Template
                    </span>

                    <span className="text-right font-semibold text-gray-900">

                      {selectedTemplate?.name ||
                        "Not selected"}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Event title
                    </span>

                    <span className="text-right font-semibold text-gray-900">

                      {details.title}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Hosted by
                    </span>

                    <span className="text-right font-semibold text-gray-900">

                      {details.hostName}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Event date
                    </span>

                    <span className="text-right font-semibold text-gray-900">

                      {details.date}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Event time
                    </span>

                    <span className="text-right font-semibold text-gray-900">

                      {details.time}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Venue
                    </span>

                    <span className="text-right font-semibold text-gray-900">

                      {details.venue}

                    </span>

                  </div>

                  <div className="flex items-center justify-between gap-4">

                    <span className="text-sm text-gray-500">
                      Event sessions
                    </span>

                    <span className="font-semibold text-gray-900">

                      {details.agenda?.length || 0}

                    </span>

                  </div>

                </div>

                {/* DEVELOPMENT NOTICE */}

                <div className="mt-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">

                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />

                  <div>

                    <p className="text-sm font-semibold text-amber-800">

                      Development mode

                    </p>

                    <p className="mt-1 text-sm leading-relaxed text-amber-700">

                      Save your draft to Supabase. Public publishing and sharing will be enabled in Phase 2.8.
                    </p>

                  </div>

                </div>

                <button
                  type="button"
                  disabled={saving || exiting}
                  onClick={() => void handleSaveAndExit()}
                  className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-violet-600 px-6 py-4 font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  <Save className="h-5 w-5" /> Save Draft & Exit
                </button>

              </div>

            )}

            </fieldset>
          </div>

          {/* WIZARD NAVIGATION */}

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm">

            <button
              type="button"
              disabled={currentStep <= (savedId ? 2 : 1) || saving || exiting}
              onClick={handlePrevious}
              className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-3 text-sm font-medium text-gray-600 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
            >

              <ArrowLeft className="h-4 w-4" />

              Previous

            </button>

            <div className="flex flex-wrap items-center gap-3">

              <button
                type="button"
                disabled={saving || exiting}
                onClick={() => void handleSaveAndExit()}
                className="hidden rounded-xl px-4 py-3 text-sm font-medium text-gray-500 hover:text-violet-600 disabled:opacity-50 sm:block"
              >

                Save & Exit

              </button>

              {currentStep < steps.length && (

                <button
                  type="button"
                  disabled={saving || exiting}
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
                >

                  Continue

                  <ArrowRight className="h-4 w-4" />

                </button>

              )}

            </div>

          </div>

        </div>

        {/* LIVE PREVIEW SIDEBAR */}

        {currentStep <= 3 && (

          <aside className="hidden xl:block">

            <div className="sticky top-24 rounded-3xl border border-gray-100 bg-white p-5 shadow-sm">

              <div className="mb-5 flex items-center justify-between">

                <div>

                  <h3 className="font-semibold text-gray-900">

                    Live Preview

                  </h3>

                  <p className="mt-1 text-xs text-gray-500">

                    Changes appear automatically

                  </p>

                </div>

                <span className="flex items-center gap-2 rounded-full bg-green-50 px-3 py-1.5 text-xs font-medium text-green-600">

                  <span className="h-2 w-2 animate-pulse rounded-full bg-green-500" />

                  Live

                </span>

              </div>

              {templateId ? (

                <PreviewPanel
                  templateId={templateId}
                  details={details}
                  design={previewDesign}
                />

              ) : (

                <div className="flex min-h-[450px] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-violet-200 bg-violet-50 p-6 text-center">

                  <LayoutTemplate className="h-12 w-12 text-violet-400" />

                  <h3 className="mt-5 font-semibold text-gray-800">

                    Select a template

                  </h3>

                  <p className="mt-2 text-sm text-gray-500">

                    Your invitation preview will appear
                    here.

                  </p>

                </div>

              )}

            </div>

          </aside>

        )}

      </div>

    </div>
  );
}
