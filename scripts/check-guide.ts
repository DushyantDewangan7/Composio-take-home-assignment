/**
 * Validate one library guide and print what the page will show.
 * Usage: npm run check:guide -- meta-ads
 */
import { z } from "zod";
import { Guide, integrityProblems } from "../lib/guide-schema";
import { computeHeadline, DIFFICULTIES } from "../lib/headline";
import { lintUseCase } from "../lib/lint";

async function main() {
  const id = process.argv[2];
  if (!id) throw new Error("Usage: npm run check:guide -- <guide-id>");
  const mod = await import(`../data/guides/${id}.ts`);
  const parsed = Guide.safeParse(mod.default);
  if (!parsed.success) {
    console.log("SCHEMA ERRORS\n" + z.prettifyError(parsed.error));
    process.exit(1);
  }
  const g = parsed.data;
  const problems = integrityProblems(g);
  console.log(`${g.app.name}: ${g.steps.length} steps, ${g.claims.length} claims, ${g.docs.length} docs, ${g.videos.length} videos`);
  const labels: Record<string, number> = {};
  for (const c of g.claims) labels[c.label] = (labels[c.label] ?? 0) + 1;
  console.log("Claim labels:", labels);
  const docUrls = new Set(g.docs.map((d) => d.url));
  const orphan = g.claims.filter((c) => c.label === "official" && !c.sources.some((s) => docUrls.has(s.url)));
  if (orphan.length) console.log(`Note: ${orphan.length} official claims cite a page not listed in docs: ${orphan.map((c) => c.id).join(", ")}`);
  for (const u of g.useCases) {
    const h = computeHeadline(g, u.id);
    console.log(`\n[${u.id}] ${u.label} (${u.whoConnects}, ${u.access})`);
    console.log(`  Verdict:    ${h.verdict.title} — ${h.verdict.detail}`);
    console.log(`  Difficulty: ${h.difficulty.text} [${h.difficulty.label}] ${h.difficulty.detail}`);
    console.log(`  Your work:  ${h.work.text} [${h.work.label}] ${h.work.detail}`);
    console.log(`  Wait:       ${h.wait.text} [${h.wait.label}] ${h.wait.detail}`);
    console.log(`  Blockers:   ${h.blockers.text} [${h.blockers.label}] ${h.blockers.detail}`);
    console.log(`  Split:      agent ${h.split.agent}, drafts ${h.split.drafts}, you ${h.split.you}, provider ${h.split.provider}`);
    for (const l of h.founderSummary) console.log(`  > ${l}`);
    for (const w of lintUseCase(g, u)) console.log(`  LINT: ${w}`);
  }
  if (problems.length) {
    console.log(`\nINTEGRITY PROBLEMS (${problems.length})`);
    for (const p of problems) console.log("  - " + p);
    process.exit(1);
  }
  console.log(`\nOK. Difficulty ladder: ${DIFFICULTIES.join(" < ")}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
