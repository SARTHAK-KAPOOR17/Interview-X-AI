// Copies the secrets the online app needs from .env.local to Cloudflare. It prints their names only.
//   npx wrangler login
//   node scripts/cloudflare-secrets.mjs
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

const values = parseEnv(readFileSync(".env.local", "utf8"));
// Addresses of this computer, such as the code runner's, would lead nowhere from there.
const names = ["GEMINI_API_KEY", "SUPABASE_SECRET_KEY", "GITHUB_TOKEN", "SIMLI_API_KEY", "TAVUS_API_KEY"].filter((name) => values[name]?.trim());
if (!names.length) { console.error("There are no secrets in .env.local."); process.exit(1); }
console.log(`Sending to Cloudflare: ${names.join(", ")}`);
const { status } = spawnSync(process.execPath, ["node_modules/wrangler/bin/wrangler.js", "secret", "bulk"], { input: JSON.stringify(Object.fromEntries(names.map((name) => [name, values[name].trim()]))), stdio: ["pipe", "inherit", "inherit"] });
process.exit(status ?? 1);
