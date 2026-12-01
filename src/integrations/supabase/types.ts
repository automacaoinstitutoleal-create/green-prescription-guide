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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      annotations: {
        Row: {
          created_at: string
          current_dose: string | null
          date: string
          doctor_id: string
          id: string
          patient_id: string
          text: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_dose?: string | null
          date?: string
          doctor_id: string
          id?: string
          patient_id: string
          text?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          current_dose?: string | null
          date?: string
          doctor_id?: string
          id?: string
          patient_id?: string
          text?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "annotations_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      app_error_logs: {
        Row: {
          created_at: string
          doctor_id: string
          error_message: string
          error_type: string
          id: string
          occurred_at: string
          operation: string
          page_url: string | null
          screen: string
          stage: string
          technical_context: NonNullable<Json>
          user_agent: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_id: string
          error_message: string
          error_type?: string
          id?: string
          occurred_at?: string
          operation: string
          page_url?: string | null
          screen: string
          stage: string
          technical_context?: NonNullable<Json>
          user_agent?: string | null
        }
        Update: {
          created_at?: string
          doctor_id?: string
          error_message?: string
          error_type?: string
          id?: string
          occurred_at?: string
          operation?: string
          page_url?: string | null
          screen?: string
          stage?: string
          technical_context?: NonNullable<Json>
          user_agent?: string | null
        }
        Relationships: []
      }
      doctor_profiles: {
        Row: {
          address: string | null
          created_at: string
          crm: string
          especialidade_rqe: string | null
          full_name: string
          id: string
          phone: string | null
          rqe: string | null
          rqe_declared_none: boolean
          rqe_prompt_answered_at: string | null
          specialty: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          crm?: string
          especialidade_rqe?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          rqe?: string | null
          rqe_declared_none?: boolean
          rqe_prompt_answered_at?: string | null
          specialty?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address?: string | null
          created_at?: string
          crm?: string
          especialidade_rqe?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          rqe?: string | null
          rqe_declared_none?: boolean
          rqe_prompt_answered_at?: string | null
          specialty?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      generated_laudos: {
        Row: {
          created_at: string
          doctor_id: string
          doctor_snapshot: NonNullable<Json>
          finalized_at: string | null
          id: string
          patient_id: string
          prescription_id: string
          snapshot: NonNullable<Json>
          status: string
          storage_path: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          doctor_id: string
          doctor_snapshot?: NonNullable<Json>
          finalized_at?: string | null
          id?: string
          patient_id: string
          prescription_id: string
          snapshot?: NonNullable<Json>
          status?: string
          storage_path?: string | null
        }
        Update: {
          created_at?: string
          doctor_id?: string
          doctor_snapshot?: NonNullable<Json>
          finalized_at?: string | null
          id?: string
          patient_id?: string
          prescription_id?: string
          snapshot?: NonNullable<Json>
          status?: string
          storage_path?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "generated_laudos_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "generated_laudos_prescription_id_fkey"
            columns: ["prescription_id"]
            isOneToOne: false
            referencedRelation: "prescriptions"
            referencedColumns: ["id"]
          },
        ]
      }
      patients: {
        Row: {
          address: string | null
          birth_date: string | null
          clinical_notes: string | null
          cpf: string
          created_at: string
          doctor_id: string
          full_name: string
          healthcare_coverage: string | null
          id: string
          legal_guardian_cpf: string | null
          legal_guardian_name: string | null
          legal_guardian_phone: string | null
          legal_guardian_relationship: string | null
          legal_guardian_rg: string | null
          rg: string | null
          updated_at: string
          weight: number | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          birth_date?: string | null
          clinical_notes?: string | null
          cpf?: string
          created_at?: string
          doctor_id: string
          full_name: string
          healthcare_coverage?: string | null
          id?: string
          legal_guardian_cpf?: string | null
          legal_guardian_name?: string | null
          legal_guardian_phone?: string | null
          legal_guardian_relationship?: string | null
          legal_guardian_rg?: string | null
          rg?: string | null
          updated_at?: string
          weight?: number | null
        }
        Update: {
          address?: string | null
          birth_date?: string | null
          clinical_notes?: string | null
          cpf?: string
          created_at?: string
          doctor_id?: string
          full_name?: string
          healthcare_coverage?: string | null
          id?: string
          legal_guardian_cpf?: string | null
          legal_guardian_name?: string | null
          legal_guardian_phone?: string | null
          legal_guardian_relationship?: string | null
          legal_guardian_rg?: string | null
          rg?: string | null
          updated_at?: string
          weight?: number | null
        }
        Relationships: []
      }
      prescriptions: {
        Row: {
          calculated_dose: number | null
          created_at: string
          doctor_id: string
          dose_per_kg: number | null
          id: string
          pathology: string
          patient_id: string
          prescription_data: Json | null
          product: string
          tcle_accepted: boolean
          titulation_protocol: Json | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          calculated_dose?: number | null
          created_at?: string
          doctor_id: string
          dose_per_kg?: number | null
          id?: string
          pathology: string
          patient_id: string
          prescription_data?: Json | null
          product: string
          tcle_accepted?: boolean
          titulation_protocol?: Json | null
          updated_at?: string
        }
        Update: {
          calculated_dose?: number | null
          created_at?: string
          doctor_id?: string
          dose_per_kg?: number | null
          id?: string
          pathology?: string
          patient_id?: string
          prescription_data?: Json | null
          product?: string
          tcle_accepted?: boolean
          titulation_protocol?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "prescriptions_patient_id_fkey"
            columns: ["patient_id"]
            isOneToOne: false
            referencedRelation: "patients"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      finalize_generated_laudo: {
        Args: { _id: string; _success: boolean }
        Returns: string
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      laudo_review_findings: { Args: { d: Json; s: Json }; Returns: Json }
      list_laudos_for_review: {
        Args: Record<PropertyKey, never>
        Returns: {
          created_at: string
          doctor_crm: string
          doctor_name: string
          findings: Json
          id: string
          pathology: string
          patient_name: string
        }[]
      }
    }
    Enums: {
      app_role: "laudo_reviewer"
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
    Enums: {
      app_role: ["laudo_reviewer"],
    },
  },
} as const
