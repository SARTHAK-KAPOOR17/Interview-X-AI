import { NextRequest, NextResponse } from "next/server";
import { GeminiService } from "@/lib/gemini";
import { addressOf, limited } from "@/lib/resilience/rate-limit";

/**
 * POST /api/ai/generate-introduction
 * Generates an authoritative, personalized introduction spoken by the InterviewX AI avatar
 */
export async function POST(req: NextRequest) {
  // Every call costs Gemini quota, and this route works without an account.
  const tooMany = await limited("ai-introduction", addressOf(req), "Too many AI requests.");
  if (tooMany) return tooMany;
  // The server chooses the model, so nobody can pick an expensive one.
  const requestedModel: string = GeminiService.PRIMARY_MODEL;

  try {
    const value: unknown = await req.json().catch(() => null);
    const body = value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
    const text = (key: string, longest: number) => typeof body[key] === "string" ? body[key].trim().slice(0, longest) || undefined : undefined;
    const whole = (key: string, most: number) => Number.isInteger(body[key]) && Number(body[key]) > 0 ? Math.min(most, Number(body[key])) : undefined;

    const introResult = await GeminiService.generateIntroduction({
      candidateName: text("candidateName", 80),
      roleTitle: text("roleTitle", 120),
      experienceLevel: text("experienceLevel", 80),
      durationMinutes: whole("durationMinutes", 60),
      totalRounds: whole("totalRounds", 12),
      keyFocusAreas: Array.isArray(body.keyFocusAreas) ? body.keyFocusAreas.filter((area): area is string => typeof area === "string").slice(0, 12).map((area) => area.slice(0, 80)) : undefined,
    }, { model: requestedModel, allowFallback: true });

    return NextResponse.json({
      success: true,
      introduction: introResult,
      configuredModel: introResult.configuredModel,
      actualModel: introResult.actualModel,
      isFallback: introResult.isFallback,
      fallbackReason: introResult.fallbackReason,
      model: introResult.actualModel,
      generatedAt: new Date().toISOString(),
    });
  } catch (error: any) {
    const sanitized = GeminiService.sanitizeError(error);

    return NextResponse.json(
      {
        success: false,
        configuredModel: requestedModel,
        actualModel: null,
        isFallback: false,
        error: {
          code: sanitized.code,
          message: sanitized.message,
          suggestion: sanitized.suggestion,
        },
      },
      { status: sanitized.status }
    );
  }
}
