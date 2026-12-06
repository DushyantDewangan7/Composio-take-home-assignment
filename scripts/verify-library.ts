/**
 * Fetch the source of every official / docs-disagree claim with the same reader the
 * live agent uses, and check the quote is really on the page.
 * Usage: npm run verify:library            (all guides)
 *        npm run verify:library -- gmail   (one guide)
 * Writes evidence/library-quote-check.csv. Pages are cached in .cache/pages for 24 h.
 */
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, statSync, writeFileSync, existsSync } from "node:fs";
import path from "node:path";
import { Guide } from "../lib/guide-schema";
import { quoteMatches } from "../lib/quotes";
import { readPage } from "../lib/reader";

const CACHE = path.join(process.cwd(), ".cache", "pages");
const DAY = 24 * 3600 * 1000;

async function cachedRead(url: string): Promise<string | null> {
  mkdirSync(CACHE, { recursive: true });
  const file = path.join(CACHE, createHash("sha1").update(url).digest("hex") + ".txt");
  if (existsSync(file) && Date.now() - statSync(file).mtimeMs < DAY) return readFileSync(file, "utf8");
  const r = await readPage(url, 25000);
  if (!r.ok) {
    console.log(`  ! could not read ${url}: ${r.reason}`);
    return null;
  }
  writeFileSync(file, r.text);
  return r.text;
}

async function main() {
  const only = process.argv[2];
  const ids = only ? [only] : ["meta-ads", "gmail", "github", "notion", "slack", "hubspot"];
  const rows = ["guide,claimId,url,matched,checkedOn"];
  const today = new Date().toISOString().slice(0, 10);
  let pass = 0;
  let fail = 0;
  for (const id of ids) {
    const g = Guide.parse((await import(`../data/guides/${id}.ts`)).default);
    console.log(`\n${g.app.name}`);
    for (const c of g.claims) {
      if (c.label !== "official" && c.label !== "docs-disagree") continue;
      for (const s of c.sources) {
        if (!s.quote.trim()) continue;
        const text = await cachedRead(s.url);
        const ok = text !== null && quoteMatches(s.quote, text);
        ok ? pass++ : fail++;
        rows.push([id, c.id, s.url, ok ? "yes" : "no", today].join(","));
        if (!ok) console.log(`  FAIL ${c.id} ${s.url}\n       "${s.quote.slice(0, 120)}"`);
      }
    }
  }
  mkdirSync("evidence", { recursive: true });
  const out = only ? `evidence/library-quote-check-${only}.csv` : "evidence/library-quote-check.csv";
  writeFileSync(out, rows.join("\n") + "\n");
  console.log(`\n${pass} quotes matched, ${fail} did not. Wrote ${out}`);
  if (fail) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
