export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      admin_roles: {
        Row: {
          assigned_by: string | null
          created_at: string
          id: string
          is_active: boolean
          role: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          role: string
          updated_at?: string
          user_id: string
        }
        Update: {
          assigned_by?: string | null
          created_at?: string
          id?: string
          is_active?: boolean
          role?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "admin_roles_assigned_by_fkey"
            columns: ["assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "admin_roles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          description: string | null
          id: string
          metadata: NonNullable<Json>
          resource_id: string | null
          resource_type: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          metadata?: NonNullable<Json>
          resource_id?: string | null
          resource_type: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          metadata?: NonNullable<Json>
          resource_id?: string | null
          resource_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_actor_id_fkey"
            columns: ["actor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_attempts: {
        Row: {
          attempt_number: number
          attempted_at: string
          error_code: string | null
          error_message: string | null
          id: string
          notification_job_id: string
          provider: string
          provider_message_id: string | null
          provider_response: Json | null
          status: string
        }
        ComputedFields: never
        Insert: {
          attempt_number: number
          attempted_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          notification_job_id: string
          provider: string
          provider_message_id?: string | null
          provider_response?: Json | null
          status: string
        }
        Update: {
          attempt_number?: number
          attempted_at?: string
          error_code?: string | null
          error_message?: string | null
          id?: string
          notification_job_id?: string
          provider?: string
          provider_message_id?: string | null
          provider_response?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_attempts_notification_job_id_fkey"
            columns: ["notification_job_id"]
            isOneToOne: false
            referencedRelation: "notification_jobs"
            referencedColumns: ["id"]
          },
        ]
      }
      event_sessions: {
        Row: {
          address: string | null
          created_at: string
          description: string | null
          end_time: string | null
          event_id: string
          id: string
          map_url: string | null
          session_date: string
          sort_order: number
          start_time: string
          title: string
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          description?: string | null
          end_time?: string | null
          event_id: string
          id?: string
          map_url?: string | null
          session_date: string
          sort_order?: number
          start_time: string
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          description?: string | null
          end_time?: string | null
          event_id?: string
          id?: string
          map_url?: string | null
          session_date?: string
          sort_order?: number
          start_time?: string
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "event_sessions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          address: string | null
          category: string
          created_at: string
          description: string | null
          event_date: string | null
          event_time: string | null
          host_name: string
          id: string
          language: string
          map_url: string | null
          owner_id: string
          pin_hash: string | null
          public_token: string
          published_at: string | null
          published_version_id: string | null
          status: string
          template_version_id: string
          timezone: string
          title: string
          updated_at: string
          venue: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category: string
          created_at?: string
          description?: string | null
          event_date?: string | null
          event_time?: string | null
          host_name: string
          id?: string
          language?: string
          map_url?: string | null
          owner_id: string
          pin_hash?: string | null
          public_token?: string
          published_at?: string | null
          published_version_id?: string | null
          status?: string
          template_version_id: string
          timezone?: string
          title: string
          updated_at?: string
          venue?: string | null
        }
        Update: {
          address?: string | null
          category?: string
          created_at?: string
          description?: string | null
          event_date?: string | null
          event_time?: string | null
          host_name?: string
          id?: string
          language?: string
          map_url?: string | null
          owner_id?: string
          pin_hash?: string | null
          public_token?: string
          published_at?: string | null
          published_version_id?: string | null
          status?: string
          template_version_id?: string
          timezone?: string
          title?: string
          updated_at?: string
          venue?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "events_owner_id_fkey"
            columns: ["owner_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "events_published_version_fk"
            columns: ["id", "published_version_id"]
            isOneToOne: false
            referencedRelation: "invitation_versions"
            referencedColumns: ["event_id", "id"]
          },
          {
            foreignKeyName: "events_template_version_id_fkey"
            columns: ["template_version_id"]
            isOneToOne: false
            referencedRelation: "template_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      invitation_versions: {
        Row: {
          content: NonNullable<Json>
          created_at: string
          design: NonNullable<Json>
          event_id: string
          id: string
          status: string
          template_version_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          content?: NonNullable<Json>
          created_at?: string
          design?: NonNullable<Json>
          event_id: string
          id?: string
          status?: string
          template_version_id: string
          version: number
        }
        Update: {
          content?: NonNullable<Json>
          created_at?: string
          design?: NonNullable<Json>
          event_id?: string
          id?: string
          status?: string
          template_version_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "invitation_versions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "invitation_versions_template_version_id_fkey"
            columns: ["template_version_id"]
            isOneToOne: false
            referencedRelation: "template_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      media_assets: {
        Row: {
          bucket_name: string
          created_at: string
          event_id: string
          file_name: string
          file_size: number | null
          id: string
          media_type: string
          mime_type: string | null
          purpose: string
          storage_path: string
        }
        ComputedFields: never
        Insert: {
          bucket_name?: string
          created_at?: string
          event_id: string
          file_name: string
          file_size?: number | null
          id?: string
          media_type: string
          mime_type?: string | null
          purpose?: string
          storage_path: string
        }
        Update: {
          bucket_name?: string
          created_at?: string
          event_id?: string
          file_name?: string
          file_size?: number | null
          id?: string
          media_type?: string
          mime_type?: string | null
          purpose?: string
          storage_path?: string
        }
        Relationships: [
          {
            foreignKeyName: "media_assets_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_jobs: {
        Row: {
          attempt_count: number
          channel: string
          created_at: string
          event_id: string
          id: string
          idempotency_key: string
          last_error: string | null
          locked_at: string | null
          max_attempts: number
          next_retry_at: string | null
          reminder_rule_id: string
          scheduled_at: string
          sent_at: string | null
          status: string
          subscription_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempt_count?: number
          channel: string
          created_at?: string
          event_id: string
          id?: string
          idempotency_key: string
          last_error?: string | null
          locked_at?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          reminder_rule_id: string
          scheduled_at: string
          sent_at?: string | null
          status?: string
          subscription_id: string
          updated_at?: string
        }
        Update: {
          attempt_count?: number
          channel?: string
          created_at?: string
          event_id?: string
          id?: string
          idempotency_key?: string
          last_error?: string | null
          locked_at?: string | null
          max_attempts?: number
          next_retry_at?: string | null
          reminder_rule_id?: string
          scheduled_at?: string
          sent_at?: string | null
          status?: string
          subscription_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_jobs_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_jobs_event_id_reminder_rule_id_fkey"
            columns: ["event_id", "reminder_rule_id"]
            isOneToOne: false
            referencedRelation: "reminder_rules"
            referencedColumns: ["event_id", "id"]
          },
          {
            foreignKeyName: "notification_jobs_event_id_subscription_id_fkey"
            columns: ["event_id", "subscription_id"]
            isOneToOne: false
            referencedRelation: "notification_subscriptions"
            referencedColumns: ["event_id", "id"]
          },
        ]
      }
      notification_subscriptions: {
        Row: {
          channel: string
          consent_at: string | null
          consent_given: boolean
          consent_version: string | null
          created_at: string
          destination: string
          event_id: string
          id: string
          revoked_at: string | null
          rsvp_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          consent_at?: string | null
          consent_given?: boolean
          consent_version?: string | null
          created_at?: string
          destination: string
          event_id: string
          id?: string
          revoked_at?: string | null
          rsvp_id?: string | null
          updated_at?: string
        }
        Update: {
          channel?: string
          consent_at?: string | null
          consent_given?: boolean
          consent_version?: string | null
          created_at?: string
          destination?: string
          event_id?: string
          id?: string
          revoked_at?: string | null
          rsvp_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_subscriptions_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_subscriptions_event_id_rsvp_id_fkey"
            columns: ["event_id", "rsvp_id"]
            isOneToOne: false
            referencedRelation: "rsvps"
            referencedColumns: ["event_id", "id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          contact_email: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          preferred_language: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          contact_email?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          preferred_language?: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_url?: string | null
          contact_email?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          preferred_language?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      reminder_rules: {
        Row: {
          channel: string
          created_at: string
          event_id: string
          id: string
          message: string
          scheduled_at: string
          status: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          channel: string
          created_at?: string
          event_id: string
          id?: string
          message: string
          scheduled_at: string
          status?: string
          title: string
          updated_at?: string
        }
        Update: {
          channel?: string
          created_at?: string
          event_id?: string
          id?: string
          message?: string
          scheduled_at?: string
          status?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reminder_rules_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      rsvps: {
        Row: {
          created_at: string
          email: string | null
          event_id: string
          guest_count: number
          guest_name: string
          id: string
          message: string | null
          phone: string | null
          response: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email?: string | null
          event_id: string
          guest_count?: number
          guest_name: string
          id?: string
          message?: string | null
          phone?: string | null
          response: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          event_id?: string
          guest_count?: number
          guest_name?: string
          id?: string
          message?: string | null
          phone?: string | null
          response?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rsvps_event_id_fkey"
            columns: ["event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["id"]
          },
        ]
      }
      template_versions: {
        Row: {
          content_schema: NonNullable<Json>
          created_at: string
          design_config: NonNullable<Json>
          id: string
          template_id: string
          version: number
        }
        ComputedFields: never
        Insert: {
          content_schema?: NonNullable<Json>
          created_at?: string
          design_config?: NonNullable<Json>
          id?: string
          template_id: string
          version: number
        }
        Update: {
          content_schema?: NonNullable<Json>
          created_at?: string
          design_config?: NonNullable<Json>
          id?: string
          template_id?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "template_versions_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "templates"
            referencedColumns: ["id"]
          },
        ]
      }
      templates: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          is_premium: boolean
          name: string
          preview_url: string | null
          slug: string
          sort_order: number
          thumbnail_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_premium?: boolean
          name: string
          preview_url?: string | null
          slug: string
          sort_order?: number
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          is_premium?: boolean
          name?: string
          preview_url?: string | null
          slug?: string
          sort_order?: number
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      archive_invitation: { Args: { p_event_id: string }; Returns: string }
      queue_abandoned_invitation_uploads: { Args: Record<PropertyKey, never>; Returns: undefined }
      complete_invitation_media_cleanup: { Args: { p_paths: string[] }; Returns: undefined }
      set_invitation_pin: { Args: { p_event_id: string; p_pin: string | null }; Returns: string }
      unlock_invitation: { Args: { p_token: string; p_pin: string }; Returns: string | null }
      invitation_requires_pin: { Args: { p_token: string }; Returns: boolean }
      rotate_invitation_link: { Args: { p_event_id: string }; Returns: string }
      save_new_invitation: {
        Args: { p_template_slug: string; p_details: Json; p_design: Json; p_draft_id?: string }
        Returns: Json
      }
      create_invitation_draft: {
        Args: { p_design: Json; p_details: Json; p_template_slug: string }
        Returns: string
      }
      delete_invitation_draft: { Args: { p_event_id: string }; Returns: string }
      duplicate_invitation_draft: {
        Args: { p_event_id: string }
        Returns: string
      }
      health_check: { Args: Record<PropertyKey, never>; Returns: string }
      restore_invitation: { Args: { p_event_id: string }; Returns: string }
      update_invitation_draft: {
        Args: { p_design: Json; p_details: Json; p_event_id: string }
        Returns: string
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
