"use client";

import { useState } from "react";

import {
  CheckCircle2,
  Heart,
  Send,
  Users,
} from "lucide-react";

import { useForm } from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { toast } from "sonner";

import {
  rsvpSchema,
  type RSVPFormData,
} from "@/schemas/rsvp";

import { createClient } from "@/lib/supabase/client";

interface RSVPFormProps {
  token: string;
  primaryColor: string;
}

export default function RSVPForm({
  token,
  primaryColor,
}: RSVPFormProps) {
  const [submitted, setSubmitted] =
    useState(false);



  const {
    register,
    handleSubmit,
    setValue,
    formState: {
      errors,
      isSubmitting,
    },
  } = useForm<RSVPFormData>({
    resolver: zodResolver(rsvpSchema),

    defaultValues: {
      guestName: "",
      phone: "",
      status: "attending",
      guestCount: 1,
      message: "",
      reminderConsent: false,
    },
  });

  async function onSubmit(data: RSVPFormData) {
    try {
      const { error } = await createClient().rpc("submit_invitation_rsvp", {
        p_token: token,
        p_response: data,
      });
      if (error) throw error;

      setSubmitted(true);

      toast.success("RSVP saved successfully");
    } catch {
      toast.error("Unable to save your RSVP");
    }
  }

  const inputClass =
    "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-violet-500";

  if (submitted) {
    return (
      <section className="rounded-3xl bg-white p-8 text-center text-gray-800 shadow-sm">
        <CheckCircle2
          size={60}
          className="mx-auto text-emerald-500"
        />

        <h2 className="mt-5 text-2xl font-semibold">
          Thank You!
        </h2>

        <p className="mt-3 text-sm leading-7 text-gray-500">
          Your RSVP has been sent to the host.
        </p>

        <Heart
          size={25}
          className="mx-auto mt-6"
          style={{ color: primaryColor }}
        />
      </section>
    );
  }

  return (
    <section className="rounded-3xl bg-white p-6 text-gray-800 shadow-sm sm:p-8">
      <Heart
        size={32}
        className="mx-auto"
        style={{ color: primaryColor }}
      />

      <h2 className="mt-4 text-center font-serif text-3xl">
        Will You Join Us?
      </h2>

      <p className="mt-3 text-center text-sm text-gray-500">
        Please let us know if you can attend.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-8 space-y-5"
      >
        <div>
          <label
            htmlFor="guestName"
            className="mb-2 block text-sm font-medium"
          >
            Your Name
          </label>

          <input
            id="guestName"
            {...register("guestName")}
            placeholder="Enter your full name"
            className={inputClass}
          />

          {errors.guestName && (
            <p className="mt-1 text-xs text-red-500">
              {errors.guestName.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="guestPhone"
            className="mb-2 block text-sm font-medium"
          >
            Mobile Number (Optional)
          </label>

          <input
            id="guestPhone"
            {...register("phone")}
            type="tel"
            inputMode="numeric"
            maxLength={10}
            placeholder="10-digit mobile number"
            className={inputClass}
          />

          {errors.phone && (
            <p className="mt-1 text-xs text-red-500">
              {errors.phone.message}
            </p>
          )}
        </div>

        <fieldset>
          <legend className="mb-3 text-sm font-medium">
            Will you attend?
          </legend>

          <div className="grid gap-3">
            {[
              {
                value: "attending",
                label: "Yes, I will attend",
              },
              {
                value: "maybe",
                label: "Maybe, not sure yet",
              },
              {
                value: "declined",
                label: "Sorry, I cannot attend",
              },
            ].map((option) => (
              <label
                key={option.value}
                className="flex cursor-pointer items-center gap-3 rounded-xl border border-gray-200 p-4 text-sm"
              >
                <input
                  type="radio"
                  value={option.value}
                  {...register("status", {
                    onChange: (event) => {
                      setValue(
                        "guestCount",
                        event.target.value ===
                          "declined"
                          ? 0
                          : 1
                      );
                    },
                  })}
                  style={{
                    accentColor: primaryColor,
                  }}
                />

                {option.label}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label
            htmlFor="guestCount"
            className="mb-2 flex items-center gap-2 text-sm font-medium"
          >
            <Users size={16} />

            Number of Attendees
          </label>

          <select
            id="guestCount"
            {...register("guestCount", {
              valueAsNumber: true,
            })}
            className={inputClass}
          >
            {Array.from(
              { length: 11 },
              (_, index) => index
            ).map((count) => (
              <option
                key={count}
                value={count}
              >
                {count}
              </option>
            ))}
          </select>

          {errors.guestCount && (
            <p className="mt-1 text-xs text-red-500">
              {errors.guestCount.message}
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="guestMessage"
            className="mb-2 block text-sm font-medium"
          >
            Message for the Host
          </label>

          <textarea
            id="guestMessage"
            {...register("message")}
            rows={4}
            maxLength={500}
            placeholder="Send your wishes..."
            className={inputClass}
          />

          {errors.message && (
            <p className="mt-1 text-xs text-red-500">
              {errors.message.message}
            </p>
          )}
        </div>

        <label className="flex items-start gap-3 rounded-xl bg-gray-50 p-4">
          <input
            type="checkbox"
            {...register("reminderConsent")}
            className="mt-1"
            style={{
              accentColor: primaryColor,
            }}
          />

          <span className="text-xs leading-6 text-gray-600">
            I would like to receive reminders about this event.
          </span>
        </label>

        <button
          type="submit"
          disabled={isSubmitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl px-5 py-4 text-sm font-semibold text-white disabled:opacity-50"
          style={{
            backgroundColor: primaryColor,
          }}
        >
          <Send size={17} />

          {isSubmitting
            ? "Submitting..."
            : "Submit RSVP"}
        </button>
      </form>
    </section>
  );
}