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
    PostgrestVersion: "12.2.3 (519615d)"
  }
  public: {
    Tables: {
      activity_logs: {
        Row: {
          created_at: string
          id: number
        }
        Insert: {
          created_at?: string
          id?: number
        }
        Update: {
          created_at?: string
          id?: number
        }
        Relationships: []
      }
      collection_items: {
        Row: {
          added_at: string
          collection_id: string | null
          first_air_date: string | null
          id: string
          media_id: number
          media_type: string
          name: string | null
          overview: string | null
          poster_path: string | null
          release_date: string | null
          sort_order: number
          title: string | null
          vote_average: number | null
        }
        Insert: {
          added_at?: string
          collection_id?: string | null
          first_air_date?: string | null
          id?: string
          media_id: number
          media_type: string
          name?: string | null
          overview?: string | null
          poster_path?: string | null
          release_date?: string | null
          sort_order?: number
          title?: string | null
          vote_average?: number | null
        }
        Update: {
          added_at?: string
          collection_id?: string | null
          first_air_date?: string | null
          id?: string
          media_id?: number
          media_type?: string
          name?: string | null
          overview?: string | null
          poster_path?: string | null
          release_date?: string | null
          sort_order?: number
          title?: string | null
          vote_average?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "collection_items_collection_id_fkey"
            columns: ["collection_id"]
            isOneToOne: false
            referencedRelation: "collections"
            referencedColumns: ["id"]
          },
        ]
      }
      collections: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_shared: boolean | null
          name: string
          user_id: string | null
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_shared?: boolean | null
          name: string
          user_id?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_shared?: boolean | null
          name?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "collections_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      favorites: {
        Row: {
          added_at: string
          id: string
          media_id: number
          media_type: string
          user_id: string | null
        }
        Insert: {
          added_at?: string
          id?: string
          media_id: number
          media_type: string
          user_id?: string | null
        }
        Update: {
          added_at?: string
          id?: string
          media_id?: number
          media_type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "favorites_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          collections_count: number | null
          created_at: string
          favorites_count: number | null
          id: string
          username: string | null
          watchlist_count: number | null
        }
        Insert: {
          avatar_url?: string | null
          collections_count?: number | null
          created_at?: string
          favorites_count?: number | null
          id: string
          username?: string | null
          watchlist_count?: number | null
        }
        Update: {
          avatar_url?: string | null
          collections_count?: number | null
          created_at?: string
          favorites_count?: number | null
          id?: string
          username?: string | null
          watchlist_count?: number | null
        }
        Relationships: []
      }
      watched_episodes: {
        Row: {
          created_at: string
          episode_number: number
          id: string
          season_number: number
          tv_id: number
          tv_name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          episode_number: number
          id?: string
          season_number: number
          tv_id: number
          tv_name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          episode_number?: number
          id?: string
          season_number?: number
          tv_id?: number
          tv_name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      watchlist: {
        Row: {
          added_at: string
          id: string
          media_id: number
          media_type: string
          user_id: string | null
        }
        Insert: {
          added_at?: string
          id?: string
          media_id: number
          media_type: string
          user_id?: string | null
        }
        Update: {
          added_at?: string
          id?: string
          media_id?: number
          media_type?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "watchlist_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      watch_history: {
        Row: {
          id: string
          user_id: string
          media_id: number
          media_type: string
          title: string
          poster_path: string | null
          backdrop_path: string | null
          rating: number | null
          release_year: string | null
          progress_percent: number | null
          last_watched_at: string
          season_number: number | null
          episode_number: number | null
          episode_name: string | null
        }
        Insert: {
          id?: string
          user_id: string
          media_id: number
          media_type: string
          title: string
          poster_path?: string | null
          backdrop_path?: string | null
          rating?: number | null
          release_year?: string | null
          progress_percent?: number | null
          last_watched_at?: string
          season_number?: number | null
          episode_number?: number | null
          episode_name?: string | null
        }
        Update: {
          id?: string
          user_id?: string
          media_id?: number
          media_type?: string
          title?: string
          poster_path?: string | null
          backdrop_path?: string | null
          rating?: number | null
          release_year?: string | null
          progress_percent?: number | null
          last_watched_at?: string
          season_number?: number | null
          episode_number?: number | null
          episode_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "watch_history_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          }
        ]
      }
      admin_users: {
        Row: {
          user_id: string
          role: string
          created_at: string
        }
        Insert: {
          user_id: string
          role?: string
          created_at?: string
        }
        Update: {
          user_id?: string
          role?: string
          created_at?: string
        }
        Relationships: []
      }
      page_sections: {
        Row: {
          id: string
          page_key: string
          slug: string
          title: string
          subtitle: string | null
          badge_text: string | null
          icon: string
          accent_color: string
          layout_type: string
          source_type: string
          source_config: Json
          sort_order: number
          is_active: boolean
          show_view_all: boolean
          visible_on: string
          schedule_start: string | null
          schedule_end: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          page_key: string
          slug: string
          title: string
          subtitle?: string | null
          badge_text?: string | null
          icon?: string
          accent_color?: string
          layout_type?: string
          source_type?: string
          source_config?: Json
          sort_order?: number
          is_active?: boolean
          show_view_all?: boolean
          visible_on?: string
          schedule_start?: string | null
          schedule_end?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          page_key?: string
          slug?: string
          title?: string
          subtitle?: string | null
          badge_text?: string | null
          icon?: string
          accent_color?: string
          layout_type?: string
          source_type?: string
          source_config?: Json
          sort_order?: number
          is_active?: boolean
          show_view_all?: boolean
          visible_on?: string
          schedule_start?: string | null
          schedule_end?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      page_section_items: {
        Row: {
          id: string
          section_id: string
          media_id: number
          media_type: string
          title: string
          poster_path: string | null
          backdrop_path: string | null
          overview: string | null
          release_date: string | null
          vote_average: number | null
          custom_tagline: string | null
          custom_badge: string | null
          sort_order: number
          created_at: string
        }
        Insert: {
          id?: string
          section_id: string
          media_id: number
          media_type: string
          title: string
          poster_path?: string | null
          backdrop_path?: string | null
          overview?: string | null
          release_date?: string | null
          vote_average?: number | null
          custom_tagline?: string | null
          custom_badge?: string | null
          sort_order?: number
          created_at?: string
        }
        Update: {
          id?: string
          section_id?: string
          media_id?: number
          media_type?: string
          title?: string
          poster_path?: string | null
          backdrop_path?: string | null
          overview?: string | null
          release_date?: string | null
          vote_average?: number | null
          custom_tagline?: string | null
          custom_badge?: string | null
          sort_order?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "page_section_items_section_id_fkey"
            columns: ["section_id"]
            isOneToOne: false
            referencedRelation: "page_sections"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: {
        Args: Record<PropertyKey, never>
        Returns: boolean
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
    Enums: {},
  },
} as const
