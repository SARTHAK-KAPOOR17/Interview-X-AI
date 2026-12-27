import type { Monaco } from "@monaco-editor/react";

/** The editor draws on a canvas of its own and cannot read our CSS names, so the panel colours are repeated here. */
export function defineEditorThemes(monaco: Monaco) {
  const define = (name: string, base: "vs" | "vs-dark", panel: string, line: string, number: string, active: string) => monaco.editor.defineTheme(name, { base, inherit: true, rules: [], colors: { "editor.background": panel, "editorGutter.background": panel, "editor.lineHighlightBackground": line, "editor.lineHighlightBorder": "#00000000", "editorLineNumber.foreground": number, "editorLineNumber.activeForeground": active } });
  define("interviewx-light", "vs", "#ffffff", "#eef2f9", "#76839c", "#0d1526");
  define("interviewx-dark", "vs-dark", "#0f1a30", "#182642", "#6a7da3", "#f3f6fd");
}
