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
      about_sections: {
        Row: {
          content: string
          created_at: string | null
          id: string
          image_url: string | null
          is_visible: boolean | null
          section_type: string
          sort_order: number | null
          subtitle: string | null
          title: string
          translations: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_visible?: boolean | null
          section_type: string
          sort_order?: number | null
          subtitle?: string | null
          title: string
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          image_url?: string | null
          is_visible?: boolean | null
          section_type?: string
          sort_order?: number | null
          subtitle?: string | null
          title?: string
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          id: string
          ip_address: string | null
          module: string
          object_id: string | null
          object_type: string | null
          user_email: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: string | null
          module: string
          object_id?: string | null
          object_type?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          id?: string
          ip_address?: string | null
          module?: string
          object_id?: string | null
          object_type?: string | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "audit_logs_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      banners: {
        Row: {
          active: boolean | null
          background_type: string | null
          button_link: string | null
          button_text: string | null
          created_at: string | null
          cta_link: string | null
          cta_target_type: string | null
          cta_text: string | null
          description: string | null
          desktop_image_url: string | null
          desktop_storage_key: string | null
          display_order: number | null
          end_date: string | null
          heading: string | null
          id: string
          mobile_image_url: string | null
          mobile_storage_key: string | null
          overlay_opacity: number | null
          priority: number | null
          sort_order: number | null
          start_date: string | null
          status: string | null
          subheading: string | null
          subtitle: string | null
          title: string
          translations: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          background_type?: string | null
          button_link?: string | null
          button_text?: string | null
          created_at?: string | null
          cta_link?: string | null
          cta_target_type?: string | null
          cta_text?: string | null
          description?: string | null
          desktop_image_url?: string | null
          desktop_storage_key?: string | null
          display_order?: number | null
          end_date?: string | null
          heading?: string | null
          id?: string
          mobile_image_url?: string | null
          mobile_storage_key?: string | null
          overlay_opacity?: number | null
          priority?: number | null
          sort_order?: number | null
          start_date?: string | null
          status?: string | null
          subheading?: string | null
          subtitle?: string | null
          title: string
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          active?: boolean | null
          background_type?: string | null
          button_link?: string | null
          button_text?: string | null
          created_at?: string | null
          cta_link?: string | null
          cta_target_type?: string | null
          cta_text?: string | null
          description?: string | null
          desktop_image_url?: string | null
          desktop_storage_key?: string | null
          display_order?: number | null
          end_date?: string | null
          heading?: string | null
          id?: string
          mobile_image_url?: string | null
          mobile_storage_key?: string | null
          overlay_opacity?: number | null
          priority?: number | null
          sort_order?: number | null
          start_date?: string | null
          status?: string | null
          subheading?: string | null
          subtitle?: string | null
          title?: string
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      bookings: {
        Row: {
          alternate_date: string | null
          alternate_time: string | null
          assigned_to: string | null
          booking_type: string
          category_id: string | null
          created_at: string | null
          customer_email: string | null
          customer_id: string | null
          customer_name: string
          customer_phone: string
          id: string
          internal_notes: string | null
          message: string | null
          product_id: string | null
          product_name: string | null
          requested_date: string
          requested_time: string
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          alternate_date?: string | null
          alternate_time?: string | null
          assigned_to?: string | null
          booking_type?: string
          category_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name: string
          customer_phone: string
          id?: string
          internal_notes?: string | null
          message?: string | null
          product_id?: string | null
          product_name?: string | null
          requested_date: string
          requested_time: string
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          alternate_date?: string | null
          alternate_time?: string | null
          assigned_to?: string | null
          booking_type?: string
          category_id?: string | null
          created_at?: string | null
          customer_email?: string | null
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string
          id?: string
          internal_notes?: string | null
          message?: string | null
          product_id?: string | null
          product_name?: string | null
          requested_date?: string
          requested_time?: string
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      brands: {
        Row: {
          created_at: string | null
          description: string | null
          featured: boolean | null
          id: string
          logo_url: string | null
          name: string
          seo_description: string | null
          seo_title: string | null
          slug: string
          sort_order: number | null
          status: string | null
          translations: NonNullable<Json>
          updated_at: string | null
          website: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string
          logo_url?: string | null
          name: string
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          sort_order?: number | null
          status?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
          website?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string
          logo_url?: string | null
          name?: string
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          sort_order?: number | null
          status?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
          website?: string | null
        }
        Relationships: []
      }
      business_highlights: {
        Row: {
          created_at: string | null
          icon_name: string | null
          id: string
          is_active: boolean | null
          sort_order: number | null
          subtitle: string | null
          title: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          subtitle?: string | null
          title: string
        }
        Update: {
          created_at?: string | null
          icon_name?: string | null
          id?: string
          is_active?: boolean | null
          sort_order?: number | null
          subtitle?: string | null
          title?: string
        }
        Relationships: []
      }
      categories: {
        Row: {
          banner_image_url: string | null
          created_at: string | null
          description: string | null
          featured: boolean | null
          icon_url: string | null
          id: string
          image_url: string | null
          name: string
          parent_id: string | null
          seo_description: string | null
          seo_title: string | null
          show_on_landing: boolean | null
          slug: string
          sort_order: number | null
          status: string | null
          translations: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          banner_image_url?: string | null
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          icon_url?: string | null
          id?: string
          image_url?: string | null
          name: string
          parent_id?: string | null
          seo_description?: string | null
          seo_title?: string | null
          show_on_landing?: boolean | null
          slug: string
          sort_order?: number | null
          status?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          banner_image_url?: string | null
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          icon_url?: string | null
          id?: string
          image_url?: string | null
          name?: string
          parent_id?: string | null
          seo_description?: string | null
          seo_title?: string | null
          show_on_landing?: boolean | null
          slug?: string
          sort_order?: number | null
          status?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "categories_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      category_attributes: {
        Row: {
          category_id: string | null
          created_at: string | null
          field_type: string
          id: string
          is_filterable: boolean | null
          is_required: boolean | null
          is_searchable: boolean | null
          name: string
          options: Json | null
          slug: string
          sort_order: number | null
          unit: string | null
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string | null
          field_type: string
          id?: string
          is_filterable?: boolean | null
          is_required?: boolean | null
          is_searchable?: boolean | null
          name: string
          options?: Json | null
          slug: string
          sort_order?: number | null
          unit?: string | null
        }
        Update: {
          category_id?: string | null
          created_at?: string | null
          field_type?: string
          id?: string
          is_filterable?: boolean | null
          is_required?: boolean | null
          is_searchable?: boolean | null
          name?: string
          options?: Json | null
          slug?: string
          sort_order?: number | null
          unit?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "category_attributes_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      company_documents: {
        Row: {
          created_at: string | null
          description: string | null
          document_type: string
          file_name: string | null
          file_size: number | null
          file_url: string
          id: string
          mime_type: string | null
          sort_order: number | null
          status: string | null
          storage_key: string | null
          title: string
          updated_at: string | null
          uploaded_by: string | null
          version: string | null
          visibility: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          document_type: string
          file_name?: string | null
          file_size?: number | null
          file_url: string
          id?: string
          mime_type?: string | null
          sort_order?: number | null
          status?: string | null
          storage_key?: string | null
          title: string
          updated_at?: string | null
          uploaded_by?: string | null
          version?: string | null
          visibility?: string | null
        }
        Update: {
          created_at?: string | null
          description?: string | null
          document_type?: string
          file_name?: string | null
          file_size?: number | null
          file_url?: string
          id?: string
          mime_type?: string | null
          sort_order?: number | null
          status?: string | null
          storage_key?: string | null
          title?: string
          updated_at?: string | null
          uploaded_by?: string | null
          version?: string | null
          visibility?: string | null
        }
        Relationships: []
      }
      company_policies: {
        Row: {
          content: string
          created_at: string | null
          id: string
          published_at: string | null
          slug: string
          status: string | null
          title: string
          translations: NonNullable<Json>
          updated_at: string | null
          version: string | null
        }
        ComputedFields: never
        Insert: {
          content: string
          created_at?: string | null
          id?: string
          published_at?: string | null
          slug: string
          status?: string | null
          title: string
          translations?: NonNullable<Json>
          updated_at?: string | null
          version?: string | null
        }
        Update: {
          content?: string
          created_at?: string | null
          id?: string
          published_at?: string | null
          slug?: string
          status?: string | null
          title?: string
          translations?: NonNullable<Json>
          updated_at?: string | null
          version?: string | null
        }
        Relationships: []
      }
      company_profile: {
        Row: {
          address_line_1: string
          address_line_2: string | null
          alternate_email: string | null
          alternate_phone: string | null
          area: string | null
          business_registration_number: string | null
          city: string
          country: string | null
          cover_image_url: string | null
          created_at: string | null
          description: string | null
          display_name: string
          email: string
          favicon_url: string | null
          founded_year: number | null
          google_maps_url: string | null
          gst_number: string | null
          holiday_info: string | null
          id: string
          latitude: number | null
          legal_name: string
          logo_dark_url: string | null
          logo_light_url: string | null
          logo_url: string | null
          longitude: number | null
          opening_hours: string
          phone: string
          postal_code: string
          sales_contact: string | null
          short_name: string | null
          social_links: Json | null
          state: string
          status: string | null
          support_contact: string | null
          tagline: string | null
          translations: NonNullable<Json>
          updated_at: string | null
          website: string | null
          whatsapp: string
        }
        ComputedFields: never
        Insert: {
          address_line_1: string
          address_line_2?: string | null
          alternate_email?: string | null
          alternate_phone?: string | null
          area?: string | null
          business_registration_number?: string | null
          city: string
          country?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          display_name: string
          email: string
          favicon_url?: string | null
          founded_year?: number | null
          google_maps_url?: string | null
          gst_number?: string | null
          holiday_info?: string | null
          id?: string
          latitude?: number | null
          legal_name: string
          logo_dark_url?: string | null
          logo_light_url?: string | null
          logo_url?: string | null
          longitude?: number | null
          opening_hours: string
          phone: string
          postal_code: string
          sales_contact?: string | null
          short_name?: string | null
          social_links?: Json | null
          state: string
          status?: string | null
          support_contact?: string | null
          tagline?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
          website?: string | null
          whatsapp: string
        }
        Update: {
          address_line_1?: string
          address_line_2?: string | null
          alternate_email?: string | null
          alternate_phone?: string | null
          area?: string | null
          business_registration_number?: string | null
          city?: string
          country?: string | null
          cover_image_url?: string | null
          created_at?: string | null
          description?: string | null
          display_name?: string
          email?: string
          favicon_url?: string | null
          founded_year?: number | null
          google_maps_url?: string | null
          gst_number?: string | null
          holiday_info?: string | null
          id?: string
          latitude?: number | null
          legal_name?: string
          logo_dark_url?: string | null
          logo_light_url?: string | null
          logo_url?: string | null
          longitude?: number | null
          opening_hours?: string
          phone?: string
          postal_code?: string
          sales_contact?: string | null
          short_name?: string | null
          social_links?: Json | null
          state?: string
          status?: string | null
          support_contact?: string | null
          tagline?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
          website?: string | null
          whatsapp?: string
        }
        Relationships: []
      }
      contact_channels: {
        Row: {
          created_at: string | null
          display_order: number | null
          id: string
          is_primary: boolean | null
          is_public: boolean | null
          label: string
          status: string | null
          type: string
          value: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_primary?: boolean | null
          is_public?: boolean | null
          label: string
          status?: string | null
          type: string
          value: string
        }
        Update: {
          created_at?: string | null
          display_order?: number | null
          id?: string
          is_primary?: boolean | null
          is_public?: boolean | null
          label?: string
          status?: string | null
          type?: string
          value?: string
        }
        Relationships: []
      }
      customers: {
        Row: {
          address: string | null
          alternate_phone: string | null
          city: string | null
          created_at: string | null
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          postal_code: string | null
          source: string | null
          state: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          alternate_phone?: string | null
          city?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          postal_code?: string | null
          source?: string | null
          state?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          address?: string | null
          alternate_phone?: string | null
          city?: string | null
          created_at?: string | null
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          postal_code?: string | null
          source?: string | null
          state?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: []
      }
      enquiries: {
        Row: {
          created_at: string | null
          customer_email: string | null
          customer_name: string
          customer_phone: string
          enquiry_type: string | null
          id: string
          message: string | null
          notes: string | null
          product_id: string | null
          quantity: number | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          customer_email?: string | null
          customer_name: string
          customer_phone: string
          enquiry_type?: string | null
          id?: string
          message?: string | null
          notes?: string | null
          product_id?: string | null
          quantity?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          customer_email?: string | null
          customer_name?: string
          customer_phone?: string
          enquiry_type?: string | null
          id?: string
          message?: string | null
          notes?: string | null
          product_id?: string | null
          quantity?: number | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "enquiries_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      enquiry_events: {
        Row: {
          created_at: string | null
          created_by: string | null
          enquiry_id: string
          event_type: string
          id: string
          note: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          created_by?: string | null
          enquiry_id: string
          event_type: string
          id?: string
          note: string
        }
        Update: {
          created_at?: string | null
          created_by?: string | null
          enquiry_id?: string
          event_type?: string
          id?: string
          note?: string
        }
        Relationships: []
      }
      faqs: {
        Row: {
          active: boolean
          answer: string
          category: string | null
          created_at: string
          id: string
          question: string
          sort_order: number
          translations: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          answer: string
          category?: string | null
          created_at?: string
          id?: string
          question: string
          sort_order?: number
          translations?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          active?: boolean
          answer?: string
          category?: string | null
          created_at?: string
          id?: string
          question?: string
          sort_order?: number
          translations?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: []
      }
      footer_links: {
        Row: {
          active: boolean
          column_name: string
          created_at: string
          href: string
          id: string
          label: string
          sort_order: number
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          column_name: string
          created_at?: string
          href: string
          id?: string
          label: string
          sort_order?: number
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          column_name?: string
          created_at?: string
          href?: string
          id?: string
          label?: string
          sort_order?: number
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      gallery_items: {
        Row: {
          active: boolean
          aspect_ratio: string | null
          category: string
          created_at: string
          description: string | null
          featured: boolean
          id: string
          image_url: string
          likes_count: number
          location_tag: string | null
          sort_order: number
          source: string | null
          thumbnail_url: string | null
          title: string
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          aspect_ratio?: string | null
          category?: string
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          image_url: string
          likes_count?: number
          location_tag?: string | null
          sort_order?: number
          source?: string | null
          thumbnail_url?: string | null
          title: string
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          aspect_ratio?: string | null
          category?: string
          created_at?: string
          description?: string | null
          featured?: boolean
          id?: string
          image_url?: string
          likes_count?: number
          location_tag?: string | null
          sort_order?: number
          source?: string | null
          thumbnail_url?: string | null
          title?: string
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      homepage_draft_sections: {
        Row: {
          active: boolean
          config: NonNullable<Json>
          created_at: string
          enabled: boolean
          homepage_id: string | null
          id: string
          settings: NonNullable<Json>
          sort_order: number
          theme: string | null
          title: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          homepage_id?: string | null
          id?: string
          settings?: NonNullable<Json>
          sort_order?: number
          theme?: string | null
          title?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          homepage_id?: string | null
          id?: string
          settings?: NonNullable<Json>
          sort_order?: number
          theme?: string | null
          title?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: []
      }
      homepage_releases: {
        Row: {
          created_at: string
          id: string
          is_current: boolean
          sections: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          is_current?: boolean
          sections: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          is_current?: boolean
          sections?: NonNullable<Json>
        }
        Relationships: []
      }
      homepage_sections: {
        Row: {
          active: boolean
          config: NonNullable<Json>
          created_at: string
          enabled: boolean
          homepage_id: string | null
          id: string
          settings: NonNullable<Json>
          sort_order: number
          theme: string | null
          title: string | null
          type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          homepage_id?: string | null
          id?: string
          settings?: NonNullable<Json>
          sort_order?: number
          theme?: string | null
          title?: string | null
          type: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          config?: NonNullable<Json>
          created_at?: string
          enabled?: boolean
          homepage_id?: string | null
          id?: string
          settings?: NonNullable<Json>
          sort_order?: number
          theme?: string | null
          title?: string | null
          type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "homepage_sections_homepage_id_fkey"
            columns: ["homepage_id"]
            isOneToOne: false
            referencedRelation: "homepages"
            referencedColumns: ["id"]
          },
        ]
      }
      homepages: {
        Row: {
          created_at: string
          id: string
          name: string
          published_at: string | null
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          name: string
          published_at?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          published_at?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      inventory_items: {
        Row: {
          id: string
          location_id: string | null
          low_stock_threshold: number
          product_id: string
          quantity_on_hand: number
          quantity_reserved: number
          reorder_level: number
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          location_id?: string | null
          low_stock_threshold?: number
          product_id: string
          quantity_on_hand?: number
          quantity_reserved?: number
          reorder_level?: number
          updated_at?: string | null
        }
        Update: {
          id?: string
          location_id?: string | null
          low_stock_threshold?: number
          product_id?: string
          quantity_on_hand?: number
          quantity_reserved?: number
          reorder_level?: number
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "inventory_items_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "inventory_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      inventory_locations: {
        Row: {
          address: string | null
          code: string
          created_at: string | null
          id: string
          location_type: string | null
          name: string
          status: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          code: string
          created_at?: string | null
          id: string
          location_type?: string | null
          name: string
          status?: string | null
        }
        Update: {
          address?: string | null
          code?: string
          created_at?: string | null
          id?: string
          location_type?: string | null
          name?: string
          status?: string | null
        }
        Relationships: []
      }
      media_assets: {
        Row: {
          alt_text: string | null
          created_at: string
          file_size: number | null
          height: number | null
          id: string
          mime_type: string | null
          name: string | null
          source_type: string
          storage_key: string | null
          type: string | null
          url: string
          width: number | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string
          file_size?: number | null
          height?: number | null
          id?: string
          mime_type?: string | null
          name?: string | null
          source_type?: string
          storage_key?: string | null
          type?: string | null
          url: string
          width?: number | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string
          file_size?: number | null
          height?: number | null
          id?: string
          mime_type?: string | null
          name?: string | null
          source_type?: string
          storage_key?: string | null
          type?: string | null
          url?: string
          width?: number | null
        }
        Relationships: []
      }
      navigation_items: {
        Row: {
          active: boolean
          created_at: string
          href: string
          id: string
          label: string
          location: string
          sort_order: number
          translations: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          href: string
          id?: string
          label: string
          location: string
          sort_order?: number
          translations?: NonNullable<Json>
        }
        Update: {
          active?: boolean
          created_at?: string
          href?: string
          id?: string
          label?: string
          location?: string
          sort_order?: number
          translations?: NonNullable<Json>
        }
        Relationships: []
      }
      newsletter_subscribers: {
        Row: {
          email: string
          id: string
          status: string
          subscribed_at: string
          unsubscribed_at: string | null
        }
        ComputedFields: never
        Insert: {
          email: string
          id?: string
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Update: {
          email?: string
          id?: string
          status?: string
          subscribed_at?: string
          unsubscribed_at?: string | null
        }
        Relationships: []
      }
      offer_brands: {
        Row: {
          brand_id: string
          offer_id: string
        }
        ComputedFields: never
        Insert: {
          brand_id: string
          offer_id: string
        }
        Update: {
          brand_id?: string
          offer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_brands_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_brands_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_categories: {
        Row: {
          category_id: string
          offer_id: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          offer_id: string
        }
        Update: {
          category_id?: string
          offer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_categories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_categories_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_products: {
        Row: {
          offer_id: string
          product_id: string
        }
        ComputedFields: never
        Insert: {
          offer_id: string
          product_id: string
        }
        Update: {
          offer_id?: string
          product_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_products_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          applicable_to: string | null
          created_at: string | null
          description: string | null
          discount_value: number | null
          end_date: string | null
          id: string
          image_url: string | null
          name: string
          offer_type: string
          priority: number | null
          seo_description: string | null
          seo_title: string | null
          slug: string
          start_date: string | null
          status: string | null
          translations: NonNullable<Json>
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          applicable_to?: string | null
          created_at?: string | null
          description?: string | null
          discount_value?: number | null
          end_date?: string | null
          id?: string
          image_url?: string | null
          name: string
          offer_type: string
          priority?: number | null
          seo_description?: string | null
          seo_title?: string | null
          slug: string
          start_date?: string | null
          status?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Update: {
          applicable_to?: string | null
          created_at?: string | null
          description?: string | null
          discount_value?: number | null
          end_date?: string | null
          id?: string
          image_url?: string | null
          name?: string
          offer_type?: string
          priority?: number | null
          seo_description?: string | null
          seo_title?: string | null
          slug?: string
          start_date?: string | null
          status?: string | null
          translations?: NonNullable<Json>
          updated_at?: string | null
        }
        Relationships: []
      }
      permissions: {
        Row: {
          action: string
          created_at: string | null
          description: string | null
          id: string
          module: string
          name: string
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          description?: string | null
          id?: string
          module: string
          name: string
        }
        Update: {
          action?: string
          created_at?: string | null
          description?: string | null
          id?: string
          module?: string
          name?: string
        }
        Relationships: []
      }
      product_images: {
        Row: {
          alt_text: string | null
          created_at: string | null
          id: string
          image_url: string
          is_primary: boolean | null
          product_id: string | null
          sort_order: number | null
          source_type: string | null
          storage_key: string | null
        }
        ComputedFields: never
        Insert: {
          alt_text?: string | null
          created_at?: string | null
          id?: string
          image_url: string
          is_primary?: boolean | null
          product_id?: string | null
          sort_order?: number | null
          source_type?: string | null
          storage_key?: string | null
        }
        Update: {
          alt_text?: string | null
          created_at?: string | null
          id?: string
          image_url?: string
          is_primary?: boolean | null
          product_id?: string | null
          sort_order?: number | null
          source_type?: string | null
          storage_key?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_images_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_specifications: {
        Row: {
          attribute_id: string | null
          created_at: string | null
          id: string
          product_id: string | null
          value: string | null
        }
        ComputedFields: never
        Insert: {
          attribute_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          value?: string | null
        }
        Update: {
          attribute_id?: string | null
          created_at?: string | null
          id?: string
          product_id?: string | null
          value?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "product_specifications_attribute_id_fkey"
            columns: ["attribute_id"]
            isOneToOne: false
            referencedRelation: "category_attributes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "product_specifications_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      product_variants: {
        Row: {
          active: boolean
          attributes: NonNullable<Json>
          created_at: string
          id: string
          image_url: string | null
          price: number
          product_id: string
          sku: string
          stock_quantity: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          attributes: NonNullable<Json>
          created_at?: string
          id?: string
          image_url?: string | null
          price: number
          product_id: string
          sku: string
          stock_quantity?: number
        }
        Update: {
          active?: boolean
          attributes?: NonNullable<Json>
          created_at?: string
          id?: string
          image_url?: string | null
          price?: number
          product_id?: string
          sku?: string
          stock_quantity?: number
        }
        Relationships: [
          {
            foreignKeyName: "product_variants_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          availability: string | null
          brand_id: string | null
          category_id: string | null
          created_at: string | null
          description: string | null
          featured: boolean | null
          id: string
          mrp: number | null
          name: string
          new_arrival: boolean | null
          offer_price: number | null
          popular: boolean | null
          price_display_mode: string | null
          rating: number | null
          selling_price: number | null
          seo_description: string | null
          seo_title: string | null
          short_description: string | null
          sku: string | null
          slug: string
          status: string | null
          stock_quantity: number | null
          tags: Json | null
          translations: NonNullable<Json>
          updated_at: string | null
          warranty: string | null
        }
        ComputedFields: never
        Insert: {
          availability?: string | null
          brand_id?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string
          mrp?: number | null
          name: string
          new_arrival?: boolean | null
          offer_price?: number | null
          popular?: boolean | null
          price_display_mode?: string | null
          rating?: number | null
          selling_price?: number | null
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          sku?: string | null
          slug: string
          status?: string | null
          stock_quantity?: number | null
          tags?: Json | null
          translations?: NonNullable<Json>
          updated_at?: string | null
          warranty?: string | null
        }
        Update: {
          availability?: string | null
          brand_id?: string | null
          category_id?: string | null
          created_at?: string | null
          description?: string | null
          featured?: boolean | null
          id?: string
          mrp?: number | null
          name?: string
          new_arrival?: boolean | null
          offer_price?: number | null
          popular?: boolean | null
          price_display_mode?: string | null
          rating?: number | null
          selling_price?: number | null
          seo_description?: string | null
          seo_title?: string | null
          short_description?: string | null
          sku?: string | null
          slug?: string
          status?: string | null
          stock_quantity?: number | null
          tags?: Json | null
          translations?: NonNullable<Json>
          updated_at?: string | null
          warranty?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "products_brand_id_fkey"
            columns: ["brand_id"]
            isOneToOne: false
            referencedRelation: "brands"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "categories"
            referencedColumns: ["id"]
          },
        ]
      }
      purchase_tokens: {
        Row: {
          created_at: string
          customer_address: string | null
          customer_email: string
          customer_id: string | null
          customer_name: string
          customer_phone: string | null
          estimated_monthly_emi: number | null
          expires_at: string
          fulfillment_type: string
          id: string
          items: NonNullable<Json>
          notes: string | null
          payment_preference: string
          status: string
          token_code: string
          total_amount: number
          total_mrp: number
          total_savings: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_address?: string | null
          customer_email: string
          customer_id?: string | null
          customer_name: string
          customer_phone?: string | null
          estimated_monthly_emi?: number | null
          expires_at?: string
          fulfillment_type?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          payment_preference?: string
          status?: string
          token_code: string
          total_amount?: number
          total_mrp?: number
          total_savings?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_address?: string | null
          customer_email?: string
          customer_id?: string | null
          customer_name?: string
          customer_phone?: string | null
          estimated_monthly_emi?: number | null
          expires_at?: string
          fulfillment_type?: string
          id?: string
          items?: NonNullable<Json>
          notes?: string | null
          payment_preference?: string
          status?: string
          token_code?: string
          total_amount?: number
          total_mrp?: number
          total_savings?: number
          updated_at?: string
        }
        Relationships: []
      }
      role_permissions: {
        Row: {
          permission_id: string
          role_id: string
        }
        ComputedFields: never
        Insert: {
          permission_id: string
          role_id: string
        }
        Update: {
          permission_id?: string
          role_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "role_permissions_permission_id_fkey"
            columns: ["permission_id"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "role_permissions_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
      roles: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          is_system: boolean | null
          name: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_system?: boolean | null
          name: string
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          is_system?: boolean | null
          name?: string
        }
        Relationships: []
      }
      sessions: {
        Row: {
          created_at: string | null
          expires_at: string
          id: string
          token: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          expires_at: string
          id?: string
          token: string
          user_id?: string | null
        }
        Update: {
          created_at?: string | null
          expires_at?: string
          id?: string
          token?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "sessions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "users"
            referencedColumns: ["id"]
          },
        ]
      }
      site_settings: {
        Row: {
          created_at: string | null
          description: string | null
          id: string
          key: string
          updated_at: string | null
          value: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          description?: string | null
          id?: string
          key: string
          updated_at?: string | null
          value: NonNullable<Json>
        }
        Update: {
          created_at?: string | null
          description?: string | null
          id?: string
          key?: string
          updated_at?: string | null
          value?: NonNullable<Json>
        }
        Relationships: []
      }
      social_links: {
        Row: {
          active: boolean
          created_at: string
          id: string
          platform: string
          sort_order: number
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          id?: string
          platform: string
          sort_order?: number
          url: string
        }
        Update: {
          active?: boolean
          created_at?: string
          id?: string
          platform?: string
          sort_order?: number
          url?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string | null
          id: string
          location_id: string | null
          movement_type: string
          performed_by: string | null
          product_id: string
          quantity: number
          reason: string | null
          reference_id: string | null
          reference_type: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          id?: string
          location_id?: string | null
          movement_type: string
          performed_by?: string | null
          product_id: string
          quantity: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          location_id?: string | null
          movement_type?: string
          performed_by?: string | null
          product_id?: string
          quantity?: number
          reason?: string | null
          reference_id?: string | null
          reference_type?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "stock_movements_location_id_fkey"
            columns: ["location_id"]
            isOneToOne: false
            referencedRelation: "inventory_locations"
            referencedColumns: ["id"]
          },
        ]
      }
      testimonials: {
        Row: {
          active: boolean
          content: string
          created_at: string
          customer_name: string
          featured: boolean
          id: string
          rating: number | null
          sort_order: number
          source: string | null
          verified: boolean
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          content: string
          created_at?: string
          customer_name: string
          featured?: boolean
          id?: string
          rating?: number | null
          sort_order?: number
          source?: string | null
          verified?: boolean
        }
        Update: {
          active?: boolean
          content?: string
          created_at?: string
          customer_name?: string
          featured?: boolean
          id?: string
          rating?: number | null
          sort_order?: number
          source?: string | null
          verified?: boolean
        }
        Relationships: []
      }
      user_carts: {
        Row: {
          items: NonNullable<Json>
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          items?: NonNullable<Json>
          updated_at?: string
          user_id: string
        }
        Update: {
          items?: NonNullable<Json>
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      users: {
        Row: {
          created_at: string | null
          email: string
          id: string
          last_login: string | null
          name: string | null
          role_id: string | null
          status: string | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          email: string
          id: string
          last_login?: string | null
          name?: string | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          email?: string
          id?: string
          last_login?: string | null
          name?: string | null
          role_id?: string | null
          status?: string | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "users_role_id_fkey"
            columns: ["role_id"]
            isOneToOne: false
            referencedRelation: "roles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      adjust_retail_stock: {
        Args: {
          p_location: string
          p_product: string
          p_quantity: number
          p_reason: string
          p_type: string
        }
        Returns: Json
      }
      current_staff_profile: { Args: Record<PropertyKey, never>; Returns: Json }
      get_user_permissions: { Args: { user_id: string }; Returns: string[] }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      log_audit_event: {
        Args: {
          p_action: string
          p_details?: Json
          p_module: string
          p_object_id?: string
          p_object_type?: string
          p_user_id: string
        }
        Returns: undefined
      }
      media_usage: { Args: { p_asset: string }; Returns: string[] }
      publish_homepage: { Args: { p_restore?: string }; Returns: string }
      reorder_homepage_draft: { Args: { p_ids: string[] }; Returns: undefined }
      retail_analytics: { Args: { p_days?: number }; Returns: Json }
      retail_dashboard: { Args: Record<PropertyKey, never>; Returns: Json }
      user_has_permission: {
        Args: { permission_name: string; user_id: string }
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

