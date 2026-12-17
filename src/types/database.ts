export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Database = {
  sega: {
    Tables: {
      objets: {
        Row: {
          annee: number | null;
          categorie: Database["sega"]["Enums"]["categorie_objet"];
          console: string;
          cree_le: string;
          date_sortie: string | null;
          details: string | null;
          developpeur: string | null;
          editeur: string | null;
          edition: string | null;
          ere: Database["sega"]["Enums"]["ere_sega"];
          id: string;
          image_path: string | null;
          image_url: string | null;
          lien_officiel: string | null;
          marche: Database["sega"]["Enums"]["marche"];
          numero: number | null;
          reference: string | null;
          slug: string;
          titre: string;
          titre_original: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          annee?: number | null;
          categorie: Database["sega"]["Enums"]["categorie_objet"];
          console: string;
          cree_le?: string;
          date_sortie?: string | null;
          details?: string | null;
          developpeur?: string | null;
          editeur?: string | null;
          edition?: string | null;
          ere: Database["sega"]["Enums"]["ere_sega"];
          id?: string;
          image_path?: string | null;
          image_url?: string | null;
          lien_officiel?: string | null;
          marche: Database["sega"]["Enums"]["marche"];
          numero?: number | null;
          reference?: string | null;
          slug: string;
          titre: string;
          titre_original?: string | null;
          updated_at?: string;
        };
        Update: {
          annee?: number | null;
          categorie?: Database["sega"]["Enums"]["categorie_objet"];
          console?: string;
          cree_le?: string;
          date_sortie?: string | null;
          details?: string | null;
          developpeur?: string | null;
          editeur?: string | null;
          edition?: string | null;
          ere?: Database["sega"]["Enums"]["ere_sega"];
          id?: string;
          image_path?: string | null;
          image_url?: string | null;
          lien_officiel?: string | null;
          marche?: Database["sega"]["Enums"]["marche"];
          numero?: number | null;
          reference?: string | null;
          slug?: string;
          titre?: string;
          titre_original?: string | null;
          updated_at?: string;
        };
        Relationships: [];
      };
      possessions: {
        Row: {
          cree_le: string;
          objet_id: string;
          region: Database["sega"]["Enums"]["marche"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cree_le?: string;
          objet_id: string;
          region: Database["sega"]["Enums"]["marche"];
          user_id?: string;
        };
        Update: {
          cree_le?: string;
          objet_id?: string;
          region?: Database["sega"]["Enums"]["marche"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "possessions_objet_id_fkey";
            columns: ["objet_id"];
            isOneToOne: false;
            referencedRelation: "objets";
            referencedColumns: ["id"];
          },
        ];
      };
      profils: {
        Row: {
          cree_le: string;
          pseudo: string;
          role: Database["sega"]["Enums"]["role_compte"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cree_le?: string;
          pseudo: string;
          role?: Database["sega"]["Enums"]["role_compte"];
          user_id: string;
        };
        Update: {
          cree_le?: string;
          pseudo?: string;
          role?: Database["sega"]["Enums"]["role_compte"];
          user_id?: string;
        };
        Relationships: [];
      };
      sorties: {
        Row: {
          date_sortie: string | null;
          image_path: string | null;
          objet_id: string;
          reference: string | null;
          region: Database["sega"]["Enums"]["marche"];
          source: string | null;
          titre: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          date_sortie?: string | null;
          image_path?: string | null;
          objet_id: string;
          reference?: string | null;
          region: Database["sega"]["Enums"]["marche"];
          source?: string | null;
          titre?: string | null;
          updated_at?: string;
        };
        Update: {
          date_sortie?: string | null;
          image_path?: string | null;
          objet_id?: string;
          reference?: string | null;
          region?: Database["sega"]["Enums"]["marche"];
          source?: string | null;
          titre?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "sorties_objet_id_fkey";
            columns: ["objet_id"];
            isOneToOne: false;
            referencedRelation: "objets";
            referencedColumns: ["id"];
          },
        ];
      };
      souhaits: {
        Row: {
          cree_le: string;
          objet_id: string;
          region: Database["sega"]["Enums"]["marche"];
          user_id: string;
        };
        ComputedFields: never;
        Insert: {
          cree_le?: string;
          objet_id: string;
          region: Database["sega"]["Enums"]["marche"];
          user_id?: string;
        };
        Update: {
          cree_le?: string;
          objet_id?: string;
          region?: Database["sega"]["Enums"]["marche"];
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "souhaits_objet_id_fkey";
            columns: ["objet_id"];
            isOneToOne: false;
            referencedRelation: "objets";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      est_proprietaire: { Args: Record<PropertyKey, never>; Returns: boolean };
    };
    Enums: {
      categorie_objet:
        | "sg-1000"
        | "master-system"
        | "mega-drive"
        | "game-gear"
        | "mega-cd-32x"
        | "saturn"
        | "dreamcast"
        | "arcade"
        | "multi";
      ere_sega:
        | "sonic"
        | "yakuza"
        | "phantasy-star"
        | "shining"
        | "persona-atlus"
        | "virtua"
        | "streets-of-rage"
        | "shinobi"
        | "arcade-classics"
        | "autre";
      marche: "JAP" | "US" | "EU";
      role_compte: "proprietaire" | "collectionneur";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "sega">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema["Tables"] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema["Enums"] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  sega: {
    Enums: {
      categorie_objet: [
        "sg-1000",
        "master-system",
        "mega-drive",
        "game-gear",
        "mega-cd-32x",
        "saturn",
        "dreamcast",
        "arcade",
        "multi",
      ],
      ere_sega: [
        "sonic",
        "yakuza",
        "phantasy-star",
        "shining",
        "persona-atlus",
        "virtua",
        "streets-of-rage",
        "shinobi",
        "arcade-classics",
        "autre",
      ],
      marche: ["JAP", "US", "EU"],
      role_compte: ["proprietaire", "collectionneur"],
    },
  },
} as const;
