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
  let requestedModel: string = GeminiService.PRIMARY_MODEL;

  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // Allow empty body with sensible defaults
    }

    if (body.model) {
      requestedModel = body.model;
    }

    const {
      candidateName,
      roleTitle,
      experienceLevel,
      durationMinutes,
      companyOrTeam,
      interviewerName,
      keyFocusAreas,
      totalRounds,
      model,
      allowFallback,
    } = body;

    const introResult = await GeminiService.generateIntroduction(
      {
        candidateName,
        roleTitle,
        experienceLevel,
        durationMinutes,
        companyOrTeam,
        interviewerName,
        keyFocusAreas,
        totalRounds,
      },
      {
        model: model || GeminiService.PRIMARY_MODEL,
        allowFallback: allowFallback !== false,
      }
    );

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
