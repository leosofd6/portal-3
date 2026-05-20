// Placeholder. Replace with output of `npm run db:types` once
// db/schema.sql is populated in Supabase.
//
// While this stub is in place the Tables map is intentionally open so
// existing queries compile. Once real types are generated, every call
// becomes strictly typed automatically.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

type Row = { [column: string]: unknown };

type GenericTable = {
  Row: Row;
  Insert: Row;
  Update: Row;
  Relationships: never[];
};

export type Database = {
  public: {
    Tables: { [tableName: string]: GenericTable };
    Views: { [viewName: string]: { Row: Row; Relationships: never[] } };
    Functions: {
      [functionName: string]: {
        Args: Row;
        Returns: unknown;
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};
