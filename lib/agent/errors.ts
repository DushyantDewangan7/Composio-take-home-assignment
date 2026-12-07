/**
 * Every message says which step had the problem, the real cause, what we already
 * have, and what to do next. Built from the real state, never fixed text.
 */
const sentence = (s: string) => s.trim().replace(/[.\s]+$/, "") + ".";

export const msg = {
  searchFailed: (a: { reasons: string[]; keyMissing: boolean; composioPage: boolean }) =>
    (a.keyMissing
      ? "Live search is switched off on this deployment (no Tavily key). "
      : `Search did not answer (${[...new Set(a.reasons)].join("; ")}). `) +
    (a.composioPage
      ? "I carried on with Composio's toolkit page only, so provider pages may be missing. "
      : "No other source was found yet. ") +
    (a.keyMissing
      ? "Paste the app's developer-docs URL instead of its name to point me at its docs."
      : "Retry later, or paste the app's developer-docs URL instead of its name."),

  noOfficialSources: (name: string, a: { searchRan: boolean } = { searchRan: true }) =>
    a.searchRan
      ? `I could not find official developer docs about OAuth for ${name}. No search result or Composio link sits on a domain that carries the app's name, and I will not guess. Check the spelling, or paste the address of the app's developer docs (for example developers.miro.com).`
      : `I could not find official developer docs about OAuth for ${name}. Search did not run, so the only links I could check were those on Composio's toolkit page (if it has one), and none of them is a docs page I can trust. Paste the address of the app's developer docs (for example developers.miro.com).`,

  noDocsOnDomain: (name: string, domain: string) =>
    `I found ${name}'s domain (${domain}) but no developer pages on it. Paste the URL of its developer docs to try again.`,

  notOauth: (name: string, auth: string[]) =>
    `${name} does not seem to use OAuth: Composio lists ${auth.join(", ") || "no auth scheme"} for it. You probably need an API key, not an OAuth app, so there is nothing to get approved.`,

  pagesUnreadable: (failures: { url: string; reason: string }[]) =>
    failures.length
      ? `I found these pages but could not read any of them: ${failures
          .slice(0, 4)
          .map((f) => `${f.url} (${f.reason})`)
          .join("; ")}. The links are in the partial guide below.`
      : "I found no official page I could read. The partial guide below lists what the agent found.",

  composioUnchecked: (error: string) =>
    `Could not check Composio's toolkit list (${error}). Continuing with the provider's own docs.`,

  rateLimited: (a: { model: string; quota?: string; next: string | null; waitSec: number; attempt: number; max: number }) =>
    `Google's free AI tier returned 429 for ${a.model}${a.quota ? ` (${a.quota} limit)` : ""}. ` +
    (a.next
      ? `Trying ${a.next} in ${a.waitSec} s (attempt ${a.attempt + 1} of ${a.max}). The sources found so far are kept.`
      : `No other model is left to try.`),

  overloaded: (a: { model: string; next: string | null; waitSec: number; status?: number }) =>
    (a.status === 503 || a.status === undefined
      ? `Google reports ${a.model} is overloaded (HTTP 503). `
      : `Google returned an internal error for ${a.model} (HTTP ${a.status}). `) +
    (a.next ? `Switching to ${a.next} in ${a.waitSec} s.` : "No other model is left to try."),

  timeout: (a: { model: string; sec: number; next: string | null }) =>
    `${a.model} did not finish within ${a.sec} s. This is a timeout, not a quota problem. ` +
    (a.next ? `Trying ${a.next} next.` : "No other model is left to try."),

  modelError: (a: { model: string; detail: string; next: string | null }) =>
    `${a.model} returned an error: ${a.detail}. ` + (a.next ? `Trying ${a.next} next.` : "No other model is left to try."),

  badOutput: (a: { model: string; reason: string; next: string | null }) =>
    `${a.model}'s answer could not be used: ${a.reason}. ` + (a.next ? `Asking ${a.next} instead.` : "No other model is left to try."),

  outOfAttempts: (attempts: number, last: string) =>
    `The AI step gave up after ${attempts} attempt${attempts === 1 ? "" : "s"}. Last problem: ${sentence(last.replace(/\s*No other model is left to try\.?$/, ""))} ` +
    `Below is a partial guide written without AI: Composio's facts and the official pages that were found. Retry in a few minutes.`,

  composeFailed: (detail: string) =>
    `The model's answer passed the format check but could not be turned into a guide (${detail}). Below is a partial guide built from the sources the agent found. Start a new run to try again.`,

  dailyQuota: (hours: number) =>
    `Today's free AI quota for this demo is used up. It resets at midnight Pacific time, in about ${hours} h. Library guides and guides built earlier still work.`,

  noModelKey: () =>
    `Live writing is switched off on this deployment (no model key: set GEMINI_API_KEY, GROQ_API_KEY or OPENROUTER_API_KEY). Below is a partial guide built from the sources the agent found.`,

  ipLimit: (limit: number, resetAt: Date) =>
    `You started ${limit} live guides in 10 minutes from this network. Try again after ${resetAt.toISOString().slice(11, 16)} UTC, or open a library guide.`,

  internal: (step: string, errorId: string) =>
    `Step "${step}" failed unexpectedly (error id ${errorId}). Your progress is saved: press Retry to continue from this step.`,

  internalGaveUp: (step: string, errorId: string, tries: number) =>
    `Step "${step}" failed unexpectedly ${tries} times in a row (last error id ${errorId}), so the run stopped. Start a new run, or open a library guide.`,

  pastLastStep: () => `The run went past its last step without saving a guide. Start a new run.`,
};
