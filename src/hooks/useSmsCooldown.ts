"use client";

import { useEffect, useState } from "react";

const resendInterval = 60;

export function useSmsCooldown() {
  const [expiresAt, setExpiresAt] = useState(0);
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (!expiresAt) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setSeconds(remaining);
      if (!remaining) window.clearInterval(timer);
    }, 250);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  function start() {
    setExpiresAt(Date.now() + resendInterval * 1000);
    setSeconds(resendInterval);
  }

  function reset() {
    setExpiresAt(0);
    setSeconds(0);
  }

  return { seconds, start, reset };
}
