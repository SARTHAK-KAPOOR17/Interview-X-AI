import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";

const RESUME_BUCKET = "resumes";

export type ResumeMetadata = {
  id: string;
  user_id: string;
  file_name: string;
  file_path: string;
  file_size: number;
  mime_type: string;
  storage_bucket: string;
  parsed_summary: string | null;
  truth_score: number | null;
  verified_claims_count: number | null;
  flagged_claims_count: number | null;
  is_active: boolean;
  created_at: string;
};

export class ResumeUploadPersistenceError extends Error {
  constructor(readonly stage: "storage" | "metadata", readonly cleanupSucceeded: boolean | null) {
    super(stage === "storage" ? "Resume storage upload failed." : "Resume metadata insert failed.");
    this.name = "ResumeUploadPersistenceError";
  }
}

type SupabaseDiagnostic = {
  code?: string;
  message?: string;
  details?: string | null;
  hint?: string | null;
  statusCode?: string;
};

function logSupabaseError(operation: string, error: SupabaseDiagnostic, sensitiveValues: string[]) {
  const redact = (value: string | null | undefined) => {
    let result = value || "";
    for (const sensitive of sensitiveValues) {
      if (sensitive) result = result.replaceAll(sensitive, "[redacted]");
    }
    return result;
  };

  console.error(`[resume-upload] ${operation} failed`, {
    code: error.code || error.statusCode || "unknown",
    message: redact(error.message),
    details: redact(error.details),
    hint: redact(error.hint),
  });
}

async function removeUploadedObject(client: SupabaseClient, filePath: string, sensitiveValues: string[]) {
  const { error: userCleanupError } = await client.storage.from(RESUME_BUCKET).remove([filePath]);
  if (!userCleanupError) return true;
  logSupabaseError("authenticated Storage cleanup", userCleanupError, sensitiveValues);

  // Retry cleanup with the server-only key for this generated owner-scoped
  // path if the user's Storage DELETE policy or session fails unexpectedly.
  try {
    const admin = createAdminClient();
    const { error: adminCleanupError } = await admin.storage.from(RESUME_BUCKET).remove([filePath]);
    if (!adminCleanupError) return true;
    logSupabaseError("server Storage cleanup", adminCleanupError, sensitiveValues);
  } catch (error) {
    console.error("[resume-upload] server Storage cleanup could not run", {
      name: error instanceof Error ? error.name : "UnknownError",
    });
  }
  return false;
}

export async function persistResumeUpload(
  client: SupabaseClient,
  input: {
    userId: string;
    fileName: string;
    fileSize: number;
    mimeType: string;
    bytes: Buffer;
    parsedSummary: string;
  },
): Promise<{ resume: ResumeMetadata; filePath: string }> {
  const safeName = input.fileName.replace(/[^a-zA-Z0-9._-]/g, "_");
  const filePath = `${input.userId}/${Date.now()}_${safeName}`;
  const sensitiveValues = [input.userId, input.fileName, filePath, input.parsedSummary];
  const { error: storageError } = await client.storage.from(RESUME_BUCKET).upload(filePath, input.bytes, {
    contentType: input.mimeType,
    upsert: false,
  });

  if (storageError) {
    logSupabaseError("Storage upload", storageError, sensitiveValues);
    // Do not delete on a failed upload response: an object-exists conflict can
    // refer to an earlier successful upload at the same timestamped path.
    throw new ResumeUploadPersistenceError("storage", null);
  }

  const { data, error: metadataError } = await client
    .from("resumes")
    .insert({
      user_id: input.userId,
      file_name: input.fileName,
      file_path: filePath,
      file_size: input.fileSize,
      mime_type: input.mimeType,
      storage_bucket: RESUME_BUCKET,
      parsed_summary: input.parsedSummary,
      // Keep evaluation fields NULL until they have real evidence.
      truth_score: null,
      verified_claims_count: null,
      flagged_claims_count: null,
      is_active: true,
    })
    .select("*")
    .single();

  if (metadataError || !data) {
    if (metadataError) logSupabaseError("resume metadata insert", metadataError, sensitiveValues);
    const cleanupSucceeded = await removeUploadedObject(client, filePath, sensitiveValues);
    throw new ResumeUploadPersistenceError("metadata", cleanupSucceeded);
  }

  const { error: deactivateError } = await client
    .from("resumes")
    .update({ is_active: false })
    .eq("user_id", input.userId)
    .neq("id", data.id);
  if (deactivateError) logSupabaseError("previous active resume update", deactivateError, sensitiveValues);

  return { resume: data as ResumeMetadata, filePath };
}
