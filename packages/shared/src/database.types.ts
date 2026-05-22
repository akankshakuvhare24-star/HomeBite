export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      users: {
        Row: {
          id: string
          auth_user_id: string
          full_name: string
          role: string
          created_at: string
          updated_at: string
          default_phone: string | null
          default_address_json: Json | null
          subscription_plan: string | null
          avatar_url: string | null
        }
        Insert: {
          id?: string
          auth_user_id: string
          full_name: string
          role?: string
          created_at?: string
          updated_at?: string
          default_phone?: string | null
          default_address_json?: Json | null
          subscription_plan?: string | null
          avatar_url?: string | null
        }
        Update: {
          id?: string
          auth_user_id?: string
          full_name?: string
          role?: string
          created_at?: string
          updated_at?: string
          default_phone?: string | null
          default_address_json?: Json | null
          subscription_plan?: string | null
          avatar_url?: string | null
        }
        Relationships: []
      }
      health_profiles: {
        Row: {
          id: string
          user_id: string
          age: number | null
          weight_kg: number | null
          activity_level: string | null
          conditions: Json
          dietary_preferences: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          age?: number | null
          weight_kg?: number | null
          activity_level?: string | null
          conditions?: Json
          dietary_preferences?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          age?: number | null
          weight_kg?: number | null
          activity_level?: string | null
          conditions?: Json
          dietary_preferences?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "health_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      meal_dna_profiles: {
        Row: {
          id: string
          user_id: string
          dna_profile: Json
          dna_vector: string | null
          health_goal_alignment_score: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id: string
          dna_profile?: Json
          dna_vector?: string | null
          health_goal_alignment_score?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          dna_profile?: Json
          dna_vector?: string | null
          health_goal_alignment_score?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "meal_dna_profiles_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      home_kitchens: {
        Row: {
          id: string
          owner_user_id: string
          kitchen_name: string
          city: string
          approval_status: string
          created_at: string
          updated_at: string
          description: string | null
          address: string | null
          image_url: string | null
          latitude: number | null
          longitude: number | null
          review_notes: string | null
          reviewed_by_user_id: string | null
          reviewed_at: string | null
          fssai_license: string | null
          is_open: boolean
        }
        Insert: {
          id?: string
          owner_user_id: string
          kitchen_name: string
          city: string
          approval_status?: string
          created_at?: string
          updated_at?: string
          description?: string | null
          address?: string | null
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          review_notes?: string | null
          reviewed_by_user_id?: string | null
          reviewed_at?: string | null
          fssai_license?: string | null
          is_open?: boolean
        }
        Update: {
          id?: string
          owner_user_id?: string
          kitchen_name?: string
          city?: string
          approval_status?: string
          created_at?: string
          updated_at?: string
          description?: string | null
          address?: string | null
          image_url?: string | null
          latitude?: number | null
          longitude?: number | null
          review_notes?: string | null
          reviewed_by_user_id?: string | null
          reviewed_at?: string | null
          fssai_license?: string | null
          is_open?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "home_kitchens_owner_user_id_fkey"
            columns: ["owner_user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      kitchen_trust_scores: {
        Row: {
          id: string
          kitchen_id: string
          score: number
          delivery_accuracy: number
          hygiene_compliance: number
          order_consistency: number
          sentiment_score: number
          response_time_score: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          kitchen_id: string
          score?: number
          delivery_accuracy?: number
          hygiene_compliance?: number
          order_consistency?: number
          sentiment_score?: number
          response_time_score?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          kitchen_id?: string
          score?: number
          delivery_accuracy?: number
          hygiene_compliance?: number
          order_consistency?: number
          sentiment_score?: number
          response_time_score?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kitchen_trust_scores_kitchen_id_fkey"
            columns: ["kitchen_id"]
            isOneToOne: true
            referencedRelation: "home_kitchens"
            referencedColumns: ["id"]
          }
        ]
      }
      menu_items: {
        Row: {
          id: string
          kitchen_id: string
          name: string
          description: string | null
          price_inr: number
          availability_count: number
          nutrition_fingerprint: Json
          qr_public_url: string | null
          created_at: string
          updated_at: string
          category: string | null
          dietary_tags: Json | null
          allergen_flags_display: Json | null
          prep_time_min: number | null
          rating: number | null
          review_count: number | null
        }
        Insert: {
          id?: string
          kitchen_id: string
          name: string
          description?: string | null
          price_inr: number
          availability_count?: number
          nutrition_fingerprint?: Json
          qr_public_url?: string | null
          created_at?: string
          updated_at?: string
          category?: string | null
          dietary_tags?: Json | null
          allergen_flags_display?: Json | null
          prep_time_min?: number | null
          rating?: number | null
          review_count?: number | null
        }
        Update: {
          id?: string
          kitchen_id?: string
          name?: string
          description?: string | null
          price_inr?: number
          availability_count?: number
          nutrition_fingerprint?: Json
          qr_public_url?: string | null
          created_at?: string
          updated_at?: string
          category?: string | null
          dietary_tags?: Json | null
          allergen_flags_display?: Json | null
          prep_time_min?: number | null
          rating?: number | null
          review_count?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "menu_items_kitchen_id_fkey"
            columns: ["kitchen_id"]
            isOneToOne: false
            referencedRelation: "home_kitchens"
            referencedColumns: ["id"]
          }
        ]
      }
      ingredient_metadata: {
        Row: {
          id: string
          menu_item_id: string
          ingredient_name: string
          sourcing_region: string | null
          supplier_name: string | null
          allergen_flags: string[]
          preparation_method: string | null
          nutritional_values: Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          menu_item_id: string
          ingredient_name: string
          sourcing_region?: string | null
          supplier_name?: string | null
          allergen_flags?: string[]
          preparation_method?: string | null
          nutritional_values?: Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          menu_item_id?: string
          ingredient_name?: string
          sourcing_region?: string | null
          supplier_name?: string | null
          allergen_flags?: string[]
          preparation_method?: string | null
          nutritional_values?: Json
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ingredient_metadata_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          }
        ]
      }
      orders: {
        Row: {
          id: string
          user_id: string
          kitchen_id: string
          status: string
          total_amount_inr: number
          placed_at: string
          delivered_at: string | null
          created_at: string
          updated_at: string
          delivery_address_line1: string | null
          delivery_address_line2: string | null
          delivery_landmark: string | null
          delivery_pincode: string | null
          recipient_name: string | null
          recipient_phone: string | null
          ordering_for: string
          special_instructions: string | null
          payment_method: string | null
          payment_status: string
          razorpay_payment_id: string | null
          razorpay_order_id: string | null
          estimated_delivery_at: string | null
          delivery_partner_name: string | null
          delivery_partner_phone: string | null
          delivery_partner_lat: number | null
          delivery_partner_lng: number | null
          delivery_lat: number | null
          delivery_lng: number | null
          coupon_code: string | null
          discount_amount_inr: number
          tip_amount: number
        }
        Insert: {
          id?: string
          user_id: string
          kitchen_id: string
          status?: string
          total_amount_inr?: number
          placed_at?: string
          delivered_at?: string | null
          created_at?: string
          updated_at?: string
          delivery_address_line1?: string | null
          delivery_address_line2?: string | null
          delivery_landmark?: string | null
          delivery_pincode?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          ordering_for?: string
          special_instructions?: string | null
          payment_method?: string | null
          payment_status?: string
          razorpay_payment_id?: string | null
          razorpay_order_id?: string | null
          estimated_delivery_at?: string | null
          delivery_partner_name?: string | null
          delivery_partner_phone?: string | null
          delivery_partner_lat?: number | null
          delivery_partner_lng?: number | null
          delivery_lat?: number | null
          delivery_lng?: number | null
          coupon_code?: string | null
          discount_amount_inr?: number
          tip_amount?: number
        }
        Update: {
          id?: string
          user_id?: string
          kitchen_id?: string
          status?: string
          total_amount_inr?: number
          placed_at?: string
          delivered_at?: string | null
          created_at?: string
          updated_at?: string
          delivery_address_line1?: string | null
          delivery_address_line2?: string | null
          delivery_landmark?: string | null
          delivery_pincode?: string | null
          recipient_name?: string | null
          recipient_phone?: string | null
          ordering_for?: string
          special_instructions?: string | null
          payment_method?: string | null
          payment_status?: string
          razorpay_payment_id?: string | null
          razorpay_order_id?: string | null
          estimated_delivery_at?: string | null
          delivery_partner_name?: string | null
          delivery_partner_phone?: string | null
          delivery_partner_lat?: number | null
          delivery_partner_lng?: number | null
          delivery_lat?: number | null
          delivery_lng?: number | null
          coupon_code?: string | null
          discount_amount_inr?: number
          tip_amount?: number
        }
        Relationships: [
          {
            foreignKeyName: "orders_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_kitchen_id_fkey"
            columns: ["kitchen_id"]
            isOneToOne: false
            referencedRelation: "home_kitchens"
            referencedColumns: ["id"]
          }
        ]
      }
      order_items: {
        Row: {
          id: string
          order_id: string
          menu_item_id: string
          quantity: number
          unit_price_inr: number
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          menu_item_id: string
          quantity: number
          unit_price_inr: number
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          menu_item_id?: string
          quantity?: number
          unit_price_inr?: number
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          }
        ]
      }
      qr_codes: {
        Row: {
          id: string
          menu_item_id: string
          kitchen_id: string
          qr_token: string
          qr_type: string
          image_url: string | null
          expires_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          menu_item_id: string
          kitchen_id: string
          qr_token: string
          qr_type?: string
          image_url?: string | null
          expires_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          menu_item_id?: string
          kitchen_id?: string
          qr_token?: string
          qr_type?: string
          image_url?: string | null
          expires_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "qr_codes_menu_item_id_fkey"
            columns: ["menu_item_id"]
            isOneToOne: false
            referencedRelation: "menu_items"
            referencedColumns: ["id"]
          }
        ]
      }
      delivery_verifications: {
        Row: {
          id: string
          order_id: string
          verification_qr_token: string
          verified_at: string | null
          status: string
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          verification_qr_token: string
          verified_at?: string | null
          status?: string
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          verification_qr_token?: string
          verified_at?: string | null
          status?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "delivery_verifications_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          }
        ]
      }
      reviews: {
        Row: {
          id: string
          order_id: string
          user_id: string
          kitchen_id: string
          rating: number
          sentiment: string | null
          comment: string | null
          created_at: string
        }
        Insert: {
          id?: string
          order_id: string
          user_id: string
          kitchen_id: string
          rating: number
          sentiment?: string | null
          comment?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          order_id?: string
          user_id?: string
          kitchen_id?: string
          rating?: number
          sentiment?: string | null
          comment?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "reviews_kitchen_id_fkey"
            columns: ["kitchen_id"]
            isOneToOne: false
            referencedRelation: "home_kitchens"
            referencedColumns: ["id"]
          }
        ]
      }
      notifications: {
        Row: {
          id: string
          user_id: string
          type: string
          payload: Json
          read_at: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          type: string
          payload?: Json
          read_at?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          type?: string
          payload?: Json
          read_at?: string | null
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          }
        ]
      }
      kitchen_documents: {
        Row: {
          id: string
          kitchen_id: string
          document_type: string
          file_path: string
          file_url: string | null
          verification_status: string
          created_at: string
        }
        Insert: {
          id?: string
          kitchen_id: string
          document_type: string
          file_path: string
          file_url?: string | null
          verification_status?: string
          created_at?: string
        }
        Update: {
          id?: string
          kitchen_id?: string
          document_type?: string
          file_path?: string
          file_url?: string | null
          verification_status?: string
          created_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "kitchen_documents_kitchen_id_fkey"
            columns: ["kitchen_id"]
            isOneToOne: false
            referencedRelation: "home_kitchens"
            referencedColumns: ["id"]
          }
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      get_personalized_feed: {
        Args: {
          requesting_user_id: string | null
        }
        Returns: {
          menu_item_id: string
          kitchen_id: string
          kitchen_name: string
          name: string
          description: string | null
          price_inr: number
          category: string | null
          dietary_tags: Json | null
          qr_public_url: string | null
          prep_time_min: number | null
          trust_tier: string
          match_score: number
          calories: number | null
          protein_g: number | null
          kitchen_is_open: boolean
        }[]
      }
    }
    Enums: {
      allergen_flag: "nuts" | "gluten" | "dairy" | "soy" | "egg" | "shellfish" | "sesame"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
