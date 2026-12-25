import { NextResponse } from "next/server";

export const CODING_PRACTICE_MIGRATION = "20261128070000_coding_practice.sql";

type DatabaseError = { code?: string | null; message?: string | null; details?: string | null };

export function practiceDatabaseError(scope: string, table: string, operation: string, error: DatabaseError) {
  const code = error.code || "unknown";
  const message = error.message || "Database request failed.";
  console.error(`[${scope}] database operation failed`, { table, operation, code, message });
  const missingSchema = ["42P01", "42703", "PGRST204", "PGRST205"].includes(code);
  return NextResponse.json({
    error: missingSchema
      ? `Coding Practice database schema is missing or outdated. Apply ${CODING_PRACTICE_MIGRATION} in Supabase SQL Editor.`
      : `Could not ${operation} in Coding Practice. Retry, and check the server logs if the error continues.`,
    code: missingSchema ? "CODING_PRACTICE_MIGRATION_REQUIRED" : "CODING_PRACTICE_DATABASE_ERROR",
    ...(process.env.NODE_ENV !== "production" ? { diagnostic: { code, message } } : {}),
  }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
