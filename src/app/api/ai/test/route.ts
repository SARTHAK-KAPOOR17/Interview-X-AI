import { NextRequest, NextResponse } from "next/server";
import { GeminiService } from "@/lib/gemini";
import { addressOf, limited } from "@/lib/resilience/rate-limit";

/**
 * POST /api/ai/test
 * Tests server-side Google Gemini connectivity using official @google/genai SDK
 */
export async function POST(req: NextRequest) {
  // Every call costs Gemini quota, and this route works without an account.
  const tooMany = await limited("ai-test", addressOf(req), "Too many AI requests.");
  if (tooMany) return tooMany;
  let requestedModel: string = GeminiService.PRIMARY_MODEL;

  try {
    let body: any = {};
    try {
      body = await req.json();
    } catch {
      // Body is optional
    }

    if (body.model) {
      requestedModel = body.model;
    }
    const timeoutMs = typeof body.timeoutMs === "number" ? body.timeoutMs : 60000;
    const allowFallback = body.allowFallback !== false;

    const result = await GeminiService.testConnectivity({
      model: requestedModel,
      timeoutMs,
      allowFallback,
    });

    return NextResponse.json({
      success: true,
      message: "Successfully connected to Google Gemini API",
      provider: result.provider,
      configuredModel: result.configuredModel,
      actualModel: result.actualModel,
      isFallback: result.isFallback,
      fallbackReason: result.fallbackReason,
      model: result.actualModel,
      latencyMs: result.latencyMs,
      sampleResponse: result.responseText,
      timestamp: result.timestamp,
    });
  } catch (error: any) {
    const sanitized = GeminiService.sanitizeError(error);
    
    return NextResponse.json(
      {
        success: false,
        configuredModel: requestedModel || GeminiService.PRIMARY_MODEL,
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
