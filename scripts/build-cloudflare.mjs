// Builds the app for Cloudflare Workers into .open-next. Needs Linux or macOS, see scripts/cloudflare.sh.
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { securityHeaders } from "../src/lib/security/headers.ts";

// The adapter renames some components while it packs them. React then no longer recognises them and shows the page's
// live part late, with an error. Fixed by https://github.com/opennextjs/opennextjs-cloudflare/pull/1541, but not released yet.
const packer = "node_modules/@opennextjs/cloudflare/dist/cli/build/bundle-server.js", line = "minifyIdentifiers: false,";
const source = readFileSync(packer, "utf8");
if (!source.includes("keepNames")) {
  if (source.split(line).length !== 2) throw new Error("The adapter has changed. Check whether it still needs the fix for component names.");
  writeFileSync(packer, source.replace(line, `${line} keepNames: true,`));
}

const { status } = spawnSync("npx", ["opennextjs-cloudflare", "build"], { stdio: "inherit" });
if (status) process.exit(status);

// Cloudflare sends files without asking the app, so the headers from next.config.ts have to be repeated here.
const policy = { supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL, development: false };
const rules = {
  "/_next/static/*": [...securityHeaders({ ...policy, mayEval: true }), { key: "Cache-Control", value: "public, max-age=31536000, immutable" }],
  "/coding/*": securityHeaders({ ...policy, mayEval: true }),
  ...Object.fromEntries(["pyodide", "mediapipe", "avatar"].map((folder) => [`/${folder}/*`, [...securityHeaders(policy), { key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }]])),
};
writeFileSync(".open-next/assets/_headers", Object.entries(rules).map(([path, headers]) => `${path}\n${headers.map(({ key, value }) => `  ${key}: ${value}`).join("\n")}\n`).join("\n"));
