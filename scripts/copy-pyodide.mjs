/** Copies the Python runtime into public/, so that Python runs in the browser without a third-party CDN. */
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const from = join(root, "node_modules/pyodide"), to = join(root, "public/pyodide");
if (existsSync(from)) {
  mkdirSync(to, { recursive: true });
  for (const name of ["pyodide.mjs", "pyodide.asm.mjs", "pyodide.asm.wasm", "python_stdlib.zip", "pyodide-lock.json"]) copyFileSync(join(from, name), join(to, name));
}
