import { NextResponse } from "next/server";

export const APTITUDE_MIGRATION = "20261130010000_aptitude_practice.sql";

export function aptitudeDatabaseError(table: string, operation: string, error: { code?: string | null; message?: string | null }) {
  const code = error.code || "unknown";
  const message = error.message || "Database request failed.";
  console.error("[aptitude] database operation failed", { table, operation, code, message });
  const missingSchema = ["42P01", "42703", "PGRST204", "PGRST205"].includes(code);
  return NextResponse.json({
    error: missingSchema
      ? `Aptitude progress storage is not ready. Apply ${APTITUDE_MIGRATION} in Supabase SQL Editor.`
      : `Could not ${operation} in Aptitude. Retry, and check server logs if the error continues.`,
    code: missingSchema ? "APTITUDE_MIGRATION_REQUIRED" : "APTITUDE_DATABASE_ERROR",
    ...(process.env.NODE_ENV !== "production" ? { diagnostic: { code, message } } : {}),
  }, { status: 503, headers: { "Cache-Control": "no-store" } });
}
