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
    PostgrestVersion: "14.15"
  }
  public: {
    Tables: {
      ai_rate_limits: {
        Row: {
          bucket: string
          count: number
          updated_at: string
          window_start: string
        }
        Insert: {
          bucket: string
          count?: number
          updated_at?: string
          window_start?: string
        }
        Update: {
          bucket?: string
          count?: number
          updated_at?: string
          window_start?: string
        }
        Relationships: []
      }
      attendance: {
        Row: {
          attendance_date: string
          created_at: string
          id: string
          status: string
          student_id: string
        }
        Insert: {
          attendance_date: string
          created_at?: string
          id?: string
          status: string
          student_id: string
        }
        Update: {
          attendance_date?: string
          created_at?: string
          id?: string
          status?: string
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      events: {
        Row: {
          category: Database["public"]["Enums"]["notice_category"]
          created_at: string
          description: string | null
          event_date: string
          id: string
          title: string
        }
        Insert: {
          category?: Database["public"]["Enums"]["notice_category"]
          created_at?: string
          description?: string | null
          event_date: string
          id?: string
          title: string
        }
        Update: {
          category?: Database["public"]["Enums"]["notice_category"]
          created_at?: string
          description?: string | null
          event_date?: string
          id?: string
          title?: string
        }
        Relationships: []
      }
      exam_analyses: {
        Row: {
          analysis: Json | null
          class_name: string
          created_at: string
          created_by: string | null
          error_message: string | null
          extracted_text: string | null
          id: string
          pdf_name: string
          pdf_url: string
          status: string
          subject: string
          teacher_name: string
          updated_at: string
        }
        Insert: {
          analysis?: Json | null
          class_name: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          extracted_text?: string | null
          id?: string
          pdf_name: string
          pdf_url: string
          status?: string
          subject: string
          teacher_name: string
          updated_at?: string
        }
        Update: {
          analysis?: Json | null
          class_name?: string
          created_at?: string
          created_by?: string | null
          error_message?: string | null
          extracted_text?: string | null
          id?: string
          pdf_name?: string
          pdf_url?: string
          status?: string
          subject?: string
          teacher_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      exam_records: {
        Row: {
          created_at: string
          exam_date: string
          exam_name: string
          id: string
          marks_obtained: number
          max_marks: number
          student_id: string
          subject: string
        }
        Insert: {
          created_at?: string
          exam_date: string
          exam_name: string
          id?: string
          marks_obtained: number
          max_marks?: number
          student_id: string
          subject: string
        }
        Update: {
          created_at?: string
          exam_date?: string
          exam_name?: string
          id?: string
          marks_obtained?: number
          max_marks?: number
          student_id?: string
          subject?: string
        }
        Relationships: [
          {
            foreignKeyName: "exam_records_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      notices: {
        Row: {
          audience: Database["public"]["Enums"]["notice_audience"]
          category: Database["public"]["Enums"]["notice_category"]
          created_at: string
          created_by: string | null
          description: string
          expires_at: string | null
          id: string
          is_important: boolean
          notice_date: string
          pdf_name: string | null
          pdf_url: string | null
          title: string
          updated_at: string
        }
        Insert: {
          audience?: Database["public"]["Enums"]["notice_audience"]
          category: Database["public"]["Enums"]["notice_category"]
          created_at?: string
          created_by?: string | null
          description: string
          expires_at?: string | null
          id?: string
          is_important?: boolean
          notice_date?: string
          pdf_name?: string | null
          pdf_url?: string | null
          title: string
          updated_at?: string
        }
        Update: {
          audience?: Database["public"]["Enums"]["notice_audience"]
          category?: Database["public"]["Enums"]["notice_category"]
          created_at?: string
          created_by?: string | null
          description?: string
          expires_at?: string | null
          id?: string
          is_important?: boolean
          notice_date?: string
          pdf_name?: string | null
          pdf_url?: string | null
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      principal_credentials: {
        Row: {
          id: number
          password_hash: string
          updated_at: string
        }
        Insert: {
          id?: number
          password_hash: string
          updated_at?: string
        }
        Update: {
          id?: number
          password_hash?: string
          updated_at?: string
        }
        Relationships: []
      }
      sections: {
        Row: {
          created_at: string
          grade: number
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          grade: number
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          grade?: number
          id?: string
          name?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          admission_no: string
          created_at: string
          dob: string | null
          full_name: string
          grade: number
          id: string
          parent_name: string | null
          parent_phone: string | null
          roll_no: number
          section_id: string | null
        }
        Insert: {
          admission_no: string
          created_at?: string
          dob?: string | null
          full_name: string
          grade: number
          id?: string
          parent_name?: string | null
          parent_phone?: string | null
          roll_no: number
          section_id?: string | null
        }
        Update: {
          admission_no?: string
          created_at?: string
          dob?: string | null
          full_name?: string
          grade?: number
          id?: string
          parent_name?: string | null
          parent_phone?: string | null
          roll_no?: number
          section_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "sections"
            referencedColumns: ["id"]
          },
        ]
      }
      support_requests: {
        Row: {
          created_at: string
          description: string
          grade: string
          id: string
          resolved_at: string | null
          section: string
          status: string
          student_name: string
        }
        Insert: {
          created_at?: string
          description: string
          grade: string
          id?: string
          resolved_at?: string | null
          section: string
          status?: string
          student_name: string
        }
        Update: {
          created_at?: string
          description?: string
          grade?: string
          id?: string
          resolved_at?: string | null
          section?: string
          status?: string
          student_name?: string
        }
        Relationships: []
      }
      teachers: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          phone: string | null
          subject: string | null
        }
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id?: string
          phone?: string | null
          subject?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          phone?: string | null
          subject?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      get_class_attendance_summary: {
        Args: {
          _from: string
          _grade: number
          _section_id: string
          _to: string
        }
        Returns: {
          absent_days: number
          admission_no: string
          attendance_percentage: number
          full_name: string
          leave_days: number
          present_days: number
          roll_no: number
          student_id: string
          total_days: number
        }[]
      }
      get_student_attendance: {
        Args: {
          _admission_no: string
          _dob: string
          _from?: string
          _to?: string
        }
        Returns: {
          absent_days: number
          attendance_date: string
          attendance_percentage: number
          full_name: string
          grade: number
          leave_days: number
          present_days: number
          section_name: string
          status: string
          student_id: string
          total_days: number
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      set_principal_password: { Args: { _pw: string }; Returns: undefined }
      verify_principal_password: { Args: { _pw: string }; Returns: boolean }
    }
    Enums: {
      app_role: "admin" | "user"
      notice_audience: "all" | "grade_11" | "grade_12"
      notice_category:
        | "exams"
        | "events"
        | "holidays"
        | "circulars"
        | "emergency"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      app_role: ["admin", "user"],
      notice_audience: ["all", "grade_11", "grade_12"],
      notice_category: [
        "exams",
        "events",
        "holidays",
        "circulars",
        "emergency",
      ],
    },
  },
} as const
