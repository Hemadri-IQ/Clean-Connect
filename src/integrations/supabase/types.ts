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
      badges: {
        Row: {
          description: string
          icon: string
          id: string
          name: string
          points_required: number
        }
        ComputedFields: never
        Insert: {
          description: string
          icon: string
          id?: string
          name: string
          points_required: number
        }
        Update: {
          description?: string
          icon?: string
          id?: string
          name?: string
          points_required?: number
        }
        Relationships: []
      }
      campus_map_settings: {
        Row: {
          id: boolean
          latitude: number
          longitude: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          id?: boolean
          latitude: number
          longitude: number
          updated_at?: string
        }
        Update: {
          id?: boolean
          latitude?: number
          longitude?: number
          updated_at?: string
        }
        Relationships: []
      }
      complaint_assignments: {
        Row: {
          accepted_at: string | null
          assigned_at: string
          assigned_by: string | null
          complaint_id: string
          employee_id: string
          id: string
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          assigned_at?: string
          assigned_by?: string | null
          complaint_id: string
          employee_id: string
          id?: string
        }
        Update: {
          accepted_at?: string | null
          assigned_at?: string
          assigned_by?: string | null
          complaint_id?: string
          employee_id?: string
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaint_assignments_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaint_assignments_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_images: {
        Row: {
          complaint_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["image_kind"]
          path: string
          uploaded_by: string
        }
        ComputedFields: never
        Insert: {
          complaint_id: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["image_kind"]
          path: string
          uploaded_by?: string
        }
        Update: {
          complaint_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["image_kind"]
          path?: string
          uploaded_by?: string
        }
        Relationships: [
          {
            foreignKeyName: "complaint_images_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaint_images_uploaded_by_fkey"
            columns: ["uploaded_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      complaint_status_history: {
        Row: {
          changed_by: string | null
          complaint_id: string
          created_at: string
          id: string
          note: string | null
          status: Database["public"]["Enums"]["complaint_status"]
        }
        ComputedFields: never
        Insert: {
          changed_by?: string | null
          complaint_id: string
          created_at?: string
          id?: string
          note?: string | null
          status: Database["public"]["Enums"]["complaint_status"]
        }
        Update: {
          changed_by?: string | null
          complaint_id?: string
          created_at?: string
          id?: string
          note?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
        }
        Relationships: [
          {
            foreignKeyName: "complaint_status_history_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
        ]
      }
      complaints: {
        Row: {
          accepted_at: string | null
          area_detail: string | null
          assigned_to: string | null
          code: string
          created_at: string
          department_id: string | null
          description: string
          due_at: string
          floor: string | null
          gps_accuracy_m: number | null
          id: string
          latitude: number | null
          location_category: Database["public"]["Enums"]["location_category"]
          location_name: string
          longitude: number | null
          reporter_id: string
          resolution_note: string | null
          resolved_at: string | null
          room: string | null
          status: Database["public"]["Enums"]["complaint_status"]
          verified_at: string | null
          verified_by: string | null
          waste_category: string | null
        }
        ComputedFields: never
        Insert: {
          accepted_at?: string | null
          area_detail?: string | null
          assigned_to?: string | null
          code?: string
          created_at?: string
          department_id?: string | null
          description: string
          due_at?: string
          floor?: string | null
          gps_accuracy_m?: number | null
          id?: string
          latitude?: number | null
          location_category: Database["public"]["Enums"]["location_category"]
          location_name: string
          longitude?: number | null
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          room?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
          verified_at?: string | null
          verified_by?: string | null
          waste_category?: string | null
        }
        Update: {
          accepted_at?: string | null
          area_detail?: string | null
          assigned_to?: string | null
          code?: string
          created_at?: string
          department_id?: string | null
          description?: string
          due_at?: string
          floor?: string | null
          gps_accuracy_m?: number | null
          id?: string
          latitude?: number | null
          location_category?: Database["public"]["Enums"]["location_category"]
          location_name?: string
          longitude?: number | null
          reporter_id?: string
          resolution_note?: string | null
          resolved_at?: string | null
          room?: string | null
          status?: Database["public"]["Enums"]["complaint_status"]
          verified_at?: string | null
          verified_by?: string | null
          waste_category?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "complaints_assigned_to_fkey"
            columns: ["assigned_to"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "complaints_reporter_id_fkey"
            columns: ["reporter_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      departments: {
        Row: {
          created_at: string
          description: string | null
          handles: Database["public"]["Enums"]["location_category"][]
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          handles?: Database["public"]["Enums"]["location_category"][]
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          handles?: Database["public"]["Enums"]["location_category"][]
          id?: string
          name?: string
        }
        Relationships: []
      }
      locations: {
        Row: {
          category: Database["public"]["Enums"]["location_category"]
          id: string
          name: string
        }
        ComputedFields: never
        Insert: {
          category: Database["public"]["Enums"]["location_category"]
          id?: string
          name: string
        }
        Update: {
          category?: Database["public"]["Enums"]["location_category"]
          id?: string
          name?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          department_id: string | null
          full_name: string
          id: string
          points: number
          student_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id?: string | null
          full_name?: string
          id: string
          points?: number
          student_id?: string | null
        }
        Update: {
          created_at?: string
          department_id?: string | null
          full_name?: string
          id?: string
          points?: number
          student_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      role_invites: {
        Row: {
          created_at: string
          department_id: string | null
          email: string
          role: Database["public"]["Enums"]["app_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          department_id?: string | null
          email: string
          role: Database["public"]["Enums"]["app_role"]
        }
        Update: {
          created_at?: string
          department_id?: string | null
          email?: string
          role?: Database["public"]["Enums"]["app_role"]
        }
        Relationships: [
          {
            foreignKeyName: "role_invites_department_id_fkey"
            columns: ["department_id"]
            isOneToOne: false
            referencedRelation: "departments"
            referencedColumns: ["id"]
          },
        ]
      }
      student_activities: {
        Row: {
          complaint_id: string | null
          created_at: string
          id: string
          kind: string
          points: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          complaint_id?: string | null
          created_at?: string
          id?: string
          kind: string
          points?: number
          user_id: string
        }
        Update: {
          complaint_id?: string | null
          created_at?: string
          id?: string
          kind?: string
          points?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_activities_complaint_id_fkey"
            columns: ["complaint_id"]
            isOneToOne: false
            referencedRelation: "complaints"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "student_activities_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_badges: {
        Row: {
          badge_id: string
          earned_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          badge_id: string
          earned_at?: string
          user_id: string
        }
        Update: {
          badge_id?: string
          earned_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_badges_badge_id_fkey"
            columns: ["badge_id"]
            isOneToOne: false
            referencedRelation: "badges"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "user_badges_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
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
      accept_complaint: { Args: { _complaint: string }; Returns: undefined }
      assign_complaint: {
        Args: { _complaint: string; _employee: string }
        Returns: undefined
      }
      award_points: {
        Args: {
          _complaint: string
          _kind: string
          _points: number
          _user: string
        }
        Returns: undefined
      }
      campus_feed: {
        Args: { _id?: string; _limit?: number }
        Returns: {
          area_detail: string
          code: string
          created_at: string
          department: string
          description: string
          due_at: string
          floor: string
          id: string
          location_category: Database["public"]["Enums"]["location_category"]
          location_name: string
          photo_path: string
          resolved_at: string
          room: string
          status: Database["public"]["Enums"]["complaint_status"]
          waste_category: string
        }[]
      }
      campus_feed_search: {
        Args: {
          _category?: Database["public"]["Enums"]["location_category"]
          _limit?: number
          _offset?: number
          _search?: string
          _since?: string
        }
        Returns: {
          area_detail: string
          code: string
          created_at: string
          department: string
          description: string
          due_at: string
          floor: string
          id: string
          location_category: Database["public"]["Enums"]["location_category"]
          location_name: string
          photo_path: string
          resolved_at: string
          room: string
          status: Database["public"]["Enums"]["complaint_status"]
          waste_category: string
        }[]
      }
      campus_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      can_read_complaint_photo: { Args: { _name: string }; Returns: boolean }
      employee_performance: {
        Args: Record<PropertyKey, never>
        Returns: {
          assigned: number
          avg_hours: number
          department: string
          employee_id: string
          full_name: string
          open: number
          overdue: number
          resolved: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      leaderboard: {
        Args: Record<PropertyKey, never>
        Returns: {
          full_name: string
          is_me: boolean
          points: number
        }[]
      }
      my_report_stats: { Args: Record<PropertyKey, never>; Returns: Json }
      resolve_complaint: {
        Args: { _complaint: string; _note: string }
        Returns: undefined
      }
      set_user_role: {
        Args: {
          _department: string
          _role: Database["public"]["Enums"]["app_role"]
          _user: string
        }
        Returns: undefined
      }
      verify_complaint: {
        Args: { _approve: boolean; _complaint: string; _note: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "student" | "employee" | "admin"
      complaint_status:
        | "submitted"
        | "assigned"
        | "in_progress"
        | "resolved"
        | "verified"
      image_kind: "report" | "before" | "after"
      location_category:
        | "department"
        | "hostel"
        | "playground"
        | "canteen"
        | "parking"
        | "garden"
        | "other"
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
      app_role: ["student", "employee", "admin"],
      complaint_status: [
        "submitted",
        "assigned",
        "in_progress",
        "resolved",
        "verified",
      ],
      image_kind: ["report", "before", "after"],
      location_category: [
        "department",
        "hostel",
        "playground",
        "canteen",
        "parking",
        "garden",
        "other",
      ],
    },
  },
} as const
