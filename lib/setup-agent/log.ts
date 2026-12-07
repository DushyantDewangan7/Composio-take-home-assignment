import type { RunLogEntry } from "./types";

const pathOnly = (url: string) => {
  try {
    const u = new URL(url);
    return `${u.origin}${u.pathname}`;
  } catch {
    return url.split("?")[0];
  }
};

/** A readable run log. URLs keep origin + path only (no codes, states or tokens from query strings). */
export function logToMarkdown(app: string, entries: RunLogEntry[]): string {
  const lines = [`# OAuth Setup Agent run: ${app}`, "", `Exported ${new Date().toISOString()}`, "", "| Time (UTC) | Page | What | Result |", "|---|---|---|---|"];
  for (const e of entries) {
    const cell = (s: string) => s.replace(/\|/g, "\|").replace(/\n/g, " ");
    lines.push(`| ${e.at.slice(11, 19)} | ${cell(pathOnly(e.url))} | ${cell(`${e.kind}: ${e.detail}`)} | ${cell(e.result ?? "")}${e.model ? ` (${e.model})` : ""} |`);
  }
  return lines.join("\n") + "\n";
}

export function sanitizeLog(entries: RunLogEntry[]): RunLogEntry[] {
  return entries.map((e) => ({ ...e, url: pathOnly(e.url) }));
}
