"use client";

import { useEffect, useState } from "react";

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  expired: boolean;
}

interface Props {
  date: string;
  time: string;
  color: string;
}

export default function Countdown({
  date,
  time,
  color,
}: Props) {
  const [remaining, setRemaining] =
    useState<TimeLeft | null>(null);

  useEffect(() => {
    if (!date || !time) return;

    // Default event timezone: Asia/Kolkata
    const target = new Date(
      `${date}T${time}:00+05:30`
    ).getTime();

    if (!Number.isFinite(target)) return;

    function updateCountdown() {
      const difference = target - Date.now();

      const total = Math.max(
        0,
        Math.floor(difference / 1000)
      );

      setRemaining({
        days: Math.floor(total / 86400),

        hours: Math.floor(
          (total % 86400) / 3600
        ),

        minutes: Math.floor(
          (total % 3600) / 60
        ),

        seconds: total % 60,

        expired: difference <= 0,
      });
    }

    updateCountdown();

    const interval = setInterval(
      updateCountdown,
      1000
    );

    return () => clearInterval(interval);
  }, [date, time]);

  if (!date || !time || !remaining) {
    return null;
  }

  if (remaining.expired) {
    return (
      <p className="mt-6 text-sm font-medium">
        The celebration date has arrived!
      </p>
    );
  }

  const items = [
    { label: "Days", value: remaining.days },
    { label: "Hours", value: remaining.hours },
    { label: "Minutes", value: remaining.minutes },
    { label: "Seconds", value: remaining.seconds },
  ];

  return (
    <div className="mt-8 w-full">
      <p className="mb-4 text-xs uppercase tracking-widest">
        Counting down to our special day
      </p>

      <div className="grid grid-cols-4 gap-2">
        {items.map((item) => (
          <div
            key={item.label}
            style={{ color }}
            className="rounded-xl bg-white/80 px-1 py-4"
          >
            <p className="text-xl font-semibold tabular-nums">
              {String(item.value).padStart(2, "0")}
            </p>

            <p className="mt-1 text-[10px]">
              {item.label}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}