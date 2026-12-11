"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import { getCurrentTimestamp } from "@/lib/time";
import {
  Bell,
  CalendarClock,
  XCircle,
  Pencil,
  Trash2,
  Users,
  AlertCircle,
  MessageSquare,
  MessageCircle,
  CalendarDays,
  Clock,
  Plus,
} from "lucide-react";

import { toast } from "sonner";

import { createClient } from "@/lib/supabase/client";
import { useWorkspaceRecords } from "@/hooks/useWorkspaceRecords";
import { useAuthStore } from "@/stores/auth.store";

import type {
  Reminder,
  ReminderChannel,
} from "@/types/reminder";

const inputClass =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none transition focus:border-violet-500 focus:ring-2 focus:ring-violet-100";

function formatDateTime(value: string) {
  return new Date(value).toLocaleString("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Asia/Kolkata",
  });
}

function toISTInput(value: string) {
  return new Date(
    new Date(value).getTime() + 330 * 60 * 1000
  )
    .toISOString()
    .slice(0, 16);
}

// Validate dates only when called by an event handler.

function validateReminderDate(
  scheduledAt: string,
  eventDate: string,
  eventTime: string,
  currentTimestamp: number
) {
  if (!scheduledAt) {
    return {
      valid: false,
      message: "Select a reminder date and time",
      date: null,
    };
  }

  const scheduledDate = new Date(
    `${scheduledAt}:00+05:30`
  );

  const scheduledTimestamp =
    scheduledDate.getTime();

  if (
    Number.isNaN(scheduledTimestamp) ||
    scheduledTimestamp <= currentTimestamp
  ) {
    return {
      valid: false,
      message: "Select a future date and time",
      date: null,
    };
  }

  const invitationDate = new Date(
    `${eventDate}T${eventTime}:00+05:30`
  );

  if (
    !Number.isNaN(invitationDate.getTime()) &&
    scheduledTimestamp >= invitationDate.getTime()
  ) {
    return {
      valid: false,
      message: "Schedule the reminder before the event",
      date: null,
    };
  }

  return {
    valid: true,
    message: "",
    date: scheduledDate,
  };
}

