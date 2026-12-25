export async function readPracticeApiResponse(response: Pick<Response, "ok" | "status" | "json">): Promise<unknown> {
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
      ? payload.error
      : `Coding Practice request failed (${response.status}).`;
    throw new Error(message);
  }
  if (payload === null || typeof payload !== "object") throw new Error("Coding Practice returned an invalid response. Retry the request.");
  return payload;
}

export function isJudge0ExecutionResponse(value: unknown): value is { status: { id: number; description: string }; token?: string; stdout?: string | null; stderr?: string | null; compile_output?: string | null; message?: string | null; time?: string | null; memory?: number | null } {
  if (!value || typeof value !== "object") return false;
  const response = value as { status?: unknown; token?: unknown };
  const status = response.status;
  return Boolean(status && typeof status === "object" && Number.isInteger((status as { id?: unknown }).id) && typeof (status as { description?: unknown }).description === "string");
}
