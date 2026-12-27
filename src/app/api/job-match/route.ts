import { NextRequest, NextResponse } from "next/server";
import { GeminiService } from "@/lib/gemini";
import { ADVERT_LIMITS, checkMatch, matchPrompt, readAdvert } from "@/lib/job-match/match";
import { limited } from "@/lib/resilience/rate-limit";
import { isResumeFile, resumeMimeType } from "@/lib/resume/resume-parser";
import { extractResumeText, removeContactDetails } from "@/lib/resume/resume-text";
import { createClient, isServerSupabaseConfigured } from "@/lib/supabase/server";

export const maxDuration = 60;
const refuse = (error: string, status: number) => NextResponse.json({ error }, { status, headers: { "Cache-Control": "no-store" } });

/** Compares a job advert with a resume. Neither is stored. */
export async function POST(request: NextRequest) {
  try {
    if (!isServerSupabaseConfigured()) return refuse("Sign-in is not set up on this server.", 503);
    const { data: { user } } = await (await createClient()).auth.getUser();
    if (!user) return refuse("Sign in to compare a job with your resume.", 401);

    const form = await request.formData().catch(() => null);
    const advert = readAdvert(form?.get("advert")), file = form?.get("resume");
    if (advert.length < ADVERT_LIMITS.least) return refuse("Paste the whole advert, with the part that says what they are looking for.", 400);
    if (advert.length > ADVERT_LIMITS.most) return refuse(`The advert is too long. Paste only the job itself, up to ${ADVERT_LIMITS.most.toLocaleString("en")} characters.`, 413);
    if (!(file instanceof File)) return refuse("Choose a PDF or DOCX resume first.", 400);
    const mimeType = resumeMimeType(file.name, file.type);
    if (!mimeType) return refuse("Supported resume formats are PDF and DOCX.", 400);
    if (file.size < 1 || file.size > 5 * 1024 * 1024) return refuse("Resume files must be 5 MB or smaller.", 413);
    const bytes = Buffer.from(await file.arrayBuffer());
    if (!isResumeFile(mimeType, bytes)) return refuse("This file is not a readable PDF or DOCX. Save it again and retry.", 400);

    const tooMany = await limited("job-match", user.id, "Too many comparisons.");
    if (tooMany) return tooMany;
    const text = await extractResumeText(mimeType, bytes).catch(() => null);
    if (!text) return refuse("There is no text in this file, only a picture. Save your resume from Word or Google Docs as a PDF and use that.", 422);
    const resume = removeContactDetails(text);
    const { value } = await GeminiService.generateStructured<unknown>(matchPrompt(advert, resume), { timeoutMs: 35_000, hedgeAfterMs: 10_000, temperature: 0.2 });
    const match = checkMatch(value, advert, resume);
    if (!match.requirements.length) return refuse("No requirements were found in this text. Paste the part of the advert that says what they are looking for.", 422);
    return NextResponse.json({ match, advert }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = GeminiService.sanitizeError(error);
    return refuse(safe.message, safe.status);
  }
}
