
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "admins": {
                  Row: {
                    "created_at": string,"name": string | null,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"name"?: string | null,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"name"?: string | null,"user_id"?: string
                  }
                  Relationships: [
                    
                  ]
                },"bookings": {
                  Row: {
                    "advance_paid": number,"amount": number,"backup_pandit_id": string | null,"created_at": string,"deceased_id": string | null,"family_id": string,"id": string,"lead_id": string | null,"notes": string | null,"package_id": string | null,"pandit_id": string | null,"payment_link": string | null,"scheduled_at": string | null,"status": string,"transport_id": string | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "advance_paid"?: number,"amount"?: number,"backup_pandit_id"?: string | null,"created_at"?: string,"deceased_id"?: string | null,"family_id": string,"id"?: string,"lead_id"?: string | null,"notes"?: string | null,"package_id"?: string | null,"pandit_id"?: string | null,"payment_link"?: string | null,"scheduled_at"?: string | null,"status"?: string,"transport_id"?: string | null,"type": string
                  }
                  Update: {
                    "advance_paid"?: number,"amount"?: number,"backup_pandit_id"?: string | null,"created_at"?: string,"deceased_id"?: string | null,"family_id"?: string,"id"?: string,"lead_id"?: string | null,"notes"?: string | null,"package_id"?: string | null,"pandit_id"?: string | null,"payment_link"?: string | null,"scheduled_at"?: string | null,"status"?: string,"transport_id"?: string | null,"type"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "bookings_backup_pandit_id_fkey"
      columns: ["backup_pandit_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_deceased_id_fkey"
      columns: ["deceased_id"]
isOneToOne: false
      referencedRelation: "deceased"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_lead_id_fkey"
      columns: ["lead_id"]
isOneToOne: false
      referencedRelation: "leads"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_pandit_id_fkey"
      columns: ["pandit_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "bookings_transport_id_fkey"
      columns: ["transport_id"]
isOneToOne: false
      referencedRelation: "vendors"
      referencedColumns: ["id"]
    }
                  ]
                },"condolences": {
                  Row: {
                    "approved": boolean,"created_at": string,"id": string,"memorial_id": string,"message": string,"name": string
                  }
                  ComputedFields: never
                  Insert: {
                    "approved"?: boolean,"created_at"?: string,"id"?: string,"memorial_id": string,"message": string,"name": string
                  }
                  Update: {
                    "approved"?: boolean,"created_at"?: string,"id"?: string,"memorial_id"?: string,"message"?: string,"name"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "condolences_memorial_id_fkey"
      columns: ["memorial_id"]
isOneToOne: false
      referencedRelation: "memorials"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "condolences_memorial_id_fkey"
      columns: ["memorial_id"]
isOneToOne: false
      referencedRelation: "public_memorials"
      referencedColumns: ["id"]
    }
                  ]
                },"deceased": {
                  Row: {
                    "birth_date": string | null,"created_at": string,"death_amanta_month": number | null,"death_date": string,"death_tithi": number | null,"family_id": string,"id": string,"name": string,"photo_path": string | null,"relation": string | null,"tithi_overridden": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "birth_date"?: string | null,"created_at"?: string,"death_amanta_month"?: number | null,"death_date": string,"death_tithi"?: number | null,"family_id": string,"id"?: string,"name": string,"photo_path"?: string | null,"relation"?: string | null,"tithi_overridden"?: boolean
                  }
                  Update: {
                    "birth_date"?: string | null,"created_at"?: string,"death_amanta_month"?: number | null,"death_date"?: string,"death_tithi"?: number | null,"family_id"?: string,"id"?: string,"name"?: string,"photo_path"?: string | null,"relation"?: string | null,"tithi_overridden"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "deceased_family_id_fkey"
      columns: ["family_id"]
isOneToOne: false
      referencedRelation: "families"
      referencedColumns: ["id"]
    }
                  ]
                },"families": {
                  Row: {
                    "address": string | null,"city": string | null,"consent_memorial": boolean,"consent_reminders": boolean,"contact_name": string,"created_at": string,"id": string,"notes": string | null,"phone": string
                  }
                  ComputedFields: never
                  Insert: {
                    "address"?: string | null,"city"?: string | null,"consent_memorial"?: boolean,"consent_reminders"?: boolean,"contact_name": string,"created_at"?: string,"id"?: string,"notes"?: string | null,"phone": string
                  }
                  Update: {
                    "address"?: string | null,"city"?: string | null,"consent_memorial"?: boolean,"consent_reminders"?: boolean,"contact_name"?: string,"created_at"?: string,"id"?: string,"notes"?: string | null,"phone"?: string
                  }
                  Relationships: [
                    
                  ]
                },"leads": {
                  Row: {
                    "city": string | null,"created_at": string,"id": string,"message": string | null,"name": string,"package_id": string | null,"phone": string,"service": string,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "city"?: string | null,"created_at"?: string,"id"?: string,"message"?: string | null,"name": string,"package_id"?: string | null,"phone": string,"service"?: string,"status"?: string
                  }
                  Update: {
                    "city"?: string | null,"created_at"?: string,"id"?: string,"message"?: string | null,"name"?: string,"package_id"?: string | null,"phone"?: string,"service"?: string,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "leads_package_id_fkey"
      columns: ["package_id"]
isOneToOne: false
      referencedRelation: "packages"
      referencedColumns: ["id"]
    }
                  ]
                },"memorials": {
                  Row: {
                    "created_at": string,"deceased_id": string,"expires_at": string,"id": string,"life_story": string | null,"published": boolean,"slug": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deceased_id": string,"expires_at"?: string,"id"?: string,"life_story"?: string | null,"published"?: boolean,"slug": string
                  }
                  Update: {
                    "created_at"?: string,"deceased_id"?: string,"expires_at"?: string,"id"?: string,"life_story"?: string | null,"published"?: boolean,"slug"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "memorials_deceased_id_fkey"
      columns: ["deceased_id"]
isOneToOne: true
      referencedRelation: "deceased"
      referencedColumns: ["id"]
    }
                  ]
                },"packages": {
                  Row: {
                    "active": boolean,"id": string,"inclusions_en": (string)[],"inclusions_hi": (string)[],"name_en": string,"name_hi": string,"price": number,"sort": number,"tier": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"id"?: string,"inclusions_en"?: (string)[],"inclusions_hi"?: (string)[],"name_en": string,"name_hi": string,"price": number,"sort"?: number,"tier": string
                  }
                  Update: {
                    "active"?: boolean,"id"?: string,"inclusions_en"?: (string)[],"inclusions_hi"?: (string)[],"name_en"?: string,"name_hi"?: string,"price"?: number,"sort"?: number,"tier"?: string
                  }
                  Relationships: [
                    
                  ]
                },"reminders": {
                  Row: {
                    "created_at": string,"deceased_id": string,"due_date": string,"id": string,"kind": string,"sent_at": string | null,"status": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"deceased_id": string,"due_date": string,"id"?: string,"kind": string,"sent_at"?: string | null,"status"?: string
                  }
                  Update: {
                    "created_at"?: string,"deceased_id"?: string,"due_date"?: string,"id"?: string,"kind"?: string,"sent_at"?: string | null,"status"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "reminders_deceased_id_fkey"
      columns: ["deceased_id"]
isOneToOne: false
      referencedRelation: "deceased"
      referencedColumns: ["id"]
    }
                  ]
                },"vendors": {
                  Row: {
                    "active": boolean,"area": string | null,"created_at": string,"id": string,"name": string,"notes": string | null,"phone": string,"rate": number | null,"type": string
                  }
                  ComputedFields: never
                  Insert: {
                    "active"?: boolean,"area"?: string | null,"created_at"?: string,"id"?: string,"name": string,"notes"?: string | null,"phone": string,"rate"?: number | null,"type": string
                  }
                  Update: {
                    "active"?: boolean,"area"?: string | null,"created_at"?: string,"id"?: string,"name"?: string,"notes"?: string | null,"phone"?: string,"rate"?: number | null,"type"?: string
                  }
                  Relationships: [
                    
                  ]
                }
          }
          Views: {
            "public_memorials": {
                  Row: {
                    "birth_date": string | null,"death_date": string,"id": string,"life_story": string | null,"name": string,"photo_path": string | null,"slug": string
                  }
                  ComputedFields: never
                  Relationships: [
                    
                  ]
                }
          }
          Functions: {
            "is_admin":
{ Args: Record<PropertyKey, never>; Returns: boolean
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

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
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
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            
          }
        }
} as const
