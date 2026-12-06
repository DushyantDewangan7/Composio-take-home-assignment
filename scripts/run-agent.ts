/**
 * Run the live agent from the terminal, step by step, exactly as the browser does.
 * Usage: npm run agent -- "Miro" [--who team|customers] [--access read|write|readwrite] [--task "..."]
 * Reads keys from .env.local. Writes the finished guide to .agent-runs/<id>.json.
 */
import { mkdirSync, writeFileSync } from "node:fs";

try {
  process.loadEnvFile(".env.local");
} catch {
  /* no .env.local: library-only keys */
}

async function main() {
  const { advanceJob, createJob, loadGeneratedGuide } = await import("../lib/agent/runner");
  const { computeHeadline } = await import("../lib/headline");
  const args = process.argv.slice(2);
  const input = args.find((a, i) => !a.startsWith("--") && !args[i - 1]?.startsWith("--"));
  if (!input) throw new Error('Usage: npm run agent -- "App name or URL" [--who customers] [--task "..."]');
  const opt = (name: string, fallback: string) => {
    const i = args.indexOf(`--${name}`);
    return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
  };
  const whoConnects = opt("who", "customers") as "team" | "customers";
  const access = opt("access", "read") as "read" | "write" | "readwrite";
  const task = opt("task", "");

  const t0 = Date.now();
  let job = await createJob({ input, whoConnects, access, task });
  let shown = 0;
  while (job.status === "running" || job.status === "waiting") {
    if (job.waitUntil && job.waitUntil > Date.now()) {
      console.log(`  waiting ${Math.ceil((job.waitUntil - Date.now()) / 1000)} s: ${job.notice?.message ?? ""}`);
      await new Promise((r) => setTimeout(r, job.waitUntil! - Date.now()));
    }
    job = (await advanceJob(job.id))!;
    for (const l of job.log.slice(shown)) console.log(`${l.status.padEnd(7)} ${l.name.padEnd(9)} ${(l.ms / 1000).toFixed(1).padStart(5)} s  ${l.note}`);
    shown = job.log.length;
  }
  console.log(`\n${job.status.toUpperCase()} in ${((Date.now() - t0) / 1000).toFixed(1)} s`);
  if (job.error) console.log(`${job.error.code}: ${job.error.message}`);
  if (job.guideId) {
    const guide = await loadGeneratedGuide(job.guideId);
    if (guide) {
      mkdirSync(".agent-runs", { recursive: true });
      writeFileSync(`.agent-runs/${job.guideId}.json`, JSON.stringify(guide, null, 2));
      if (guide.status !== "partial") for (const u of guide.useCases) {
        const h = computeHeadline(guide, u.id);
        console.log(`[${u.id}] ${h.verdict.title} | ${h.difficulty.text} | wait ${h.wait.text} | blockers ${h.blockers.text}`);
      }
      if (guide.run) console.log(`Quotes matched: ${guide.run.quotesMatched} of ${guide.run.quotesTotal}`);
      console.log(`Saved .agent-runs/${job.guideId}.json (in-memory store: the page link only works if Redis is configured)`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
