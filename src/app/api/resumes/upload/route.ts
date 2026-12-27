import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isServerSupabaseConfigured } from "@/lib/supabase/server";
import { limited } from "@/lib/resilience/rate-limit";
import { isResumeFile, parseResume, resumeMimeType } from "@/lib/resume/resume-parser";
import { GeminiService } from "@/lib/gemini";
import { persistResumeUpload, ResumeUploadPersistenceError } from "@/lib/resume/persist-upload";

export async function GET() {
  if (!isServerSupabaseConfigured()) return NextResponse.json({ resumes: [] });
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to view saved resumes." }, { status: 401 });
  const { data, error } = await supabase.from("resumes").select("*").eq("user_id", user.id).order("created_at", { ascending: false });
  if (error) return NextResponse.json({ error: "Could not load saved resumes." }, { status: 503 });
  return NextResponse.json({ resumes: data || [] }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: NextRequest) {
  try {
    if (!isServerSupabaseConfigured()) return NextResponse.json({ error: "Resume storage is not configured." }, { status: 503 });
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Sign in before uploading a resume." }, { status: 401 });
    const form = await request.formData();
    const entry = form.get("file") || form.get("resume");
    const file = entry instanceof File ? entry : null;
    if (!file) return NextResponse.json({ error: "Choose a PDF or DOCX resume." }, { status: 400 });
    const mimeType = resumeMimeType(file.name, file.type);
    if (!mimeType) return NextResponse.json({ error: "Supported resume formats are PDF and DOCX." }, { status: 400 });
    if (file.size < 1 || file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "Resume files must be 5 MB or smaller." }, { status: 413 });

    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isResumeFile(mimeType, bytes)) return NextResponse.json({ error: "This file is not a readable PDF or DOCX. Save it again and retry." }, { status: 400 });
    const tooMany = await limited("resume-upload", user.id, "Too many uploads.");
    if (tooMany) return tooMany;
    const parsed = await parseResume(file.name, mimeType, bytes);
    const { resume } = await persistResumeUpload(supabase, {
      userId: user.id,
      fileName: file.name,
      fileSize: file.size,
      mimeType,
      bytes,
      parsedSummary: parsed.summary,
    });
    return NextResponse.json({ success: true, resume }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof ResumeUploadPersistenceError) {
      const message = error.stage === "storage"
        ? "Could not store the resume in the private bucket."
        : "Could not save the resume record.";
      return NextResponse.json({ error: message, cleanupSucceeded: error.cleanupSucceeded }, { status: 503 });
    }
    const safe = GeminiService.sanitizeError(error);
    return NextResponse.json({ error: safe.message }, { status: safe.status });
  }
}
