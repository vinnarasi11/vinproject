"use client";

import {
  motion,
  useReducedMotion,
} from "motion/react";

import {
  CalendarDays,
  Clock,
  MapPin,
  Navigation,
  Heart,
} from "lucide-react";

import type {
  EventDetails,
  InvitationDesign,
} from "@/types/invitation";

import RoyalWedding from "./templates/RoyalWedding";
import LavenderDreams from "./templates/LavenderDreams";
import ForeverTogether from "./templates/ForeverTogether";
import GoldenMoments from "./templates/GoldenMoments";

import Countdown from "./Countdown";

interface Props {
  templateId?: string;
  details: EventDetails;
  design: InvitationDesign;
}

function formatDate(date: string) {
  if (!date) return "Date to be announced";

  const parsed = new Date(
    `${date}T00:00:00Z`
  );

  if (Number.isNaN(parsed.getTime())) {
    return date;
  }

  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(parsed);
}

function formatTime(time: string) {
  if (!time) return "Time to be announced";

  const [hour, minute] = time
    .split(":")
    .map(Number);

  if (
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    hour < 0 ||
    hour > 23 ||
    minute < 0 ||
    minute > 59
  ) {
    return time;
  }

  return `${
    hour % 12 || 12
  }:${String(minute).padStart(2, "0")} ${
    hour >= 12 ? "PM" : "AM"
  }`;
}

const templateComponents = {
  "royal-wedding": RoyalWedding,
  "lavender-dreams": LavenderDreams,
  "forever-together": ForeverTogether,
  "golden-moments": GoldenMoments,
};

const categoryComponents = {
  wedding: RoyalWedding,
  birthday: LavenderDreams,
  engagement: ForeverTogether,
  celebration: GoldenMoments,
};

