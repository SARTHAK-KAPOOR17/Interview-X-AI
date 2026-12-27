import { connection } from "next/server";
import { reply, replyCached } from "@/lib/coding-practice/api";
import { getSupportedCodingLanguages } from "@/lib/coding/judge0";

/** Languages the code server offers. An empty list is normal when it is down: the browser languages still work. */
export async function GET() {
  await connection();
  const languages = await getSupportedCodingLanguages().catch((error: unknown) => {
    // Running without a code server is a choice, not a failure.
    if (process.env.JUDGE0_API_URL?.trim()) console.error("[coding-practice] language list failed", { message: error instanceof Error ? error.message : "unknown" });
    return [];
  });
  // An empty list means the code server is down. That must not be remembered.
  return languages.length ? replyCached({ languages: languages.map((item) => item.key) }, 60, 300) : reply({ languages: [] });
}
