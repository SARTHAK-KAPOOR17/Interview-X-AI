import "server-only";
import { NextResponse } from "next/server";
import { CodingRequestError } from "@/lib/coding/session-auth";

export const noStore = { headers: { "Cache-Control": "no-store" } };
export const reply = (value: unknown, status = 200) => NextResponse.json(value, { status, ...noStore });
/** For answers that are the same for everybody. The CDN keeps them, so most requests never reach the server. */
export const replyCached = (value: unknown, browserSeconds: number, cdnSeconds: number) => NextResponse.json(value, { headers: { "Cache-Control": `public, max-age=${browserSeconds}, s-maxage=${cdnSeconds}, stale-while-revalidate=${cdnSeconds}` } });
export const refuse = (error: string, status = 400) => reply({ error }, status);
export const isUuid = (value: unknown): value is string => typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

/** Every failure becomes JSON with a message a person can act on. */
export async function handle(action: string, run: () => Promise<Response>) {
  try { return await run(); }
  catch (error) {
    if (error instanceof CodingRequestError) return refuse(error.message, error.status);
    if (error instanceof SyntaxError) return refuse("The request was not valid JSON.");
    const message = error instanceof Error ? error.message : "Unknown failure";
    console.error(`[coding-practice] ${action} failed`, { message });
    return refuse(/credentials are missing/.test(message) ? "The database is not configured on the server." : `Could not ${action}. Retry in a moment.`, 503);
  }
}