export default function InvitationRenderer({
  templateId = "lavender-dreams",
  details,
  design,
}: Props) {
  const reducedMotion = useReducedMotion();

  const customCategory = Object.keys(categoryComponents).find((category) =>
    templateId.startsWith(`custom-${category}-`)
  ) as keyof typeof categoryComponents | undefined;

  const SelectedTemplate = customCategory ? categoryComponents[customCategory] :
    templateComponents[
      templateId as keyof typeof templateComponents
    ] ?? LavenderDreams;

  const animation = design.animation ?? "fade";

  const initial =
    reducedMotion || animation === "none"
      ? false
      : animation === "slide"
        ? { opacity: 0, y: 25 }
        : animation === "zoom"
          ? { opacity: 0, scale: 0.95 }
          : { opacity: 0 };

  return (
    <motion.article
      key={`${templateId}-${animation}`}
      initial={initial}
      animate={{
        opacity: 1,
        y: 0,
        scale: 1,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.7,
      }}
      className="relative overflow-hidden"
      style={{
        backgroundColor: design.backgroundColor,
        color: design.textColor,
        fontFamily: design.fontFamily,
      }}
    >
      {/* Background Image */}

      {design.backgroundImage && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-15"
          style={{
            backgroundImage:
              `url("${design.backgroundImage}")`,
          }}
        />
      )}

      <div className="relative">

        {/* Category-Specific Template */}

        <SelectedTemplate
          details={details}
          design={design}
        />

        {/* Cover Photo */}

        {design.coverImage && (
          <section className="px-6 pb-8">
            <div
              role="img"
              aria-label="Invitation cover photograph"
              className="mx-auto h-72 max-w-xl rounded-3xl bg-contain bg-center bg-no-repeat"
              style={{
                backgroundImage:
                  `url("${design.coverImage}")`,
              }}
            />
          </section>
        )}

        {/* Event Information */}

        <section className="px-6 py-8 text-center">
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{
              color: design.primaryColor,
            }}
          >
            Save the Date
          </p>

          <h2 className="mt-5 text-3xl font-serif">
            {formatDate(details.date)}
          </h2>

          <div
            className="mx-auto mt-8 max-w-md space-y-6 rounded-3xl border p-6"
            style={{
              borderColor:
                `${design.primaryColor}40`,
            }}
          >
            <div className="flex items-center justify-center gap-3">
              <CalendarDays
                size={20}
                style={{
                  color: design.primaryColor,
                }}
              />

              <span className="text-sm">
                {formatDate(details.date)}
              </span>
            </div>

            <div className="flex items-center justify-center gap-3">
              <Clock
                size={20}
                style={{
                  color: design.primaryColor,
                }}
              />

              <span className="text-sm">
                {formatTime(details.time)}
              </span>
            </div>

            <div className="flex items-start justify-center gap-3">
              <MapPin
                size={20}
                className="shrink-0"
                style={{
                  color: design.primaryColor,
                }}
              />

              <div>
                <p className="text-sm font-semibold">
                  {details.venue ||
                    "Venue to be announced"}
                </p>

                {details.address && (
                  <p className="mt-2 text-xs leading-6 opacity-80">
                    {details.address}
                  </p>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Description */}

        {details.description && (
          <section className="mx-auto max-w-xl px-6 py-8 text-center">
            <h2 className="text-2xl font-serif">
              A Special Invitation
            </h2>

            <p className="mt-5 whitespace-pre-wrap text-sm leading-8 opacity-90">
              {details.description}
            </p>
          </section>
        )}

        {/* Countdown */}

        {design.showCountdown &&
          details.date &&
          details.time && (
            <section className="px-5 py-8 text-center">
              <h2 className="mb-6 text-2xl font-serif">
                Counting Down
              </h2>

              <Countdown
                key={`${details.date}-${details.time}`}
                date={details.date}
                time={details.time}
                color={design.primaryColor}
              />
            </section>
          )}

        {/* Event Agenda */}

        {!!details.agenda?.length && (
          <section className="mx-auto max-w-xl px-6 py-10">
            <h2 className="mb-8 text-center text-3xl font-serif">
              Celebration Agenda
            </h2>

            <div className="space-y-5">
              {details.agenda.map(
                (item, index) => (
                  <div
                    key={item.id}
                    className="flex items-start gap-4 rounded-2xl border p-5"
                    style={{
                      borderColor:
                        `${design.primaryColor}40`,
                    }}
                  >
                    <div
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
                      style={{
                        backgroundColor:
                          `${design.primaryColor}20`,
                        color: design.primaryColor,
                      }}
                    >
                      {String(index + 1).padStart(
                        2,
                        "0"
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="break-words text-lg font-semibold">
                        {item.title ||
                          "Celebration"}
                      </h3>

                      <p className="mt-2 text-xs opacity-80">
                        {formatDate(item.date)}
                        {" · "}
                        {formatTime(item.time)}
                      </p>

                      {item.venue && (
                        <p className="mt-2 text-sm">
                          {item.venue}
                        </p>
                      )}

                      {item.description && (
                        <p className="mt-3 text-xs leading-6 opacity-80">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                )
              )}
            </div>
          </section>
        )}

        {!!design.galleryImages?.length && (
          <section className="px-6 py-8">
            <h2 className="mb-5 text-center font-serif text-2xl">Gallery</h2>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {design.galleryImages.map((url, index) => (
                <div key={url} role="img" aria-label={`Gallery image ${index + 1}`}
                  className="aspect-square rounded-xl bg-cover bg-center"
                  style={{ backgroundImage: `url("${url}")` }} />
              ))}
            </div>
          </section>
        )}

        {/** Location **/}

        {(details.mapUrl?.startsWith("https://") || details.address || details.venue) && (
          <section className="px-6 py-8 text-center">
            <h2 className="text-2xl font-serif">
              Find Our Venue
            </h2>

            <a
              href={details.mapUrl?.startsWith("https://") ? details.mapUrl : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([details.venue, details.address].filter(Boolean).join(", "))}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-xl border px-6 py-3 text-sm font-semibold"
              style={{
                borderColor: design.primaryColor,
                color: design.primaryColor,
              }}
            >
              <Navigation size={18} />

              Get Directions
            </a>
          </section>
        )}

        {/* Invitation Footer */}

        <footer className="px-6 py-12 text-center">
          <Heart
            size={28}
            className="mx-auto"
            style={{
              color: design.primaryColor,
            }}
          />

          <p className="mt-5 text-lg font-serif">
            We look forward to seeing you!
          </p>

          <p className="mt-8 text-[10px] uppercase tracking-widest opacity-60">
            Created with Invite Studio
          </p>
        </footer>

      </div>
    </motion.article>
  );
}
