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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      branches: {
        Row: {
          address: string | null
          created_at: string
          hours: string
          id: string
          image_url: string | null
          is_open: boolean
          lat: number | null
          lng: number | null
          name: string
          phone: string | null
          restaurant_id: string
          slug: string | null
          sort: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          created_at?: string
          hours?: string
          id?: string
          image_url?: string | null
          is_open?: boolean
          lat?: number | null
          lng?: number | null
          name: string
          phone?: string | null
          restaurant_id: string
          slug?: string | null
          sort?: number
        }
        Update: {
          address?: string | null
          created_at?: string
          hours?: string
          id?: string
          image_url?: string | null
          is_open?: boolean
          lat?: number | null
          lng?: number | null
          name?: string
          phone?: string | null
          restaurant_id?: string
          slug?: string | null
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "branches_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_addresses: {
        Row: {
          created_at: string
          icon: string
          id: string
          is_default: boolean
          label: string
          line: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          icon?: string
          id?: string
          is_default?: boolean
          label: string
          line: string
          user_id?: string
        }
        Update: {
          created_at?: string
          icon?: string
          id?: string
          is_default?: boolean
          label?: string
          line?: string
          user_id?: string
        }
        Relationships: []
      }
      dining_tables: {
        Row: {
          area: string
          branch_id: string
          floor_id: string | null
          id: string
          is_active: boolean
          is_booth: boolean
          number: number
          pos_x: number | null
          pos_z: number | null
          qr_token: string
          restaurant_id: string
          rotation: number
          seats: number
        }
        ComputedFields: never
        Insert: {
          area?: string
          branch_id: string
          floor_id?: string | null
          id?: string
          is_active?: boolean
          is_booth?: boolean
          number: number
          pos_x?: number | null
          pos_z?: number | null
          qr_token?: string
          restaurant_id: string
          rotation?: number
          seats?: number
        }
        Update: {
          area?: string
          branch_id?: string
          floor_id?: string | null
          id?: string
          is_active?: boolean
          is_booth?: boolean
          number?: number
          pos_x?: number | null
          pos_z?: number | null
          qr_token?: string
          restaurant_id?: string
          rotation?: number
          seats?: number
        }
        Relationships: [
          {
            foreignKeyName: "dining_tables_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dining_tables_floor_id_fkey"
            columns: ["floor_id"]
            isOneToOne: false
            referencedRelation: "floors"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dining_tables_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      discount_codes: {
        Row: {
          code: string
          id: string
          is_active: boolean
          percent: number
          restaurant_id: string
          valid_until: string | null
        }
        ComputedFields: never
        Insert: {
          code: string
          id?: string
          is_active?: boolean
          percent: number
          restaurant_id: string
          valid_until?: string | null
        }
        Update: {
          code?: string
          id?: string
          is_active?: boolean
          percent?: number
          restaurant_id?: string
          valid_until?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "discount_codes_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      event_packages: {
        Row: {
          body: string
          id: string
          image_url: string
          is_published: boolean
          restaurant_id: string
          sort: number
          title: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          id?: string
          image_url: string
          is_published?: boolean
          restaurant_id: string
          sort?: number
          title: string
        }
        Update: {
          body?: string
          id?: string
          image_url?: string
          is_published?: boolean
          restaurant_id?: string
          sort?: number
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "event_packages_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      floors: {
        Row: {
          branch_id: string
          description: string
          id: string
          layout_key: string
          level: number
          name: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          description?: string
          id?: string
          layout_key?: string
          level: number
          name: string
          restaurant_id: string
        }
        Update: {
          branch_id?: string
          description?: string
          id?: string
          layout_key?: string
          level?: number
          name?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "floors_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "floors_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      guest_messages: {
        Row: {
          branch_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          is_handled: boolean
          kind: Database["public"]["Enums"]["message_kind"]
          message: string
          name: string
          phone: string
          reference: string | null
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          is_handled?: boolean
          kind: Database["public"]["Enums"]["message_kind"]
          message?: string
          name?: string
          phone: string
          reference?: string | null
          restaurant_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          is_handled?: boolean
          kind?: Database["public"]["Enums"]["message_kind"]
          message?: string
          name?: string
          phone?: string
          reference?: string | null
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "guest_messages_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "guest_messages_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      hero_slides: {
        Row: {
          body: string
          eyebrow: string
          id: string
          image_mobile_url: string
          image_url: string
          is_published: boolean
          primary_href: string
          primary_label: string
          restaurant_id: string
          secondary_href: string | null
          secondary_label: string | null
          secondary_live: boolean
          sort: number
          tab: string
          title: string
          title_italic: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          eyebrow?: string
          id?: string
          image_mobile_url: string
          image_url: string
          is_published?: boolean
          primary_href: string
          primary_label: string
          restaurant_id: string
          secondary_href?: string | null
          secondary_label?: string | null
          secondary_live?: boolean
          sort?: number
          tab: string
          title: string
          title_italic?: string
        }
        Update: {
          body?: string
          eyebrow?: string
          id?: string
          image_mobile_url?: string
          image_url?: string
          is_published?: boolean
          primary_href?: string
          primary_label?: string
          restaurant_id?: string
          secondary_href?: string | null
          secondary_label?: string | null
          secondary_live?: boolean
          sort?: number
          tab?: string
          title?: string
          title_italic?: string
        }
        Relationships: [
          {
            foreignKeyName: "hero_slides_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      item_option_groups: {
        Row: {
          id: string
          is_required: boolean
          menu_item_id: string
          name: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          is_required?: boolean
          menu_item_id: string
          name: string
          sort?: number
        }
        Update: {
          id?: string
          is_required?: boolean
          menu_item_id?: string
          name?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_option_groups_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
        ]
      }
      item_options: {
        Row: {
          detail: string
          group_id: string
          id: string
          name: string
          price_change: number
          sort: number
        }
        ComputedFields: never
        Insert: {
          detail?: string
          group_id: string
          id?: string
          name: string
          price_change?: number
          sort?: number
        }
        Update: {
          detail?: string
          group_id?: string
          id?: string
          name?: string
          price_change?: number
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "item_options_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "item_option_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      meal_ratings: {
        Row: {
          comment: string
          created_at: string
          menu_item_id: string | null
          order_item_id: string
          restaurant_id: string
          stars: number
        }
        ComputedFields: never
        Insert: {
          comment?: string
          created_at?: string
          menu_item_id?: string | null
          order_item_id: string
          restaurant_id: string
          stars: number
        }
        Update: {
          comment?: string
          created_at?: string
          menu_item_id?: string | null
          order_item_id?: string
          restaurant_id?: string
          stars?: number
        }
        Relationships: [
          {
            foreignKeyName: "meal_ratings_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_ratings_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: true
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "meal_ratings_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_categories: {
        Row: {
          id: string
          image_url: string | null
          name: string
          restaurant_id: string
          sort: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          image_url?: string | null
          name: string
          restaurant_id: string
          sort?: number
        }
        Update: {
          id?: string
          image_url?: string | null
          name?: string
          restaurant_id?: string
          sort?: number
        }
        Relationships: [
          {
            foreignKeyName: "menu_categories_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      menu_items: {
        Row: {
          back_at: string | null
          category_id: string
          description: string
          id: string
          image_url: string | null
          is_available: boolean
          is_popular: boolean
          is_signature: boolean
          is_spicy: boolean
          is_vegetarian: boolean
          large_image_url: string | null
          name: string
          prep_minutes: number
          price: number
          rating_avg: number
          rating_count: number
          restaurant_id: string
          short_description: string
          slug: string | null
          sort: number
          tall_image_url: string | null
        }
        ComputedFields: never
        Insert: {
          back_at?: string | null
          category_id: string
          description?: string
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          is_signature?: boolean
          is_spicy?: boolean
          is_vegetarian?: boolean
          large_image_url?: string | null
          name: string
          prep_minutes?: number
          price: number
          rating_avg?: number
          rating_count?: number
          restaurant_id: string
          short_description?: string
          slug?: string | null
          sort?: number
          tall_image_url?: string | null
        }
        Update: {
          back_at?: string | null
          category_id?: string
          description?: string
          id?: string
          image_url?: string | null
          is_available?: boolean
          is_popular?: boolean
          is_signature?: boolean
          is_spicy?: boolean
          is_vegetarian?: boolean
          large_image_url?: string | null
          name?: string
          prep_minutes?: number
          price?: number
          rating_avg?: number
          rating_count?: number
          restaurant_id?: string
          short_description?: string
          slug?: string | null
          sort?: number
          tall_image_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "menu_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "menu_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      online_payments: {
        Row: {
          amount: number
          created_at: string
          finished_at: string | null
          id: string
          method: Database["public"]["Enums"]["web_payment"]
          order_id: string
          provider: string
          provider_ref: string | null
          restaurant_id: string
          status: Database["public"]["Enums"]["web_payment_status"]
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          finished_at?: string | null
          id?: string
          method: Database["public"]["Enums"]["web_payment"]
          order_id: string
          provider?: string
          provider_ref?: string | null
          restaurant_id: string
          status?: Database["public"]["Enums"]["web_payment_status"]
        }
        Update: {
          amount?: number
          created_at?: string
          finished_at?: string | null
          id?: string
          method?: Database["public"]["Enums"]["web_payment"]
          order_id?: string
          provider?: string
          provider_ref?: string | null
          restaurant_id?: string
          status?: Database["public"]["Enums"]["web_payment_status"]
        }
        Relationships: [
          {
            foreignKeyName: "online_payments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "online_payments_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_events: {
        Row: {
          at: string
          changed_by: string | null
          id: number
          order_id: string
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        ComputedFields: never
        Insert: {
          at?: string
          changed_by?: string | null
          id?: never
          order_id: string
          restaurant_id: string
          status: Database["public"]["Enums"]["order_status"]
        }
        Update: {
          at?: string
          changed_by?: string | null
          id?: never
          order_id?: string
          restaurant_id?: string
          status?: Database["public"]["Enums"]["order_status"]
        }
        Relationships: [
          {
            foreignKeyName: "order_events_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_events_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          id: string
          line_total: number | null
          menu_item_id: string | null
          name: string
          options: string
          order_id: string
          quantity: number
          restaurant_id: string
          unit_price: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          line_total?: never
          menu_item_id?: string | null
          name: string
          options?: string
          order_id: string
          quantity: number
          restaurant_id: string
          unit_price: number
        }
        Update: {
          id?: string
          line_total?: never
          menu_item_id?: string | null
          name?: string
          options?: string
          order_id?: string
          quantity?: number
          restaurant_id?: string
          unit_price?: number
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
          {
            foreignKeyName: "order_items_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string | null
          branch_id: string
          channel: Database["public"]["Enums"]["booking_channel"]
          customer_email: string | null
          customer_id: string | null
          customer_name: string | null
          customer_phone: string | null
          delivery_fee: number
          discount: number
          discount_code: string | null
          dishes_total: number
          dropoff_lat: number | null
          dropoff_lng: number | null
          estimated_minutes: number
          id: string
          note: string
          order_no: number
          payment: Database["public"]["Enums"]["web_payment"] | null
          payment_status: Database["public"]["Enums"]["web_payment_status"]
          placed_at: string
          request_id: string
          restaurant_id: string
          rider_id: string | null
          rider_name: string | null
          rider_note: string | null
          rider_phone: string | null
          scheduled_for: string | null
          service: Database["public"]["Enums"]["service_mode"]
          session_id: string | null
          status: Database["public"]["Enums"]["order_status"]
          table_no: number | null
          tax: number
          total: number
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          branch_id: string
          channel?: Database["public"]["Enums"]["booking_channel"]
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_fee?: number
          discount?: number
          discount_code?: string | null
          dishes_total?: number
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          estimated_minutes?: number
          id?: string
          note?: string
          order_no?: never
          payment?: Database["public"]["Enums"]["web_payment"] | null
          payment_status?: Database["public"]["Enums"]["web_payment_status"]
          placed_at?: string
          request_id: string
          restaurant_id: string
          rider_id?: string | null
          rider_name?: string | null
          rider_note?: string | null
          rider_phone?: string | null
          scheduled_for?: string | null
          service?: Database["public"]["Enums"]["service_mode"]
          session_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          table_no?: number | null
          tax?: number
          total?: number
        }
        Update: {
          address?: string | null
          branch_id?: string
          channel?: Database["public"]["Enums"]["booking_channel"]
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string | null
          customer_phone?: string | null
          delivery_fee?: number
          discount?: number
          discount_code?: string | null
          dishes_total?: number
          dropoff_lat?: number | null
          dropoff_lng?: number | null
          estimated_minutes?: number
          id?: string
          note?: string
          order_no?: never
          payment?: Database["public"]["Enums"]["web_payment"] | null
          payment_status?: Database["public"]["Enums"]["web_payment_status"]
          placed_at?: string
          request_id?: string
          restaurant_id?: string
          rider_id?: string | null
          rider_name?: string | null
          rider_note?: string | null
          rider_phone?: string | null
          scheduled_for?: string | null
          service?: Database["public"]["Enums"]["service_mode"]
          session_id?: string | null
          status?: Database["public"]["Enums"]["order_status"]
          table_no?: number | null
          tax?: number
          total?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "table_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      payments: {
        Row: {
          amount: number
          id: string
          method: Database["public"]["Enums"]["payment_method"]
          paid_at: string
          restaurant_id: string
          session_id: string
          taken_by: string | null
        }
        ComputedFields: never
        Insert: {
          amount: number
          id?: string
          method: Database["public"]["Enums"]["payment_method"]
          paid_at?: string
          restaurant_id: string
          session_id: string
          taken_by?: string | null
        }
        Update: {
          amount?: number
          id?: string
          method?: Database["public"]["Enums"]["payment_method"]
          paid_at?: string
          restaurant_id?: string
          session_id?: string
          taken_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "payments_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "table_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          full_name: string
          id: string
          phone: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          full_name?: string
          id: string
          phone?: string
        }
        Update: {
          created_at?: string
          full_name?: string
          id?: string
          phone?: string
        }
        Relationships: []
      }
      reservations: {
        Row: {
          booking_no: number
          branch_id: string
          channel: Database["public"]["Enums"]["booking_channel"]
          created_at: string
          customer_id: string | null
          ends_at: string
          guest_email: string | null
          guest_name: string
          guest_phone: string
          hold_minutes: number
          id: string
          notes: string | null
          occasion: string | null
          party_size: number
          restaurant_id: string
          starts_at: string
          status: Database["public"]["Enums"]["reservation_status"]
          table_id: string
        }
        ComputedFields: never
        Insert: {
          booking_no?: never
          branch_id: string
          channel?: Database["public"]["Enums"]["booking_channel"]
          created_at?: string
          customer_id?: string | null
          ends_at: string
          guest_email?: string | null
          guest_name: string
          guest_phone: string
          hold_minutes?: number
          id?: string
          notes?: string | null
          occasion?: string | null
          party_size: number
          restaurant_id: string
          starts_at: string
          status?: Database["public"]["Enums"]["reservation_status"]
          table_id: string
        }
        Update: {
          booking_no?: never
          branch_id?: string
          channel?: Database["public"]["Enums"]["booking_channel"]
          created_at?: string
          customer_id?: string | null
          ends_at?: string
          guest_email?: string | null
          guest_name?: string
          guest_phone?: string
          hold_minutes?: number
          id?: string
          notes?: string | null
          occasion?: string | null
          party_size?: number
          restaurant_id?: string
          starts_at?: string
          status?: Database["public"]["Enums"]["reservation_status"]
          table_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reservations_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reservations_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "dining_tables"
            referencedColumns: ["id"]
          },
        ]
      }
      restaurants: {
        Row: {
          created_at: string
          currency: string
          delivery_fee: number
          id: string
          is_active: boolean
          name: string
          payments_test_mode: boolean
          slug: string
          tax_rate: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          delivery_fee?: number
          id?: string
          is_active?: boolean
          name: string
          payments_test_mode?: boolean
          slug: string
          tax_rate?: number
        }
        Update: {
          created_at?: string
          currency?: string
          delivery_fee?: number
          id?: string
          is_active?: boolean
          name?: string
          payments_test_mode?: boolean
          slug?: string
          tax_rate?: number
        }
        Relationships: []
      }
      reviews: {
        Row: {
          author: string
          created_at: string
          id: string
          is_featured: boolean
          is_published: boolean
          quote: string
          restaurant_id: string
        }
        ComputedFields: never
        Insert: {
          author: string
          created_at?: string
          id?: string
          is_featured?: boolean
          is_published?: boolean
          quote: string
          restaurant_id: string
        }
        Update: {
          author?: string
          created_at?: string
          id?: string
          is_featured?: boolean
          is_published?: boolean
          quote?: string
          restaurant_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      rider_positions: {
        Row: {
          accuracy: number | null
          heading: number | null
          lat: number
          lng: number
          order_id: string
          restaurant_id: string
          rider_id: string
          speed: number | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          accuracy?: number | null
          heading?: number | null
          lat: number
          lng: number
          order_id: string
          restaurant_id: string
          rider_id: string
          speed?: number | null
          updated_at?: string
        }
        Update: {
          accuracy?: number | null
          heading?: number | null
          lat?: number
          lng?: number
          order_id?: string
          restaurant_id?: string
          rider_id?: string
          speed?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rider_positions_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "rider_positions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      service_requests: {
        Row: {
          created_at: string
          id: string
          is_done: boolean
          kind: Database["public"]["Enums"]["service_kind"]
          restaurant_id: string
          session_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_done?: boolean
          kind: Database["public"]["Enums"]["service_kind"]
          restaurant_id: string
          session_id: string
        }
        Update: {
          created_at?: string
          id?: string
          is_done?: boolean
          kind?: Database["public"]["Enums"]["service_kind"]
          restaurant_id?: string
          session_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "service_requests_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "service_requests_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "table_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          branch_id: string | null
          created_at: string
          full_name: string
          restaurant_id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id?: string | null
          created_at?: string
          full_name: string
          restaurant_id: string
          role: Database["public"]["Enums"]["staff_role"]
          user_id: string
        }
        Update: {
          branch_id?: string | null
          created_at?: string
          full_name?: string
          restaurant_id?: string
          role?: Database["public"]["Enums"]["staff_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "staff_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
        ]
      }
      table_sessions: {
        Row: {
          branch_id: string
          closed_at: string | null
          guest_key: string
          id: string
          opened_at: string
          restaurant_id: string
          status: Database["public"]["Enums"]["session_status"]
          table_id: string
        }
        ComputedFields: never
        Insert: {
          branch_id: string
          closed_at?: string | null
          guest_key?: string
          id?: string
          opened_at?: string
          restaurant_id: string
          status?: Database["public"]["Enums"]["session_status"]
          table_id: string
        }
        Update: {
          branch_id?: string
          closed_at?: string | null
          guest_key?: string
          id?: string
          opened_at?: string
          restaurant_id?: string
          status?: Database["public"]["Enums"]["session_status"]
          table_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "table_sessions_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_sessions_restaurant_id_fkey"
            columns: ["restaurant_id"]
            isOneToOne: false
            referencedRelation: "restaurants"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "table_sessions_table_id_fkey"
            columns: ["table_id"]
            isOneToOne: false
            referencedRelation: "dining_tables"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      close_table: {
        Args: {
          p_method: Database["public"]["Enums"]["payment_method"]
          p_session: string
        }
        Returns: number
      }
      create_reservation: {
        Args: {
          p_branch: string
          p_channel?: Database["public"]["Enums"]["booking_channel"]
          p_email?: string
          p_name: string
          p_notes?: string
          p_occasion?: string
          p_party_size: number
          p_phone: string
          p_restaurant: string
          p_starts_at: string
          p_table_no: number
        }
        Returns: number
      }
      finish_test_payment: {
        Args: { p_payment_id: string; p_restaurant: string; p_success: boolean }
        Returns: Database["public"]["Enums"]["web_payment_status"]
      }
      get_home_content: { Args: { p_restaurant: string }; Returns: Json }
      get_live_tables: {
        Args: { p_branch: string; p_restaurant: string }
        Returns: {
          area: string
          floor_level: number
          free_in_minutes: number
          reserved_for: string
          seats: number
          status: string
          table_no: number
        }[]
      }
      get_menu: { Args: { p_guest_key: string }; Returns: Json }
      get_menu_web: { Args: { p_restaurant: string }; Returns: Json }
      get_my_account: { Args: { p_restaurant: string }; Returns: Json }
      get_reservation: {
        Args: {
          p_booking_no: number
          p_phone_last4?: string
          p_restaurant: string
        }
        Returns: Json
      }
      get_rider_location: {
        Args: {
          p_order_no: number
          p_phone_last4?: string
          p_restaurant: string
        }
        Returns: Json
      }
      get_visit: { Args: { p_guest_key: string }; Returns: Json }
      get_web_order: {
        Args: {
          p_order_no: number
          p_phone_last4?: string
          p_restaurant: string
        }
        Returns: Json
      }
      open_table: { Args: { p_token: string }; Returns: Json }
      open_table_web: { Args: { p_token: string }; Returns: Json }
      place_order: {
        Args: {
          p_guest_key: string
          p_items: Json
          p_note?: string
          p_request_id: string
        }
        Returns: Json
      }
      place_web_order: {
        Args: {
          p_address?: string
          p_branch: string
          p_channel?: Database["public"]["Enums"]["booking_channel"]
          p_code?: string
          p_email?: string
          p_items: Json
          p_name: string
          p_payment: Database["public"]["Enums"]["web_payment"]
          p_phone: string
          p_request_id: string
          p_restaurant: string
          p_rider_note?: string
          p_scheduled_for?: string
          p_service: Database["public"]["Enums"]["service_mode"]
          p_table_no?: number
        }
        Returns: Json
      }
      rate_meal: {
        Args: { p_comment?: string; p_guest_key: string; p_ratings: Json }
        Returns: undefined
      }
      request_service: {
        Args: {
          p_guest_key: string
          p_kind: Database["public"]["Enums"]["service_kind"]
        }
        Returns: undefined
      }
      rider_delivered: {
        Args: { p_order_no: number; p_restaurant: string }
        Returns: undefined
      }
      rider_orders: { Args: { p_restaurant: string }; Returns: Json }
      rider_take_order: {
        Args: { p_order_no: number; p_restaurant: string }
        Returns: undefined
      }
      rider_update_location: {
        Args: {
          p_accuracy?: number
          p_heading?: number
          p_lat: number
          p_lng: number
          p_order_no: number
          p_restaurant: string
          p_speed?: number
        }
        Returns: undefined
      }
      send_guest_message: {
        Args: {
          p_branch?: string
          p_details?: Json
          p_kind: Database["public"]["Enums"]["message_kind"]
          p_message?: string
          p_name: string
          p_phone: string
          p_reference?: string
          p_restaurant: string
        }
        Returns: undefined
      }
      set_order_dropoff: {
        Args: {
          p_lat: number
          p_lng: number
          p_order_no: number
          p_phone_last4: string
          p_restaurant: string
        }
        Returns: undefined
      }
      start_online_payment: {
        Args: {
          p_order_no: number
          p_phone_last4?: string
          p_restaurant: string
        }
        Returns: Json
      }
      switch_to_cash: {
        Args: {
          p_order_no: number
          p_phone_last4?: string
          p_restaurant: string
        }
        Returns: undefined
      }
    }
    Enums: {
      booking_channel:
        | "website"
        | "mobile_app"
        | "chat_bell"
        | "whatsapp"
        | "phone"
        | "walk_in"
        | "qr_table"
      message_kind: "order" | "booking" | "event" | "feedback" | "waitlist"
      order_status:
        | "new"
        | "accepted"
        | "cooking"
        | "ready"
        | "on_the_way"
        | "delivered"
        | "served"
        | "cancelled"
      payment_method: "cash" | "card" | "wallet"
      reservation_status:
        | "pending"
        | "confirmed"
        | "seated"
        | "completed"
        | "cancelled"
        | "no_show"
      service_kind: "waiter" | "bill"
      service_mode: "dine_in" | "pickup" | "delivery"
      session_status: "open" | "bill_requested" | "closed"
      staff_role: "owner" | "manager" | "cashier" | "waiter" | "chef" | "rider"
      web_payment: "cod" | "card" | "wallet" | "pay_at_table"
      web_payment_status: "unpaid" | "pending" | "paid" | "failed"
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
      booking_channel: [
        "website",
        "mobile_app",
        "chat_bell",
        "whatsapp",
        "phone",
        "walk_in",
        "qr_table",
      ],
      message_kind: ["order", "booking", "event", "feedback", "waitlist"],
      order_status: [
        "new",
        "accepted",
        "cooking",
        "ready",
        "on_the_way",
        "delivered",
        "served",
        "cancelled",
      ],
      payment_method: ["cash", "card", "wallet"],
      reservation_status: [
        "pending",
        "confirmed",
        "seated",
        "completed",
        "cancelled",
        "no_show",
      ],
      service_kind: ["waiter", "bill"],
      service_mode: ["dine_in", "pickup", "delivery"],
      session_status: ["open", "bill_requested", "closed"],
      staff_role: ["owner", "manager", "cashier", "waiter", "chef", "rider"],
      web_payment: ["cod", "card", "wallet", "pay_at_table"],
      web_payment_status: ["unpaid", "pending", "paid", "failed"],
    },
  },
} as const

