import type { Guide, UseCase } from "./guide-schema";

const BROAD = /(write|manage|modify|send|admin|delete|full)/i;

/** Warnings code attaches to a use case. Shown on the guide; never hidden. */
export function lintUseCase(guide: Guide, useCase: UseCase, task = ""): string[] {
  const out: string[] = [];
  const path = useCase.stepIds
    .map((id) => guide.steps.find((s) => s.id === id))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));
  // A team-only path never faces the public-app assessment, and a path with an assessment step already covers it.
  const assessmentMissing =
    useCase.whoConnects === "customers" && !path.some((s) => s.gate === "security-assessment");
  for (const s of useCase.scopes) {
    if (useCase.access === "read" && BROAD.test(s.name))
      out.push(`"${s.name}" looks broader than read access. Ask only for what the agent uses: reviewers reject unneeded permissions.`);
    if (!s.purpose.trim()) out.push(`"${s.name}" has no stated purpose. Every scope should name the agent action that needs it.`);
    if (assessmentMissing && /restricted/i.test(s.tier))
      out.push(`"${s.name}" is a restricted scope: public apps need a security assessment before launch.`);
  }
  if (/\b(train|training|fine-?tun)/i.test(task))
    out.push("Your task mentions training. Several providers ban training AI models on API data (Google for Gmail data, Slack for API data). Check the terms before you build.");
  for (const s of path)
    if (s.gate !== "none" && s.ifBlocked.length === 0) out.push(`"${s.title}" can block you but has no "If blocked" help yet.`);
  return out;
}
