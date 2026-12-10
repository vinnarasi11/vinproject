"use client";

import { create } from "zustand";

import type {
  AdminUser,
  AuditLog,
} from "@/types/admin";

interface AdminState {
  admin: AdminUser | null;
  loading: boolean;

  auditLogs: AuditLog[];
  disabledTemplates: string[];

  login: (admin: AdminUser) => void;
  logout: () => void;
  setLoading: (loading: boolean) => void;

  addAuditLog: (
    action: string,
    target: string,
    description: string
  ) => void;

  toggleTemplate: (templateId: string) => void;
}

export const useAdminStore = create<AdminState>((set) => ({
  admin: null,
  loading: true,

  auditLogs: [],
  disabledTemplates: [],

  login: (admin) =>
    set({
      admin,
      loading: false,
    }),

  logout: () =>
    set({
      admin: null,
      loading: false,
      auditLogs: [],
      disabledTemplates: [],
    }),

  setLoading: (loading) =>
    set({
      loading,
    }),

  addAuditLog: (action, target, description) =>
    set((state) => {
      if (!state.admin) {
        return state;
      }

      const newLog: AuditLog = {
        id: crypto.randomUUID(),
        adminId: state.admin.id,
        action,
        target,
        description,
        createdAt: new Date().toISOString(),
      };

      return {
        auditLogs: [
          newLog,
          ...state.auditLogs,
        ].slice(0, 500),
      };
    }),

  toggleTemplate: (templateId) =>
    set((state) => {
      if (state.admin?.role !== "super_admin") {
        return state;
      }

      const isDisabled =
        state.disabledTemplates.includes(templateId);

      return {
        disabledTemplates: isDisabled
          ? state.disabledTemplates.filter(
              (id) => id !== templateId
            )
          : [
              ...state.disabledTemplates,
              templateId,
            ],
      };
    }),
}));