/** Lets plain Node load the app's server modules: resolves "@/", missing extensions and "server-only". */
import { existsSync, readFileSync, statSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const src = new URL("../../src/", import.meta.url);
const fakes = new Map([["@/lib/supabase/admin", new URL("./fake-supabase.mjs", import.meta.url).href]]);
// Node 26 dropped the "transform" mode of stripTypeScriptTypes, which parameter properties need.
const compile = (code) => ts.transpileModule(code, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext } }).outputText;
const isFile = (url) => { const path = fileURLToPath(url); return existsSync(path) && statSync(path).isFile(); };

registerHooks({
  resolve(specifier, context, next) {
    if (specifier === "server-only") return { url: "data:text/javascript,", shortCircuit: true };
    if (specifier === "next/server" || specifier === "next/headers") return next(`${specifier}.js`, context);
    if (fakes.has(specifier)) return next(fakes.get(specifier), context);
    const base = specifier.startsWith("@/") ? new URL(specifier.slice(2), src) : specifier.startsWith(".") && context.parentURL?.startsWith(src.href) ? new URL(specifier, context.parentURL) : null;
    if (!base) return next(specifier, context);
    const found = [base.href, `${base.href}.ts`, `${base.href}/index.ts`].find((href) => isFile(new URL(href)));
    return next(found || specifier, context);
  },
  load(url, context, next) {
    if (!url.startsWith(src.href) || !/\.ts(\?|$)/.test(url)) return next(url, context);
    return { format: "module", shortCircuit: true, source: compile(readFileSync(fileURLToPath(url.split("?")[0]), "utf8")) };
  },
});
