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
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string
          id: string
          is_active: boolean
          location_id: string
          name: string
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_active?: boolean
          location_id: string
          name: string
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          is_active?: boolean
          location_id?: string
          name?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "categories_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      delivery_zones: {
        Row: {
          created_at: string
          fee_cents: number
          id: string
          location_id: string
          min_order_cents: number | null
          postal_code: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          fee_cents?: number
          id?: string
          location_id: string
          min_order_cents?: number | null
          postal_code: string
        }
        Update: {
          created_at?: string
          fee_cents?: number
          id?: string
          location_id?: string
          min_order_cents?: number | null
          postal_code?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_zones_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      location_opening_hours: {
        Row: {
          close_time: string
          created_at: string
          id: string
          location_id: string
          open_time: string
          weekday: number
        }
        ComputedFields: never
        Insert: {
          close_time: string
          created_at?: string
          id?: string
          location_id: string
          open_time: string
          weekday: number
        }
        Update: {
          close_time?: string
          created_at?: string
          id?: string
          location_id?: string
          open_time?: string
          weekday?: number
        }
        Relationships: [
          {
            foreignKeyName: "location_opening_hours_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      location_staff: {
        Row: {
          created_at: string
          location_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          location_id: string
          user_id: string
        }
        Update: {
          created_at?: string
          location_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "location_staff_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "location_staff_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      locations: {
        Row: {
          accepts_orders: boolean
          address_line1: string
          address_line2: string | null
          archived_at: string | null
          city: string
          country_code: string
          created_at: string
          delivery_enabled: boolean
          delivery_fee_cents: number
          email: string | null
          estimated_prep_minutes: number
          halal: boolean
          id: string
          is_active: boolean
          min_order_cents: number
          name: string
          phone: string | null
          pickup_enabled: boolean
          postal_code: string
          slug: string
        }
        ComputedFields: never
        Insert: {
          accepts_orders?: boolean
          address_line1: string
          address_line2?: string | null
          archived_at?: string | null
          city: string
          country_code?: string
          created_at?: string
          delivery_enabled?: boolean
          delivery_fee_cents?: number
          email?: string | null
          estimated_prep_minutes?: number
          halal?: boolean
          id?: string
          is_active?: boolean
          min_order_cents?: number
          name: string
          phone?: string | null
          pickup_enabled?: boolean
          postal_code: string
          slug: string
        }
        Update: {
          accepts_orders?: boolean
          address_line1?: string
          address_line2?: string | null
          archived_at?: string | null
          city?: string
          country_code?: string
          created_at?: string
          delivery_enabled?: boolean
          delivery_fee_cents?: number
          email?: string | null
          estimated_prep_minutes?: number
          halal?: boolean
          id?: string
          is_active?: boolean
          min_order_cents?: number
          name?: string
          phone?: string | null
          pickup_enabled?: boolean
          postal_code?: string
          slug?: string
        }
        Relationships: []
      }
      menu_items: {
        Row: {
          additives: string[]
          allergens: string[] | null
          category_id: string
          created_at: string
          deposit_cents: number
          description: string | null
          id: string
          image_url: string | null
          is_available: boolean
          item_number: string | null
          location_id: string
          name: string
          price_cents: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          additives?: string[]
          allergens?: string[] | null
          category_id: string
          created_at?: string
          deposit_cents?: number
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          item_number?: string | null
          location_id: string
          name: string
          price_cents: number
          sort_order?: number
        }
        Update: {
          additives?: string[]
          allergens?: string[] | null
          category_id?: string
          created_at?: string
          deposit_cents?: number
          description?: string | null
          id?: string
          image_url?: string | null
          is_available?: boolean
          item_number?: string | null
          location_id?: string
          name?: string
          price_cents?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_location_fkey"
            columns: ["category_id", "location_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id", "location_id"]
          },
          {
            foreignKeyName: "menu_items_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      option_groups: {
        Row: {
          created_at: string
          id: string
          max_select: number
          menu_item_id: string
          min_select: number
          name: string
          required_if_option_id: string | null
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          max_select?: number
          menu_item_id: string
          min_select?: number
          name: string
          required_if_option_id?: string | null
          sort_order?: number
        }
        Update: {
          created_at?: string
          id?: string
          max_select?: number
          menu_item_id?: string
          min_select?: number
          name?: string
          required_if_option_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "option_groups_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "option_groups_required_if_option_id_fkey"
            columns: ["required_if_option_id"]
            isOneToOne: false
            referencedRelation: "options"
            referencedColumns: ["id"]
          },
        ]
      }
      options: {
        Row: {
          created_at: string
          deposit_cents: number
          group_id: string
          id: string
          is_available: boolean
          is_default: boolean
          name: string
          price_delta_cents: number
          sort_order: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          deposit_cents?: number
          group_id: string
          id?: string
          is_available?: boolean
          is_default?: boolean
          name: string
          price_delta_cents?: number
          sort_order?: number
        }
        Update: {
          created_at?: string
          deposit_cents?: number
          group_id?: string
          id?: string
          is_available?: boolean
          is_default?: boolean
          name?: string
          price_delta_cents?: number
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "option_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      order_email_outbox: {
        Row: {
          attempts: number
          available_at: string
          created_at: string
          event: Database["public"]["Enums"]["order_email_event"]
          id: string
          last_error: string | null
          locked_at: string | null
          order_id: string
          recipient_email: string
          recipient_kind: Database["public"]["Enums"]["email_recipient_kind"]
          resend_email_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["email_delivery_status"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          available_at?: string
          created_at?: string
          event: Database["public"]["Enums"]["order_email_event"]
          id?: string
          last_error?: string | null
          locked_at?: string | null
          order_id: string
          recipient_email: string
          recipient_kind: Database["public"]["Enums"]["email_recipient_kind"]
          resend_email_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_delivery_status"]
          updated_at?: string
        }
        Update: {
          attempts?: number
          available_at?: string
          created_at?: string
          event?: Database["public"]["Enums"]["order_email_event"]
          id?: string
          last_error?: string | null
          locked_at?: string | null
          order_id?: string
          recipient_email?: string
          recipient_kind?: Database["public"]["Enums"]["email_recipient_kind"]
          resend_email_id?: string | null
          sent_at?: string | null
          status?: Database["public"]["Enums"]["email_delivery_status"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_email_outbox_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          item_number_snapshot: string | null
          line_deposit_cents: number
          line_total_cents: number
          menu_item_id: string | null
          name_snapshot: string
          note: string | null
          options_snapshot: NonNullable<Json>
          order_id: string
          quantity: number
          unit_deposit_cents_snapshot: number
          unit_price_cents_snapshot: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          item_number_snapshot?: string | null
          line_deposit_cents?: number
          line_total_cents: number
          menu_item_id?: string | null
          name_snapshot: string
          note?: string | null
          options_snapshot?: NonNullable<Json>
          order_id: string
          quantity: number
          unit_deposit_cents_snapshot?: number
          unit_price_cents_snapshot: number
        }
        Update: {
          created_at?: string
          id?: string
          item_number_snapshot?: string | null
          line_deposit_cents?: number
          line_total_cents?: number
          menu_item_id?: string | null
          name_snapshot?: string
          note?: string | null
          options_snapshot?: NonNullable<Json>
          order_id?: string
          quantity?: number
          unit_deposit_cents_snapshot?: number
          unit_price_cents_snapshot?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_at: string
          changed_by: string | null
          created_at: string
          id: string
          order_id: string
          reason: string | null
          status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          changed_at?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          order_id: string
          reason?: string | null
          status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          changed_at?: string
          changed_by?: string | null
          created_at?: string
          id?: string
          order_id?: string
          reason?: string | null
          status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          anonymized_at: string | null
          cancellation_reason: string | null
          created_at: string
          delivery_address_line1: string | null
          delivery_address_line2: string | null
          delivery_city: string | null
          delivery_fee_cents: number
          delivery_postal_code: string | null
          deposit_cents: number
          guest_email: string | null
          guest_name: string | null
          guest_phone: string | null
          guest_token: string | null
          id: string
          idempotency_key: string | null
          location_id: string
          notes: string | null
          order_date: string
          order_number: string
          payment_status: Database["public"]["Enums"]["payment_status"]
          requested_time: string | null
          status: Database["public"]["Enums"]["order_status"]
          status_changed_by: string | null
          subtotal_cents: number
          total_cents: number
          type: Database["public"]["Enums"]["order_type"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          anonymized_at?: string | null
          cancellation_reason?: string | null
          created_at?: string
          delivery_address_line1?: string | null
          delivery_address_line2?: string | null
          delivery_city?: string | null
          delivery_fee_cents?: number
          delivery_postal_code?: string | null
          deposit_cents?: number
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          guest_token?: string | null
          id?: string
          idempotency_key?: string | null
          location_id: string
          notes?: string | null
          order_date?: string
          order_number?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          requested_time?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          status_changed_by?: string | null
          subtotal_cents?: number
          total_cents?: number
          type: Database["public"]["Enums"]["order_type"]
          user_id?: string | null
        }
        Update: {
          anonymized_at?: string | null
          cancellation_reason?: string | null
          created_at?: string
          delivery_address_line1?: string | null
          delivery_address_line2?: string | null
          delivery_city?: string | null
          delivery_fee_cents?: number
          delivery_postal_code?: string | null
          deposit_cents?: number
          guest_email?: string | null
          guest_name?: string | null
          guest_phone?: string | null
          guest_token?: string | null
          id?: string
          idempotency_key?: string | null
          location_id?: string
          notes?: string | null
          order_date?: string
          order_number?: string
          payment_status?: Database["public"]["Enums"]["payment_status"]
          requested_time?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          status_changed_by?: string | null
          subtotal_cents?: number
          total_cents?: number
          type?: Database["public"]["Enums"]["order_type"]
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "locations"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount_cents: number
          created_at: string
          id: string
          order_id: string
          provider: Database["public"]["Enums"]["payment_provider"]
          provider_payment_id: string
          raw: NonNullable<Json>
          status: Database["public"]["Enums"]["payment_record_status"]
        }
        ComputedFields: never
        Insert: {
          amount_cents: number
          created_at?: string
          id?: string
          order_id: string
          provider: Database["public"]["Enums"]["payment_provider"]
          provider_payment_id: string
          raw?: NonNullable<Json>
          status?: Database["public"]["Enums"]["payment_record_status"]
        }
        Update: {
          amount_cents?: number
          created_at?: string
          id?: string
          order_id?: string
          provider?: Database["public"]["Enums"]["payment_provider"]
          provider_payment_id?: string
          raw?: NonNullable<Json>
          status?: Database["public"]["Enums"]["payment_record_status"]
        }
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      privacy_requests: {
        Row: {
          completed_at: string | null
          created_at: string
          email_hash: string
          id: string
          status: Database["public"]["Enums"]["privacy_request_status"]
          type: Database["public"]["Enums"]["privacy_request_type"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          email_hash: string
          id?: string
          status?: Database["public"]["Enums"]["privacy_request_status"]
          type: Database["public"]["Enums"]["privacy_request_type"]
          user_id?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          email_hash?: string
          id?: string
          status?: Database["public"]["Enums"]["privacy_request_status"]
          type?: Database["public"]["Enums"]["privacy_request_type"]
          user_id?: string | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          role: Database["public"]["Enums"]["user_role"]
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Update: {
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          role?: Database["public"]["Enums"]["user_role"]
        }
        Relationships: []
      }
      saved_delivery_addresses: {
        Row: {
          address_line1: string
          address_line2: string | null
          city: string
          created_at: string
          full_name: string
          id: string
          is_default: boolean
          label: string
          postal_code: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          address_line1: string
          address_line2?: string | null
          city: string
          created_at?: string
          full_name: string
          id?: string
          is_default?: boolean
          label: string
          postal_code: string
          updated_at?: string
          user_id: string
        }
        Update: {
          address_line1?: string
          address_line2?: string | null
          city?: string
          created_at?: string
          full_name?: string
          id?: string
          is_default?: boolean
          label?: string
          postal_code?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      claim_order_email_outbox: {
        Args: { p_limit?: number; p_order_id?: string }
        Returns: {
          attempts: number
          available_at: string
          created_at: string
          event: Database["public"]["Enums"]["order_email_event"]
          id: string
          last_error: string | null
          locked_at: string | null
          order_id: string
          recipient_email: string
          recipient_kind: Database["public"]["Enums"]["email_recipient_kind"]
          resend_email_id: string | null
          sent_at: string | null
          status: Database["public"]["Enums"]["email_delivery_status"]
          updated_at: string
        }[]
        SetofOptions: {
          from: "*"
          to: "order_email_outbox"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      count_linkable_guest_orders: {
        Args: { p_user_id: string }
        Returns: number
      }
      delete_account_data: {
        Args: { p_email_hash: string; p_user_id: string }
        Returns: undefined
      }
      link_confirmed_guest_orders: {
        Args: { p_user_id: string }
        Returns: number
      }
    }
    Enums: {
      email_delivery_status: "pending" | "processing" | "sent" | "failed"
      email_recipient_kind: "customer" | "branch"
      order_email_event:
        | "order_received"
        | "ready"
        | "out_for_delivery"
        | "cancelled"
      order_status:
        | "pending_payment"
        | "new"
        | "accepted"
        | "preparing"
        | "ready"
        | "out_for_delivery"
        | "completed"
        | "cancelled"
      order_type: "pickup" | "delivery"
      payment_provider: "stripe"
      payment_record_status: "pending" | "succeeded" | "failed" | "refunded"
      payment_status: "unpaid" | "paid" | "refunded" | "failed"
      privacy_request_status: "pending" | "completed" | "failed"
      privacy_request_type: "export" | "deletion"
      user_role: "customer" | "manager" | "owner"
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
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      email_delivery_status: ["pending", "processing", "sent", "failed"],
      email_recipient_kind: ["customer", "branch"],
      order_email_event: [
        "order_received",
        "ready",
        "out_for_delivery",
        "cancelled",
      ],
      order_status: [
        "pending_payment",
        "new",
        "accepted",
        "preparing",
        "ready",
        "out_for_delivery",
        "completed",
        "cancelled",
      ],
      order_type: ["pickup", "delivery"],
      payment_provider: ["stripe"],
      payment_record_status: ["pending", "succeeded", "failed", "refunded"],
      payment_status: ["unpaid", "paid", "refunded", "failed"],
      privacy_request_status: ["pending", "completed", "failed"],
      privacy_request_type: ["export", "deletion"],
      user_role: ["customer", "manager", "owner"],
    },
  },
} as const