export default function ReminderManagement() {
  const user = useAuthStore(
    (state) => state.user
  );

  const { invitations, responses, reminders, refresh } = useWorkspaceRecords();

  // Form states

  const [invitationId, setInvitationId] =
    useState("");

  const [title, setTitle] = useState("");

  const [message, setMessage] = useState("");

  const [scheduledAt, setScheduledAt] =
    useState("");

  const [channel, setChannel] =
    useState<ReminderChannel>("sms");

  const [editingId, setEditingId] =
    useState<string | null>(null);

  const [statusFilter, setStatusFilter] =
    useState("all");


  // Owner-specific invitations

  const myInvitations = invitations.filter(
    (item) => item.ownerId === user?.id
  );

  const publishedInvitations =
    myInvitations.filter(
      (item) => item.status === "published"
    );

  // Owner-specific reminders

  const myReminders = reminders
    .filter(
      (item) => item.ownerId === user?.id
    )
    .sort(
      (a, b) =>
        Date.parse(a.scheduledAt) -
        Date.parse(b.scheduledAt)
    );

  const filteredReminders =
    myReminders.filter(
      (item) =>
        statusFilter === "all" ||
        item.status === statusFilter
    );

  const scheduledCount = myReminders.filter(
    (item) => item.status === "scheduled"
  ).length;

  const cancelledCount = myReminders.filter(
    (item) => item.status === "cancelled"
  ).length;

  // Calculate eligible recipients

  function getEligibleRecipients(id: string) {
    const isPublished =
      publishedInvitations.some(
        (item) => item.id === id
      );

    if (!isPublished) {
      return 0;
    }

    const phoneNumbers = responses
      .filter(
        (item) =>
          item.invitationId === id &&
          item.reminderConsent &&
          item.status !== "declined" &&
          /^[6-9]\d{9}$/.test(item.phone)
      )
      .map((item) => item.phone);

    return new Set(phoneNumbers).size;
  }

  const eligibleRecipients =
    getEligibleRecipients(invitationId);

  const selectedInvitation =
    publishedInvitations.find(
      (item) => item.id === invitationId
    );

  // Reset form

  function resetForm() {
    setInvitationId("");
    setTitle("");
    setMessage("");
    setScheduledAt("");
    setChannel("sms");
    setEditingId(null);
  }

  // Generate a default reminder message

  function handleInvitationChange(id: string) {
    setInvitationId(id);

    const invitation =
      publishedInvitations.find(
        (item) => item.id === id
      );

    if (!invitation) {
      return;
    }

    if (!title.trim()) {
      setTitle(
        `${invitation.details.title} Reminder`.slice(
          0,
          100
        )
      );
    }

    if (!message.trim()) {
      setMessage(
        `Hello! This is a friendly reminder about ${invitation.details.title} on ${invitation.details.date} at ${invitation.details.venue}. We look forward to celebrating with you!`.slice(
          0,
          500
        )
      );
    }
  }

  // Save reminder - event handler only

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (!user) {
      toast.error("Please log in again");
      return;
    }

    const invitation =
      publishedInvitations.find(
        (item) => item.id === invitationId
      );

    if (!invitation) {
      toast.error(
        "Select a published invitation"
      );
      return;
    }

    if (
      title.trim().length < 3 ||
      title.trim().length > 100
    ) {
      toast.error(
        "Enter a title between 3 and 100 characters"
      );
      return;
    }

    if (!message.trim()) {
      toast.error(
        "Enter a reminder message"
      );
      return;
    }

    if (message.length > 500) {
      toast.error(
        "Message cannot exceed 500 characters"
      );
      return;
    }

    // Current time is read only on form submission.

   const currentTimestamp = getCurrentTimestamp();

    const validation = validateReminderDate(
      scheduledAt,
      invitation.details.date,
      invitation.details.time,
      currentTimestamp
    );

    if (!validation.valid || !validation.date) {
      toast.error(validation.message);
      return;
    }

    if (eligibleRecipients === 0) {
      toast.error(
        "No eligible guests with reminder consent"
      );
      return;
    }

    const now = new Date(
      currentTimestamp
    ).toISOString();

    const reminderDate =
      validation.date.toISOString();

    try {
      if (editingId) {
        const existing = myReminders.find(
          (item) =>
            item.id === editingId &&
            item.status === "scheduled" &&
            item.invitationId === invitationId
        );

        if (!existing) {
          toast.error(
            "Reminder is no longer editable"
          );
          return;
        }

        const { error } = await createClient().from("reminder_rules").update({
          title: title.trim(), message: message.trim(), scheduled_at: reminderDate, channel,
        }).eq("id", editingId).eq("status", "scheduled").select("id").single();
        if (error) throw error;

        toast.success(
          "Reminder updated successfully"
        );
      } else {
        const reminder: Reminder = {
          id: crypto.randomUUID(),
          ownerId: user.id,
          invitationId,
          title: title.trim(),
          message: message.trim(),
          scheduledAt: reminderDate,
          channel,
          status: "scheduled",
          createdAt: now,
          updatedAt: now,
        };

        const { error } = await createClient().from("reminder_rules").insert({
          id: reminder.id, event_id: invitationId, title: reminder.title,
          message: reminder.message, scheduled_at: reminder.scheduledAt, channel,
        });
        if (error) throw error;

        toast.success(
          "Reminder schedule saved"
        );
      }

      await refresh();
      resetForm();
    } catch {
      toast.error(
        "Unable to save reminder"
      );
    }
  }

  // Edit reminder

  function handleEdit(reminder: Reminder) {
    if (
      !user ||
      reminder.ownerId !== user.id ||
      reminder.status !== "scheduled"
    ) {
      toast.error(
        "This reminder cannot be edited"
      );
      return;
    }

    const invitation =
      publishedInvitations.find(
        (item) =>
          item.id === reminder.invitationId
      );

    if (!invitation) {
      toast.error(
        "The invitation is no longer published"
      );
      return;
    }

    setEditingId(reminder.id);
    setInvitationId(reminder.invitationId);
    setTitle(reminder.title);
    setMessage(reminder.message);
    setChannel(reminder.channel);

    setScheduledAt(
      toISTInput(reminder.scheduledAt)
    );

    document
      .getElementById("reminder-form")
      ?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
  }

  // Cancel reminder

  async function handleCancel(reminder: Reminder) {
    if (
      !user ||
      reminder.ownerId !== user.id ||
      reminder.status !== "scheduled"
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Are you sure you want to cancel this reminder?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const { error } = await createClient().from("reminder_rules").update({ status: "cancelled" })
        .eq("id", reminder.id).eq("status", "scheduled").select("id").single();
      if (error) throw error;
      await refresh();

      if (editingId === reminder.id) {
        resetForm();
      }

      toast.success(
        "Reminder cancelled"
      );
    } catch {
      toast.error(
        "Unable to cancel reminder"
      );
    }
  }

  // Delete reminder

  async function handleDelete(reminder: Reminder) {
    if (
      !user ||
      reminder.ownerId !== user.id
    ) {
      return;
    }

    const confirmed = window.confirm(
      "Delete this reminder permanently?"
    );

    if (!confirmed) {
      return;
    }

    try {
      const { error } = await createClient().from("reminder_rules").delete()
        .eq("id", reminder.id).select("id").single();
      if (error) throw error;
      await refresh();

      if (editingId === reminder.id) {
        resetForm();
      }

      toast.success(
        "Reminder deleted"
      );
    } catch {
      toast.error(
        "Unable to delete reminder"
      );
    }
  }

  const stats = [
    {
      label: "Total Reminders",
      value: myReminders.length,
      icon: Bell,
      color: "text-violet-600",
      bg: "bg-violet-100",
    },
    {
      label: "Scheduled",
      value: scheduledCount,
      icon: CalendarClock,
      color: "text-violet-600",
      bg: "bg-violet-100",
    },
    {
      label: "Cancelled",
      value: cancelledCount,
      icon: XCircle,
      color: "text-red-600",
      bg: "bg-red-100",
    },
  ];

  return (
    <div className="space-y-7">

      {/* Page header */}

      <div data-page="reminders" className="studio-page-heading flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Reminders
          </h1>

          <p className="mt-2 text-sm text-gray-500">
            Schedule and manage event reminders.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            resetForm();

            document
              .getElementById("reminder-form")
              ?.scrollIntoView({
                behavior: "smooth",
              });
          }}
          className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white hover:bg-violet-700"
        >
          <Plus size={18} />
          New Reminder
        </button>
      </div>

      {/* Development mode notice */}

      <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
        <AlertCircle
          size={22}
          className="shrink-0 text-amber-600"
        />

        <div>
          <p className="font-semibold text-amber-800">
            Development Mode
          </p>

          <p className="mt-1 text-sm text-amber-700">
            Reminder schedules are saved to your account.
            Automatic SMS and WhatsApp delivery will be
            enabled after backend integration.
          </p>
        </div>
      </div>

      {/* Analytics cards */}

      <section className="grid gap-4 sm:grid-cols-3">
        {stats.map((stat) => {
          const Icon = stat.icon;

          return (
            <article
              key={stat.label}
              className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
            >
              <div
                className={`flex h-12 w-12 items-center justify-center rounded-xl ${stat.bg}`}
              >
                <Icon
                  size={24}
                  className={stat.color}
                />
              </div>

              <p className="mt-4 text-sm text-gray-500">
                {stat.label}
              </p>

              <h2 className="mt-2 text-3xl font-bold text-gray-900">
                {stat.value}
              </h2>
            </article>
          );
        })}
      </section>

      {/* Reminder form */}

      <section
        id="reminder-form"
        className="scroll-mt-6 rounded-2xl border border-gray-100 bg-white p-6 shadow-sm"
      >
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-violet-100 p-3">
            <CalendarClock
              size={24}
              className="text-violet-600"
            />
          </div>

          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              {editingId
                ? "Edit Reminder"
                : "Schedule Reminder"}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Plan communications for your guests.
            </p>
          </div>
        </div>

        {/* Submit handler is passed as a reference */}

        <form
          onSubmit={handleSubmit}
          className="mt-7 space-y-6"
        >

          {/* Invitation selection */}

          <div>
            <label
              htmlFor="reminder-invitation"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Select Invitation
            </label>

            <select
              id="reminder-invitation"
              value={invitationId}
              disabled={Boolean(editingId)}
              required
              onChange={(event) =>
                handleInvitationChange(
                  event.target.value
                )
              }
              className={inputClass}
            >
              <option value="">
                Choose a published invitation
              </option>

              {publishedInvitations.map((item) => (
                <option
                  key={item.id}
                  value={item.id}
                >
                  {item.details.title}
                </option>
              ))}
            </select>

            {publishedInvitations.length === 0 && (
              <p className="mt-2 text-xs text-amber-600">
                Publish an invitation before scheduling
                reminders.
              </p>
            )}
          </div>

          {/* Selected event details */}

          {selectedInvitation && (
            <div className="rounded-xl border border-violet-100 bg-violet-50 p-4">
              <h3 className="font-semibold text-violet-800">
                {selectedInvitation.details.title}
              </h3>

              <div className="mt-3 flex flex-wrap gap-4 text-sm text-violet-700">
                <span className="flex items-center gap-2">
                  <CalendarDays size={16} />
                  {selectedInvitation.details.date}
                </span>

                <span className="flex items-center gap-2">
                  <Clock size={16} />
                  {selectedInvitation.details.time}
                </span>
              </div>

              <p className="mt-2 text-sm text-violet-600">
                {selectedInvitation.details.venue}
              </p>
            </div>
          )}

          {/* Reminder title */}

          <div>
            <label
              htmlFor="reminder-title"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Reminder Title
            </label>

            <input
              id="reminder-title"
              type="text"
              value={title}
              required
              minLength={3}
              maxLength={100}
              onChange={(event) =>
                setTitle(event.target.value)
              }
              placeholder="Wedding Day Reminder"
              className={inputClass}
            />
          </div>

          {/* Communication channel */}

          <div>
            <p className="mb-3 text-sm font-medium text-gray-700">
              Communication Channel
            </p>

            <div className="grid gap-3 sm:grid-cols-2">

              <button
                type="button"
                aria-pressed={channel === "sms"}
                onClick={() => setChannel("sms")}
                className={`flex items-center gap-4 rounded-xl border p-4 text-left transition ${
                  channel === "sms"
                    ? "border-violet-500 bg-violet-50"
                    : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <MessageSquare
                  size={25}
                  className="text-violet-600"
                />

                <div>
                  <p className="font-semibold text-gray-900">
                    SMS
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    Mobile text message
                  </p>
                </div>
              </button>

              <button
                type="button"
                aria-pressed={channel === "whatsapp"}
                onClick={() =>
                  setChannel("whatsapp")
                }
                className={`flex items-center gap-4 rounded-xl border p-4 text-left transition ${
                  channel === "whatsapp"
                    ? "border-emerald-500 bg-emerald-50"
                    : "border-gray-200 hover:bg-gray-50"
                }`}
              >
                <MessageCircle
                  size={25}
                  className="text-emerald-600"
                />

                <div>
                  <p className="font-semibold text-gray-900">
                    WhatsApp
                  </p>

                  <p className="mt-1 text-xs text-gray-500">
                    WhatsApp message
                  </p>
                </div>
              </button>

            </div>
          </div>

          {/* Message */}

          <div>
            <label
              htmlFor="reminder-message"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Reminder Message
            </label>

            <textarea
              id="reminder-message"
              rows={5}
              required
              maxLength={500}
              value={message}
              onChange={(event) =>
                setMessage(event.target.value)
              }
              placeholder="Write your reminder message..."
              className={inputClass}
            />

            <p className="mt-1 text-right text-xs text-gray-400">
              {message.length}/500 characters
            </p>
          </div>

          {/* Date and time */}

          <div>
            <label
              htmlFor="reminder-date"
              className="mb-2 block text-sm font-medium text-gray-700"
            >
              Schedule Date and Time (IST)
            </label>

            <input
              id="reminder-date"
              type="datetime-local"
              value={scheduledAt}
              required
              onChange={(event) =>
                setScheduledAt(event.target.value)
              }
              className={inputClass}
            />

            <p className="mt-2 text-xs text-gray-500">
              Timezone: Asia/Kolkata (UTC+05:30)
            </p>
          </div>

          {/* Eligible recipients */}

          <div
            className={`flex items-center gap-3 rounded-xl p-4 ${
              eligibleRecipients > 0
                ? "bg-emerald-50"
                : "bg-amber-50"
            }`}
          >
            <Users
              size={25}
              className={
                eligibleRecipients > 0
                  ? "text-emerald-600"
                  : "text-amber-600"
              }
            />

            <div>
              <p className="font-semibold text-gray-800">
                {eligibleRecipients} eligible recipients
              </p>

              <p className="mt-1 text-xs text-gray-600">
                Unique valid phone numbers with reminder
                consent, excluding declined responses.
              </p>
            </div>
          </div>

          {/* Submit buttons */}

          <div className="flex flex-wrap gap-3">

            <button
              type="submit"
              disabled={
                !invitationId ||
                eligibleRecipients === 0
              }
              className="flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-6 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CalendarClock size={18} />

              {editingId
                ? "Update Reminder"
                : "Schedule Reminder"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-xl border border-gray-200 px-6 py-3 text-sm font-medium text-gray-600 hover:bg-gray-50"
              >
                Cancel Editing
              </button>
            )}

          </div>
        </form>
      </section>

      {/* Reminder history */}

      <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">
              Reminder History
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Manage your scheduled and cancelled reminders.
            </p>
          </div>

          <select
            aria-label="Filter reminders"
            value={statusFilter}
            onChange={(event) =>
              setStatusFilter(event.target.value)
            }
            className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm"
          >
            <option value="all">
              All Reminders
            </option>

            <option value="scheduled">
              Scheduled
            </option>

            <option value="cancelled">
              Cancelled
            </option>
          </select>
        </div>

        {filteredReminders.length === 0 ? (

          <div className="py-16 text-center">
            <Bell
              size={48}
              className="mx-auto text-violet-300"
            />

            <h3 className="mt-4 font-semibold text-gray-900">
              No reminders found
            </h3>

            <p className="mt-2 text-sm text-gray-500">
              Create a reminder to see it here.
            </p>
          </div>

        ) : (

          <div className="mt-6 space-y-4">
            {filteredReminders.map((reminder) => {
              const invitation =
                myInvitations.find(
                  (item) =>
                    item.id === reminder.invitationId
                );

              return (
                <article
                  key={reminder.id}
                  className="rounded-xl border border-gray-200 p-5 transition hover:shadow-sm"
                >

                  <div className="flex flex-wrap items-start justify-between gap-3">

                    <div className="flex items-center gap-3">
                      <div className="rounded-xl bg-violet-100 p-3">
                        <Bell
                          size={22}
                          className="text-violet-600"
                        />
                      </div>

                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {reminder.title}
                        </h3>

                        <p className="mt-1 text-xs text-gray-500">
                          {invitation?.details.title ||
                            "Unavailable invitation"}
                        </p>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                        reminder.status === "scheduled"
                          ? "bg-violet-100 text-violet-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {reminder.status === "scheduled"
                        ? "Scheduled"
                        : "Cancelled"}
                    </span>

                  </div>

                  {/* Reminder message */}

                  <div className="mt-4 rounded-xl bg-gray-50 p-4">
                    <p className="whitespace-pre-wrap break-words text-sm text-gray-600">
                      {reminder.message}
                    </p>
                  </div>

                  {/* Reminder information */}

                  <div className="mt-4 flex flex-wrap gap-4 text-xs text-gray-500">

                    <span className="flex items-center gap-2">
                      <CalendarClock size={16} />

                      {formatDateTime(
                        reminder.scheduledAt
                      )}{" "}
                      IST
                    </span>

                    <span className="flex items-center gap-2 uppercase">
                      {reminder.channel === "sms" ? (
                        <MessageSquare size={16} />
                      ) : (
                        <MessageCircle size={16} />
                      )}

                      {reminder.channel}
                    </span>

                    <span className="flex items-center gap-2">
                      <Users size={16} />

                      {getEligibleRecipients(
                        reminder.invitationId
                      )}{" "}
                      currently eligible
                    </span>

                  </div>

                  {/* Reminder actions */}

                  <div className="mt-5 flex flex-wrap gap-2 border-t border-gray-100 pt-4">

                    {reminder.status === "scheduled" && (
                      <>
                        <button
                          type="button"
                          disabled={
                            invitation?.status !== "published"
                          }
                          onClick={() =>
                            handleEdit(reminder)
                          }
                          className="flex items-center gap-2 rounded-lg bg-violet-50 px-4 py-2 text-sm font-medium text-violet-700 hover:bg-violet-100 disabled:opacity-50"
                        >
                          <Pencil size={16} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleCancel(reminder)
                          }
                          className="flex items-center gap-2 rounded-lg bg-amber-50 px-4 py-2 text-sm font-medium text-amber-700 hover:bg-amber-100"
                        >
                          <XCircle size={16} />
                          Cancel
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        handleDelete(reminder)
                      }
                      className="flex items-center gap-2 rounded-lg bg-red-50 px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-100"
                    >
                      <Trash2 size={16} />
                      Delete
                    </button>

                  </div>
                </article>
              );
            })}
          </div>

        )}

      </section>
    </div>
  );
}