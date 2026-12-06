/**
 * Quote matching shared by the live agent's check step and scripts/verify-library.ts.
 * A quote passes when, after normalising both sides, it appears in the page text
 * the model (or the author) actually saw.
 */
export function normalizeText(s: string): string {
  return s
    .replace(/[\u200B-\u200D\uFEFF]/g, "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1") // markdown links -> link text
    .replace(/[‘’‚‛′]/g, "'")
    .replace(/[“”„‟″]/g, '"')
    .replace(/[‐‑‒–—―−]/g, "-")
    .replace(/\\([\\`*_{}[\]()#+\-.!|>])/g, "$1") // markdown escapes such as \_ or \*
    .replace(/[*_`#>|]+/g, " ")
    .replace(/\u00A0/g, " ")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

/** Parts of a quote split on an ellipsis must each appear, in order. Short fragments do not count. */
export function quoteMatches(quote: string, pageText: string): boolean {
  const page = normalizeText(pageText);
  const parts = quote
    .split(/\.\.\.|…|\[\.\.\.\]/)
    .map((p) => normalizeText(p).replace(/^[\s.,;:'"-]+|[\s.,;:'"-]+$/g, ""))
    .filter((p) => p.length > 0);
  if (parts.length === 0) return false;
  if (parts.reduce((n, p) => n + p.length, 0) < 12) return false;
  let from = 0;
  for (const p of parts) {
    const at = page.indexOf(p, from);
    if (at < 0) return false;
    from = at + p.length;
  }
  return true;
}

const DIGIT = /[0-9]/;
/** True when a number in the page runs on past position i (going in direction step): "1|5", "1.|5". */
function numberRunsOn(page: string, i: number, step: 1 | -1): boolean {
  const c = page[i];
  if (c === undefined) return false;
  if (DIGIT.test(c)) return true;
  return (c === "." || c === ",") && DIGIT.test(page[i + step] ?? "");
}

/**
 * The stricter check for quotes a model wrote, which must be one contiguous passage. An ellipsis
 * fails (stitched fragments can flip the meaning), and a number at either end of the quote must not
 * be part of a longer number on the page: "5 business days" does not match "15 business days".
 * scripts/verify-library.ts keeps quoteMatches: hand-checked library quotes use ellipses on purpose.
 */
export function quoteMatchesContiguous(quote: string, pageText: string): boolean {
  if (/\.\.\.|…/.test(quote)) return false;
  const q = normalizeText(quote).replace(/^[\s.,;:'"-]+|[\s.,;:'"-]+$/g, "");
  if (q.length < 12) return false;
  const page = normalizeText(pageText);
  for (let at = page.indexOf(q); at >= 0; at = page.indexOf(q, at + 1)) {
    const end = at + q.length;
    const startClash = DIGIT.test(q[0]) && numberRunsOn(page, at - 1, -1);
    const endClash = DIGIT.test(q[q.length - 1]) && numberRunsOn(page, end, 1);
    if (!startClash && !endClash) return true;
  }
  return false;
}
