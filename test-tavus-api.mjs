import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());

const apiKey = process.env.TAVUS_API_KEY;
const palId = process.env.TAVUS_PAL_ID;

if (!apiKey || !palId) {
  console.error("FAIL: Set TAVUS_API_KEY and TAVUS_PAL_ID before running this smoke test.");
  process.exit(1);
}

const response = await fetch("https://tavusapi.com/v2/conversations", {
  method: "POST",
  headers: { "Content-Type": "application/json", "x-api-key": apiKey },
  body: JSON.stringify({ pal_id: palId, test_mode: true }),
  signal: AbortSignal.timeout(20_000),
});

if (!response.ok) {
  console.error(`FAIL: Tavus returned HTTP ${response.status}; response details were withheld.`);
  process.exit(1);
}

const result = await response.json();
const validId = typeof result.conversation_id === "string" && /^[A-Za-z0-9_-]{6,100}$/.test(result.conversation_id);
let validUrl = false;
try {
  const url = new URL(result.conversation_url);
  validUrl = url.protocol === "https:" && url.hostname.endsWith(".daily.co");
} catch { /* Asserted below without printing the response. */ }

if (!validId || !validUrl || result.status !== "ended") {
  console.error("FAIL: Tavus test-mode response did not contain an ended conversation ID and join URL.");
  process.exit(1);
}

console.log("PASS: Tavus created an ended test-mode conversation for the configured PAL.");
console.log("PASS: Response included a conversation ID and Daily conversation URL.");
console.log("PASS: Request omitted face_id and replica_id; API key was not printed.");
