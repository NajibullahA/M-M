export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  public: {
    Tables: {
      categories: {
        Row: {
          created_at: string;
          id: string;
          is_active: boolean;
          location_id: string;
          name: string;
          sort_order: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          location_id: string;
          name: string;
          sort_order?: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          is_active?: boolean;
          location_id?: string;
          name?: string;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "categories_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      delivery_zones: {
        Row: {
          created_at: string;
          fee_cents: number;
          id: string;
          location_id: string;
          min_order_cents: number | null;
          postal_code: string;
        };
        Insert: {
          created_at?: string;
          fee_cents?: number;
          id?: string;
          location_id: string;
          min_order_cents?: number | null;
          postal_code: string;
        };
        Update: {
          created_at?: string;
          fee_cents?: number;
          id?: string;
          location_id?: string;
          min_order_cents?: number | null;
          postal_code?: string;
        };
        Relationships: [
          {
            foreignKeyName: "delivery_zones_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      location_opening_hours: {
        Row: {
          close_time: string;
          created_at: string;
          id: string;
          location_id: string;
          open_time: string;
          weekday: number;
        };
        Insert: {
          close_time: string;
          created_at?: string;
          id?: string;
          location_id: string;
          open_time: string;
          weekday: number;
        };
        Update: {
          close_time?: string;
          created_at?: string;
          id?: string;
          location_id?: string;
          open_time?: string;
          weekday?: number;
        };
        Relationships: [
          {
            foreignKeyName: "location_opening_hours_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      location_staff: {
        Row: {
          created_at: string;
          location_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          location_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          location_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "location_staff_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "location_staff_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      locations: {
        Row: {
          accepts_orders: boolean;
          address_line1: string;
          address_line2: string | null;
          archived_at: string | null;
          city: string;
          country_code: string;
          created_at: string;
          delivery_enabled: boolean;
          delivery_fee_cents: number;
          email: string | null;
          estimated_prep_minutes: number;
          id: string;
          is_active: boolean;
          min_order_cents: number;
          name: string;
          phone: string | null;
          pickup_enabled: boolean;
          postal_code: string;
          slug: string;
        };
        Insert: {
          accepts_orders?: boolean;
          address_line1: string;
          address_line2?: string | null;
          archived_at?: string | null;
          city: string;
          country_code?: string;
          created_at?: string;
          delivery_enabled?: boolean;
          delivery_fee_cents?: number;
          email?: string | null;
          estimated_prep_minutes?: number;
          id?: string;
          is_active?: boolean;
          min_order_cents?: number;
          name: string;
          phone?: string | null;
          pickup_enabled?: boolean;
          postal_code: string;
          slug: string;
        };
        Update: {
          accepts_orders?: boolean;
          address_line1?: string;
          address_line2?: string | null;
          archived_at?: string | null;
          city?: string;
          country_code?: string;
          created_at?: string;
          delivery_enabled?: boolean;
          delivery_fee_cents?: number;
          email?: string | null;
          estimated_prep_minutes?: number;
          id?: string;
          is_active?: boolean;
          min_order_cents?: number;
          name?: string;
          phone?: string | null;
          pickup_enabled?: boolean;
          postal_code?: string;
          slug?: string;
        };
        Relationships: [];
      };
      menu_items: {
        Row: {
          additives: string[];
          allergens: string[];
          category_id: string;
          created_at: string;
          description: string | null;
          id: string;
          image_url: string | null;
          is_available: boolean;
          location_id: string;
          name: string;
          price_cents: number;
          sort_order: number;
        };
        Insert: {
          additives?: string[];
          allergens?: string[];
          category_id: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_available?: boolean;
          location_id: string;
          name: string;
          price_cents: number;
          sort_order?: number;
        };
        Update: {
          additives?: string[];
          allergens?: string[];
          category_id?: string;
          created_at?: string;
          description?: string | null;
          id?: string;
          image_url?: string | null;
          is_available?: boolean;
          location_id?: string;
          name?: string;
          price_cents?: number;
          sort_order?: number;
        };
        Relationships: [
          {
            foreignKeyName: "menu_items_category_location_fkey";
            columns: ["category_id", "location_id"];
            isOneToOne: false;
            referencedRelation: "categories";
            referencedColumns: ["id", "location_id"];
          },
          {
            foreignKeyName: "menu_items_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      option_groups: {
        Row: {
          created_at: string;
          id: string;
          max_select: number;
          menu_item_id: string;
          min_select: number;
          name: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          max_select?: number;
          menu_item_id: string;
          min_select?: number;
          name: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          max_select?: number;
          menu_item_id?: string;
          min_select?: number;
          name?: string;
        };
        Relationships: [
          {
            foreignKeyName: "option_groups_menu_item_id_fkey";
            columns: ["menu_item_id"];
            isOneToOne: false;
            referencedRelation: "menu_items";
            referencedColumns: ["id"];
          },
        ];
      };
      options: {
        Row: {
          created_at: string;
          group_id: string;
          id: string;
          is_available: boolean;
          name: string;
          price_delta_cents: number;
        };
        Insert: {
          created_at?: string;
          group_id: string;
          id?: string;
          is_available?: boolean;
          name: string;
          price_delta_cents?: number;
        };
        Update: {
          created_at?: string;
          group_id?: string;
          id?: string;
          is_available?: boolean;
          name?: string;
          price_delta_cents?: number;
        };
        Relationships: [
          {
            foreignKeyName: "options_group_id_fkey";
            columns: ["group_id"];
            isOneToOne: false;
            referencedRelation: "option_groups";
            referencedColumns: ["id"];
          },
        ];
      };
      order_items: {
        Row: {
          created_at: string;
          id: string;
          line_total_cents: number;
          menu_item_id: string | null;
          name_snapshot: string;
          options_snapshot: Json;
          order_id: string;
          quantity: number;
          unit_price_cents_snapshot: number;
        };
        Insert: {
          created_at?: string;
          id?: string;
          line_total_cents: number;
          menu_item_id?: string | null;
          name_snapshot: string;
          options_snapshot?: Json;
          order_id: string;
          quantity: number;
          unit_price_cents_snapshot: number;
        };
        Update: {
          created_at?: string;
          id?: string;
          line_total_cents?: number;
          menu_item_id?: string | null;
          name_snapshot?: string;
          options_snapshot?: Json;
          order_id?: string;
          quantity?: number;
          unit_price_cents_snapshot?: number;
        };
        Relationships: [
          {
            foreignKeyName: "order_items_menu_item_id_fkey";
            columns: ["menu_item_id"];
            isOneToOne: false;
            referencedRelation: "menu_items";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "order_items_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      order_status_history: {
        Row: {
          changed_at: string;
          changed_by: string | null;
          created_at: string;
          id: string;
          order_id: string;
          status: Database["public"]["Enums"]["order_status"];
        };
        Insert: {
          changed_at?: string;
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          order_id: string;
          status: Database["public"]["Enums"]["order_status"];
        };
        Update: {
          changed_at?: string;
          changed_by?: string | null;
          created_at?: string;
          id?: string;
          order_id?: string;
          status?: Database["public"]["Enums"]["order_status"];
        };
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      orders: {
        Row: {
          created_at: string;
          delivery_address_line1: string | null;
          delivery_address_line2: string | null;
          delivery_city: string | null;
          delivery_fee_cents: number;
          delivery_postal_code: string | null;
          guest_email: string | null;
          guest_name: string | null;
          guest_phone: string | null;
          guest_token: string | null;
          id: string;
          location_id: string;
          notes: string | null;
          order_date: string;
          order_number: string;
          payment_status: Database["public"]["Enums"]["payment_status"];
          requested_time: string | null;
          status: Database["public"]["Enums"]["order_status"];
          subtotal_cents: number;
          total_cents: number;
          type: Database["public"]["Enums"]["order_type"];
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          delivery_address_line1?: string | null;
          delivery_address_line2?: string | null;
          delivery_city?: string | null;
          delivery_fee_cents?: number;
          delivery_postal_code?: string | null;
          guest_email?: string | null;
          guest_name?: string | null;
          guest_phone?: string | null;
          guest_token?: string | null;
          id?: string;
          location_id: string;
          notes?: string | null;
          order_date?: string;
          order_number?: string;
          payment_status?: Database["public"]["Enums"]["payment_status"];
          requested_time?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          subtotal_cents?: number;
          total_cents?: number;
          type: Database["public"]["Enums"]["order_type"];
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          delivery_address_line1?: string | null;
          delivery_address_line2?: string | null;
          delivery_city?: string | null;
          delivery_fee_cents?: number;
          delivery_postal_code?: string | null;
          guest_email?: string | null;
          guest_name?: string | null;
          guest_phone?: string | null;
          guest_token?: string | null;
          id?: string;
          location_id?: string;
          notes?: string | null;
          order_date?: string;
          order_number?: string;
          payment_status?: Database["public"]["Enums"]["payment_status"];
          requested_time?: string | null;
          status?: Database["public"]["Enums"]["order_status"];
          subtotal_cents?: number;
          total_cents?: number;
          type?: Database["public"]["Enums"]["order_type"];
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "orders_location_id_fkey";
            columns: ["location_id"];
            isOneToOne: false;
            referencedRelation: "locations";
            referencedColumns: ["id"];
          },
        ];
      };
      payments: {
        Row: {
          amount_cents: number;
          created_at: string;
          id: string;
          order_id: string;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_payment_id: string;
          raw: Json;
          status: Database["public"]["Enums"]["payment_record_status"];
        };
        Insert: {
          amount_cents: number;
          created_at?: string;
          id?: string;
          order_id: string;
          provider: Database["public"]["Enums"]["payment_provider"];
          provider_payment_id: string;
          raw?: Json;
          status?: Database["public"]["Enums"]["payment_record_status"];
        };
        Update: {
          amount_cents?: number;
          created_at?: string;
          id?: string;
          order_id?: string;
          provider?: Database["public"]["Enums"]["payment_provider"];
          provider_payment_id?: string;
          raw?: Json;
          status?: Database["public"]["Enums"]["payment_record_status"];
        };
        Relationships: [
          {
            foreignKeyName: "payments_order_id_fkey";
            columns: ["order_id"];
            isOneToOne: false;
            referencedRelation: "orders";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          phone: string | null;
          role: Database["public"]["Enums"]["user_role"];
        };
        Insert: {
          created_at?: string;
          full_name?: string | null;
          id: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
        };
        Update: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          phone?: string | null;
          role?: Database["public"]["Enums"]["user_role"];
        };
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { [_ in never]: never };
    Enums: {
      order_status:
        | "pending_payment"
        | "new"
        | "accepted"
        | "preparing"
        | "ready"
        | "out_for_delivery"
        | "completed"
        | "cancelled";
      order_type: "pickup" | "delivery";
      payment_provider: "stripe";
      payment_record_status: "pending" | "succeeded" | "failed" | "refunded";
      payment_status: "unpaid" | "paid" | "refunded" | "failed";
      user_role: "customer" | "manager" | "owner";
    };
    CompositeTypes: { [_ in never]: never };
  };
};

type PublicSchema = Database[Extract<keyof Database, "public">];

export type Tables<
  PublicTableNameOrOptions extends
    | keyof (PublicSchema["Tables"] & PublicSchema["Views"])
    | { schema: keyof Database },
  TableName extends (PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
        Database[PublicTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? (Database[PublicTableNameOrOptions["schema"]]["Tables"] &
      Database[PublicTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : PublicTableNameOrOptions extends keyof (PublicSchema["Tables"] &
        PublicSchema["Views"])
    ? (PublicSchema["Tables"] &
        PublicSchema["Views"])[PublicTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  PublicTableNameOrOptions extends
    keyof PublicSchema["Tables"] | { schema: keyof Database },
  TableName extends (PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  PublicTableNameOrOptions extends
    keyof PublicSchema["Tables"] | { schema: keyof Database },
  TableName extends (PublicTableNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = PublicTableNameOrOptions extends { schema: keyof Database }
  ? Database[PublicTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : PublicTableNameOrOptions extends keyof PublicSchema["Tables"]
    ? PublicSchema["Tables"][PublicTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  PublicEnumNameOrOptions extends
    keyof PublicSchema["Enums"] | { schema: keyof Database },
  EnumName extends (PublicEnumNameOrOptions extends { schema: keyof Database }
    ? keyof Database[PublicEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = PublicEnumNameOrOptions extends { schema: keyof Database }
  ? Database[PublicEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : PublicEnumNameOrOptions extends keyof PublicSchema["Enums"]
    ? PublicSchema["Enums"][PublicEnumNameOrOptions]
    : never;
