import { build } from "esbuild";

// One file for the worker. It runs beside the web app's node_modules, which hold the queue client.
await build({
  entryPoints: ["src/worker/main.ts"],
  outfile: "dist/worker.mjs",
  bundle: true, platform: "node", target: "node24", format: "esm", minify: false,
  external: ["@platformatic/kafka"],
  // This package only stops code from reaching a browser, which a worker does not have.
  alias: { "server-only": "./src/worker/nothing.ts" },
  banner: { js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);' },
  logLevel: "warning",
});
