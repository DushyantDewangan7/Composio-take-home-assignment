import {
  EVIDENCE_LABELS,
  type Claim,
  type EvidenceLabel,
  type Gate,
  type Guide,
  type Step,
  type UseCase,
} from "./guide-schema";
import { formatDayRange, formatDays, formatMinutes, toDays } from "./waits";

/**
 * The four tiles and the "Can I launch this week?" answer, computed from the
 * steps of one use case. The model never writes these, so the header cannot
 * disagree with the steps below it.
 */

export const DIFFICULTIES = ["Easy", "Medium", "Hard", "Very hard"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

/** Gates that always involve waiting for someone else, even if no step lists a wait. */
const WAITING_GATES: Gate[] = ["review", "business-verification", "marketplace-gate", "security-assessment"];

/** Review waits up to this many calendar days count as Hard; longer or unknown is Very hard. */
export const HARD_REVIEW_MAX_DAYS = 14;
/** "Yes, with your own app" needs every wait known and the total upper bound at or under this. */
export const LAUNCH_WEEK_DAYS = 5;

export const DIFFICULTY_RULE = [
  "Easy: no gate on the path.",
  "Medium: a cap on installs or on request rate.",
  `Hard: a review whose known wait is ${HARD_REVIEW_MAX_DAYS} days or less, or a terms agreement.`,
  `Very hard: a longer or unknown review, a marketplace requirement, a security assessment, or business verification.`,
];

export const LAUNCH_RULE =
  `Yes with your own app when every wait on the path is known and adds up to ${LAUNCH_WEEK_DAYS} days or less. ` +
  `Otherwise yes on Composio's managed app only when the sources say it covers these scopes. ` +
  `If Composio has a managed app but no source says what it covers, the answer is maybe: test it. Otherwise: not this week.`;

export function weakestLabel(labels: EvidenceLabel[]): EvidenceLabel | null {
  if (labels.length === 0) return null;
  return labels.reduce((weak, l) => (EVIDENCE_LABELS.indexOf(l) > EVIDENCE_LABELS.indexOf(weak) ? l : weak));
}

/** A step that feeds a tile but cites nothing is unverified, not label-free. */
function labelsFor(ids: string[], claims: Map<string, Claim>): EvidenceLabel[] {
  return ids.length === 0 ? ["could-not-verify"] : ids.map((id) => claims.get(id)?.label ?? "could-not-verify");
}

function stepClaimIds(s: Step): string[] {
  return [...s.claimIds, ...(s.wait?.claimIds ?? [])];
}

export function gateRank(step: Step): number {
  switch (step.gate) {
    case "none":
      return 0;
    case "install-cap":
    case "rate-cap":
      return 1;
    case "terms-agreement":
      return 2;
    case "review": {
      const max = stepMaxDays(step);
      return max !== null && max <= HARD_REVIEW_MAX_DAYS ? 2 : 3;
    }
    case "marketplace-gate":
    case "security-assessment":
    case "business-verification":
      return 3;
  }
}

/** A gate step makes you wait when it lists a wait or its gate is inherently a wait. */
export function isWaitingStep(step: Step): boolean {
  if (step.gate === "none") return false;
  return Boolean(step.wait) || WAITING_GATES.includes(step.gate);
}

/**
 * Upper bound of a step's wait in days, or null when no source gives a number.
 * If the minimum is larger than the maximum, the larger number is the upper bound.
 */
export function stepMaxDays(step: Step): number | null {
  if (!step.wait || !step.wait.known) return null;
  const max = toDays(step.wait.max);
  if (max === null) return null;
  return Math.max(max, toDays(step.wait.min) ?? 0);
}

export interface Tile<T = string> {
  value: T;
  text: string;
  detail: string;
  label: EvidenceLabel | null;
}

export type VerdictKind = "own" | "managed" | "test-managed" | "not-yet";

export interface Headline {
  useCase: UseCase;
  path: Step[];
  difficulty: Tile<Difficulty> & { driver: Step | null };
  work: Tile<{ min: number; max: number; untimed: number }>;
  wait: Tile<{ minDays: number | null; maxDays: number | null; unknown: Step[]; waiting: Step[] }>;
  blockers: Tile<Step[]>;
  split: { agent: number; drafts: number; you: number; provider: number };
  verdict: { kind: VerdictKind; title: string; detail: string; startStep: Step | null };
  founderSummary: string[];
}

export function pickUseCase(guide: Guide, useCaseId?: string | null): UseCase {
  return (
    guide.useCases.find((u) => u.id === useCaseId) ??
    guide.useCases.find((u) => u.id === guide.defaultUseCase) ??
    guide.useCases[0]
  );
}

export function computeHeadline(guide: Guide, useCaseId?: string | null): Headline {
  const useCase = pickUseCase(guide, useCaseId);
  const byId = new Map(guide.steps.map((s) => [s.id, s]));
  const claims = new Map(guide.claims.map((c) => [c.id, c]));
  // A step listed twice in a path would be counted twice in every tile: keep the first.
  const path = [...new Set(useCase.stepIds)].map((id) => byId.get(id)).filter((s): s is Step => Boolean(s));
  const gates = path.filter((s) => s.gate !== "none");

  // Difficulty: the highest gate on the path decides the rung.
  let driver: Step | null = null;
  let rank = 0;
  for (const s of gates) {
    const r = gateRank(s);
    if (r > rank) {
      rank = r;
      driver = s;
    }
  }
  const difficulty: Difficulty = DIFFICULTIES[rank];
  // With no gate there is no claim to rate: "Easy" means no step on the path is a checkpoint.
  const difficultyLabels = driver ? labelsFor(stepClaimIds(driver), claims) : [];
  const difficultyDetail = driver
    ? `Set by "${driver.title}" (${gateWords(driver)}).`
    : "Nothing on this path needs approval or caps who can connect.";

  // Your work: steps you do yourself, including ones an agent drafts for you to submit.
  const mine = path.filter((s) => s.actor === "you" || s.actor === "agent-drafts-you-submit");
  let wMin = 0;
  let wMax = 0;
  let untimed = 0;
  const workLabels: EvidenceLabel[] = [];
  for (const s of mine) {
    if (!s.effortMinutes) {
      untimed++;
      continue;
    }
    wMin += s.effortMinutes.min;
    wMax += s.effortMinutes.max;
    workLabels.push(claims.get(s.effortMinutes.claimId)?.label ?? "could-not-verify");
  }
  if (untimed > 0) workLabels.push("could-not-verify");
  const workText = mine.length === 0 ? "None" : wMax > 0 ? formatMinutes(wMin, wMax) : "Not timed";
  const workDetail =
    mine.length === 0
      ? "Every step on this path can be done by an agent or the provider."
      : `${mine.length} step${mine.length === 1 ? " needs" : "s need"} you` +
        (untimed ? `; ${untimed} of them ${untimed === 1 ? "has" : "have"} no time estimate.` : ".");

  // Approval wait: at least the longest single minimum, at most the sum of the maximums.
  const waiting = path.filter(isWaitingStep);
  const unknown: Step[] = [];
  let minDays: number | null = null;
  let maxDays: number | null = null;
  for (const s of waiting) {
    const max = stepMaxDays(s);
    if (max === null) {
      unknown.push(s);
      continue;
    }
    // The smaller of the two numbers, in case the source gave them the wrong way round.
    const min = s.wait?.min ? Math.min(toDays(s.wait.min) ?? 0, toDays(s.wait.max) ?? max) : 0;
    minDays = Math.max(minDays ?? 0, min);
    maxDays = (maxDays ?? 0) + max;
  }
  let waitText: string;
  let waitDetail: string;
  if (waiting.length === 0) {
    waitText = "No approval step";
    waitDetail = "No step on this path waits for the provider.";
  } else if (maxDays === null) {
    waitText = "Unknown";
    waitDetail = `No official timeline for ${listTitles(unknown)}.`;
  } else {
    waitText = formatDayRange(minDays, maxDays) + (unknown.length ? " + unknown" : "");
    waitDetail =
      (waiting.length - unknown.length > 1 ? "Some steps may overlap; no source says they run one after another. " : "") +
      (unknown.length ? `${listTitles(unknown)} ${unknown.length === 1 ? "has" : "have"} no official timeline.` : "");
  }
  const waitLabels = waiting.flatMap((s) => labelsFor(s.wait?.claimIds ?? [], claims));
  if (unknown.length) waitLabels.push("could-not-verify");

  // Who does what.
  const split = { agent: 0, drafts: 0, you: 0, provider: 0 };
  for (const s of path) {
    if (s.actor === "agent") split.agent++;
    else if (s.actor === "agent-drafts-you-submit") split.drafts++;
    else if (s.actor === "you") split.you++;
    else split.provider++;
  }

  const verdict = computeVerdict(guide, useCase, path, waiting, unknown, maxDays);

  const headline: Headline = {
    useCase,
    path,
    difficulty: {
      value: difficulty,
      text: difficulty,
      detail: difficultyDetail,
      label: weakestLabel(difficultyLabels),
      driver,
    },
    work: {
      value: { min: wMin, max: wMax, untimed },
      text: workText,
      detail: workDetail,
      label: mine.length ? weakestLabel(workLabels) : null,
    },
    wait: {
      value: { minDays, maxDays, unknown, waiting },
      text: waitText,
      detail: waitDetail.trim(),
      label: waiting.length ? weakestLabel(waitLabels) : null,
    },
    blockers: {
      value: gates,
      text: gates.length ? `${gates.length}` : "None",
      detail: gates.length ? listTitles(gates) : "Nothing on this path can stop you.",
      label: gates.length ? weakestLabel(gates.flatMap((s) => labelsFor(s.claimIds, claims))) : null,
    },
    split,
    verdict,
    founderSummary: [],
  };
  headline.founderSummary = founderSummary(guide, headline);
  return headline;
}

function computeVerdict(
  guide: Guide,
  useCase: UseCase,
  path: Step[],
  waiting: Step[],
  unknown: Step[],
  maxDays: number | null,
): Headline["verdict"] {
  const caps = path.filter((s) => s.gate === "install-cap" || s.gate === "rate-cap");
  const capNote = caps.length ? ` Mind the limit${caps.length === 1 ? "" : "s"}: ${listTitles(caps)}.` : "";
  // The step the developer acts on, never one the provider does: usually the submit step before the first wait.
  const startStep = actionStep(path, waiting);
  const act = startStep ? capitalise(actionWords(startStep, path)) : "";

  if (unknown.length === 0 && (maxDays ?? 0) <= LAUNCH_WEEK_DAYS) {
    return {
      kind: "own",
      title: "Yes, with your own app",
      detail:
        (waiting.length
          ? (maxDays ?? 0) > 0
            ? `Every wait on this path is known and adds up to ${formatDays(maxDays ?? 0)} at most.`
            : "Every wait on this path is known and clears the same day."
          : "Nothing on this path waits for approval.") + capNote,
      startStep: path[0] ?? null,
    };
  }

  const managedBacked =
    useCase.managedCovers.value === "yes" &&
    useCase.managedCovers.claimIds.length > 0 &&
    useCase.managedCovers.claimIds.every((id) => {
      const label = guide.claims.find((c) => c.id === id)?.label;
      return label === "tested" || label === "checked" || label === "official";
    });
  if (managedBacked) {
    // An unknown wait is the long one; otherwise the step with the largest upper bound.
    const long =
      unknown[0] ?? waiting.reduce<Step | null>((a, s) => (!a || (stepMaxDays(s) ?? 0) > (stepMaxDays(a) ?? 0) ? s : a), null);
    return {
      kind: "managed",
      title: "Yes, on Composio's managed app",
      detail:
        "Launch on Composio's app now and start your own app's approval in parallel" +
        (long ? `: "${long.title}" is the long wait.` : ".") +
        (act ? ` ${act}.` : ""),
      startStep,
    };
  }

  if (guide.composio.managedOAuth === "yes" && useCase.managedCovers.value !== "no") {
    const test = useCase.managedCovers.test?.trim();
    return {
      kind: "test-managed",
      title: "Maybe, on Composio's managed app",
      detail:
        `Not with your own app: ${listTitles(waiting.length ? waiting : path.filter((s) => s.gate !== "none"))} come${waiting.length === 1 ? "s" : ""} first. ` +
        "Composio offers a managed app for this toolkit, but no source confirms it works for this path. " +
        (test
          ? `Test it today. ${/[.!?]$/.test(test) ? test : `${test}.`}`
          : "Test it today: connect once with managed auth, read the permissions on the consent screen, and run the calls this path needs."),
      // The advice here is a test, not a step on the path, so there is no step to link to.
      startStep: null,
    };
  }

  return {
    kind: "not-yet",
    title: "Not this week with your own app",
    detail:
      `Your own app has to clear ${listTitles(waiting.length ? waiting : path.filter((s) => s.gate !== "none"))} first.` +
      (act ? ` ${act}.` : ""),
    startStep,
  };
}

/**
 * The step to start today: the closest step at or before the first wait that the developer
 * (or their agent) does, since a provider step cannot be started. Falls back to the first such step.
 */
function actionStep(path: Step[], waiting: Step[]): Step | null {
  const first = waiting.length ? path.indexOf(waiting[0]) : path.length - 1;
  for (let i = first; i >= 0; i--) if (path[i].actor !== "provider") return path[i];
  return path.find((s) => s.actor !== "provider") ?? null;
}

/** "start "X" today", or, when earlier steps come first, "work toward "X" today: the wait starts there". */
function actionWords(step: Step, path: Step[]): string {
  return path.indexOf(step) <= 0
    ? `start "${step.title}" today`
    : `work toward "${step.title}" today: the wait starts there`;
}

function founderSummary(guide: Guide, h: Headline): string[] {
  const app = guide.app.name;
  const lines = [`Can we launch ${app} this week? ${h.verdict.title}.`];
  const blockerText = h.blockers.value.length
    ? `needs ${listTitles(h.blockers.value)}`
    : "needs no approval";
  const waitText = h.wait.value.waiting.length ? `, approval wait ${h.wait.text.toLowerCase()}` : "";
  const workText =
    h.work.text === "None" || h.work.text === "Not timed" ? "" : `, about ${h.work.text} of our own time`;
  lines.push(`Our own ${app} app ${blockerText} (${h.difficulty.text.toLowerCase()}${waitText}${workText}).`);
  const cost = guide.switchPlan.switchCost[0];
  const own = h.verdict.kind === "own";
  const start = h.verdict.startStep;
  if (cost) lines.push(`If we start on Composio's managed app and switch later: ${lowerFirst(cost)}.`);
  else if (guide.composio.managedOAuth === "no")
    lines.push(
      `Composio has no managed app for ${app}, so we need our own app` +
        (own ? " and can launch on it right away." : start ? `; ${actionWords(start, h.path)}.` : "."),
    );
  else if (own) lines.push("We can start on our own app from day one.");
  else if (guide.composio.managedOAuth === "unknown")
    lines.push(`We have not confirmed whether Composio offers a managed app for ${app}.`);
  return lines;
}

function gateWords(s: Step): string {
  const max = stepMaxDays(s);
  switch (s.gate) {
    case "review":
      return max === null
        ? "a review with no official timeline"
        : max <= 0
          ? "a same-day review"
          : `a review of up to ${formatDays(max)}`;
    case "install-cap":
      return "a cap on who can connect";
    case "rate-cap":
      return "a rate cap";
    case "terms-agreement":
      return "a terms agreement";
    case "marketplace-gate":
      return "a marketplace requirement";
    case "security-assessment":
      return "a security assessment";
    case "business-verification":
      return "business verification";
    case "none":
      return "no gate";
  }
}

function listTitles(steps: Step[]): string {
  const t = steps.map((s) => `"${s.title}"`);
  if (t.length <= 1) return t.join("");
  return `${t.slice(0, -1).join(", ")} and ${t[t.length - 1]}`;
}

function lowerFirst(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1).replace(/\.$/, "");
}

function capitalise(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export { gateWords };
