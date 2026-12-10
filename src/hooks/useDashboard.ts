
"use client";

import {
  useState,
  useEffect,
  useCallback,
  useRef,
} from "react";

import {
  getDashboardOverview,
} from "@/services/dashboard.service";

import type {
  DashboardOverview,
} from "@/types/dashboard";

// ==========================================
// DASHBOARD HOOK
// ==========================================

export function useDashboard() {
  const [dashboard, setDashboard] =
    useState<DashboardOverview | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const requestId = useRef(0);

  // ========================================
  // FETCH DASHBOARD
  // ========================================

  const refresh = useCallback(async () => {
    const currentRequest =
      ++requestId.current;

    setLoading(true);
    setError(null);

    try {
      const response =
        await getDashboardOverview();

      if (
        currentRequest !== requestId.current
      ) {
        return false;
      }

      if (!response.success) {
        throw new Error(response.message);
      }

      setDashboard(response.data);

      return true;

    } catch (err) {
      if (
        currentRequest !== requestId.current
      ) {
        return false;
      }

      setError(
        err instanceof Error
          ? err.message
          : "Unable to load dashboard."
      );

      return false;

    } finally {
      if (
        currentRequest === requestId.current
      ) {
        setLoading(false);
      }
    }
  }, []);

  // ========================================
  // INITIAL LOAD
  // ========================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refresh();
    }, 0);

    return () => {
      window.clearTimeout(timer);
      requestId.current += 1;
    };
  }, [refresh]);

  return {
    dashboard,
    loading,
    error,
    refresh,
  };
}
