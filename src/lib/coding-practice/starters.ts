import type { CodingLanguageKey } from "@/lib/coding/types";
import { generateAdditionalStarter, generateCStarter, generateNativeStarter, supportsLanguage } from "./native-runners.ts";
import type { PublicProblem, ValueType } from "./types";

/** These run in the browser. The others need the code server. */
export const BROWSER_LANGUAGES = ["javascript", "typescript", "python"] as const;
export type BrowserLanguage = (typeof BROWSER_LANGUAGES)[number];
export const isBrowserLanguage = (key: string): key is BrowserLanguage => (BROWSER_LANGUAGES as readonly string[]).includes(key);
export const LANGUAGE_LABEL: Record<CodingLanguageKey, string> = { javascript: "JavaScript", typescript: "TypeScript", python: "Python", cpp: "C++", java: "Java", c: "C", go: "Go", csharp: "C#", rust: "Rust", php: "PHP" };

const PY_WORDS = new Set(["from", "in", "is", "not", "and", "or", "pass", "lambda", "global", "class", "def", "del", "with", "as", "try", "import", "return", "yield", "if", "else", "for", "while"]);
export const snake = (name: string) => { const text = name.replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase(); return PY_WORDS.has(text) ? `${text}_` : text; };
const TS: Record<ValueType, string> = { int: "number", double: "number", bool: "boolean", string: "string", "int[]": "number[]", "bool[]": "boolean[]", "double[]": "number[]", "string[]": "string[]", "int[][]": "number[][]", "string[][]": "string[][]", list: "ListNode | null", tree: "TreeNode | null" };
const PY: Record<ValueType, string> = { int: "int", double: "float", bool: "bool", string: "str", "int[]": "list[int]", "bool[]": "list[bool]", "double[]": "list[float]", "string[]": "list[str]", "int[][]": "list[list[int]]", "string[][]": "list[list[str]]", list: "ListNode | None", tree: "TreeNode | None" };

type Shape = Pick<PublicProblem, "name" | "params" | "result">;
function nodeNote({ params, result }: Shape, mark: string) {
  const types = [...params.map((p) => p.type), result];
  return [types.includes("list") && `${mark} ListNode has val and next.`, types.includes("tree") && `${mark} TreeNode has val, left and right.`].filter(Boolean).map((line) => `${line}\n`).join("");
}

export function starterFor(problem: Shape, language: CodingLanguageKey): string {
  const { name, params, result } = problem;
  if (language === "javascript") return `${nodeNote(problem, "//")}/**\n${params.map((p) => ` * @param {${TS[p.type]}} ${p.name}\n`).join("")} * @returns {${TS[result]}}\n */\nfunction ${name}(${params.map((p) => p.name).join(", ")}) {\n  \n}\n`;
  if (language === "typescript") return `${nodeNote(problem, "//")}function ${name}(${params.map((p) => `${p.name}: ${TS[p.type]}`).join(", ")}): ${TS[result]} {\n  \n}\n`;
  if (language === "python") return `${nodeNote(problem, "#")}def ${snake(name)}(${params.map((p) => `${snake(p.name)}: ${PY[p.type]}`).join(", ")}) -> ${PY[result]}:\n    \n`;
  if (!supportsLanguage(problem, language)) return "";
  if (language === "c") return generateCStarter(problem);
  if (language === "cpp" || language === "java") return generateNativeStarter(problem, language);
  return generateAdditionalStarter(problem, language);
}
