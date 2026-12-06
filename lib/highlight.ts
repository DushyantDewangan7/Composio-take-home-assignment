import "server-only";
import { createHighlighter, type Highlighter } from "shiki";

export type CodeLang = "typescript" | "python" | "bash" | "json";

let highlighter: Promise<Highlighter> | null = null;

/** Highlight on the server once per snippet; the browser only receives HTML. */
export async function highlight(code: string, lang: CodeLang): Promise<string> {
  highlighter ??= createHighlighter({ themes: ["github-light"], langs: ["typescript", "python", "bash", "json"] });
  const h = await highlighter;
  return h.codeToHtml(code.trimEnd(), { lang, theme: "github-light" });
}
