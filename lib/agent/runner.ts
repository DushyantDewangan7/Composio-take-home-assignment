import { randomBytes } from "node:crypto";
import type { Access, Guide, WhoConnects } from "../guide-schema";
import { MAX_OUTPUT_TOKENS } from "../gemini";
import { generateJson, hasAnyModelKey, modelChain } from "../llm";
import { hoursUntilPacificMidnight, takeModelAttempt } from "../budget";
import { parseAppInput, registrableDomain, slugify } from "../match";
import { isPublicHostname } from "../reader";
import { addRecent } from "../recent";
import { DAY, getStore } from "../store";
import { loadToolkitIndex, matchToolkit, readToolkitApi, readToolkitPage } from "./composio";
import { checkQuotes, composeGuide, composePartialGuide } from "./compose";
import { msg } from "./errors";
import { pickOfficialDomain, pickUrls } from "./pick";
import { readTrimmed, verifyVideos } from "./read";
import { SearchError, searchQueries, webSearch } from "./search";
import { domainVerified, STEP_NAMES, type ErrorCode, type JobState, type Page, type StepName } from "./types";
import { buildPrompt, parseDraft, SYSTEM_PROMPT, thinDraftReason, type Draft } from "./write";

/**
 * One try per model in the chain (at least 3, at most 6), so an overloaded Gemini still falls through
 * to Groq and OpenRouter instead of giving up after the third Gemini model.
 */
const maxModelAttempts = (models: unknown[]) => Math.min(6, Math.max(3, models.length));
const MODEL_TIMEOUT_MS = 90_000;
const TOTAL_PAGE_CHARS = 50_000;
/** Unexpected errors in a row on one step before the run stops instead of retrying forever. */
const MAX_INTERNAL_RETRIES = 3;
/** Retries of Composio's toolkit list before going on without it. */
const MAX_COMPOSIO_RETRIES = 2;

class StepFail extends Error {
  constructor(
    public code: ErrorCode,
    message: string,
    /** Save a partial guide built without AI from what we have. */
    public partial = false,
  ) {
    super(message);
  }
}

type Outcome = { status: "ok" | "warn" | "cached"; note: string } | { retryInSec: number; note: string };

/**
 * What the shared cache index `idx:<slug>` holds. No free text from the visitor:
 * every later visitor who types the same app is offered this entry.
 */
export interface IndexEntry {
  guideId: string;
  builtOn: string;
  whoConnects: WhoConnects;
  access: Access;
  /** How the docs domain was confirmed: 2 = Composio's links, 1 = a name-matched search result. */
  rank: number;
  domain: string | null;
}

export async function createJob(args: {
  input: string;
  whoConnects: WhoConnects;
  access: Access;
  task: string;
}): Promise<JobState> {
  const id = randomBytes(6).toString("hex");
  const job: JobState = {
    id,
    createdAt: new Date().toISOString(),
    input: args.input.trim(),
    whoConnects: args.whoConnects,
    access: args.access,
    task: args.task.trim(),
    status: "running",
    stepIndex: 0,
    log: [],
    attempts: [],
    modelIndex: 0,
  };
  await saveJob(job);
  return job;
}

export async function loadJob(id: string): Promise<JobState | null> {
  if (!/^[a-f0-9]{12}$/.test(id)) return null;
  return getStore().get<JobState>(`job:${id}`);
}

async function saveJob(job: JobState) {
  await getStore().set(`job:${job.id}`, job, DAY);
}

export async function loadGeneratedGuide(id: string): Promise<Guide | null> {
  if (!/^gen_[a-f0-9]{12}$/.test(id)) return null;
  return getStore().get<Guide>(`guide:${id}`);
}

/** Nothing to run now: finished, failed, or waiting out a backoff. */
const isSettled = (job: JobState) =>
  job.status === "done" || job.status === "failed" || Boolean(job.waitUntil && Date.now() < job.waitUntil);

/**
 * Run exactly one step of a job. The browser calls this until the job is done or failed.
 * `busy: true` means another request holds this job's step: nothing ran, ask again later.
 */
export async function advanceJob(id: string): Promise<(JobState & { busy?: boolean }) | null> {
  const store = getStore();
  const first = await loadJob(id);
  if (!first || isSettled(first)) return first;
  if (!(await store.setNx(`lock:job:${id}`, 1, 130))) return { ...first, busy: true }; // another tab is running this step
  try {
    // Re-read under the lock: the other request may have finished, failed or backed off meanwhile.
    const job = await loadJob(id);
    if (!job) return null;
    if (isSettled(job)) return job;
    const name = STEP_NAMES[job.stepIndex];
    if (!name) {
      job.status = job.guideId ? "done" : "failed";
      if (!job.guideId) job.error = { code: "INTERNAL", message: msg.pastLastStep(), step: STEP_NAMES[STEP_NAMES.length - 1] };
      await saveJob(job);
      return job;
    }
    const t0 = Date.now();
    job.status = "running";
    job.waitUntil = undefined;
    try {
      const out = await STEPS[name](job);
      const ms = Date.now() - t0;
      if ("retryInSec" in out) {
        job.status = "waiting";
        job.waitUntil = Date.now() + out.retryInSec * 1000;
      } else {
        job.log.push({ name, status: out.status, ms, note: out.note });
        job.stepIndex++;
        if (job.stepIndex >= STEP_NAMES.length) job.status = "done";
        if (job.status !== "done") job.notice = job.notice?.code === "SEARCH_FAILED" ? job.notice : undefined;
      }
    } catch (e) {
      const ms = Date.now() - t0;
      if (e instanceof StepFail) {
        job.log.push({ name, status: "failed", ms, note: e.message });
        job.error = { code: e.code, message: e.message, step: name };
        if (e.partial) await savePartial(job, e.message);
        job.status = "failed";
      } else {
        const errorId = randomBytes(3).toString("hex");
        console.error(`[job ${id}] step ${name} error ${errorId}`, e);
        const tries = consecutiveInternalErrors(job, name) + 1;
        job.log.push({ name, status: "failed", ms, note: `unexpected error ${errorId}` });
        if (tries >= MAX_INTERNAL_RETRIES) {
          const message = msg.internalGaveUp(name, errorId, tries);
          job.error = { code: "INTERNAL", message, step: name };
          job.notice = undefined;
          await savePartial(job, message);
          job.status = "failed";
        } else {
          // Not marked failed: Retry runs the same step again.
          job.status = "waiting";
          job.waitUntil = Date.now() + 3000;
          job.notice = { code: "INTERNAL", message: msg.internal(name, errorId) };
        }
      }
    }
    await saveJob(job);
    return job;
  } finally {
    await store.del(`lock:job:${id}`);
  }
}

/** Unexpected errors logged for this step since its last other outcome. */
function consecutiveInternalErrors(job: JobState, name: StepName): number {
  let n = 0;
  for (let i = job.log.length - 1; i >= 0; i--) {
    const l = job.log[i];
    if (l.name !== name || l.status !== "failed" || !l.note.startsWith("unexpected error")) break;
    n++;
  }
  return n;
}

/** A guide id that does not reveal the job id: the job response would show the creator's task. */
function newGuideId() {
  return `gen_${randomBytes(6).toString("hex")}`;
}

/** Save the partial guide built without AI. A failure here must not hide the step's own error. */
async function savePartial(job: JobState, reason: string) {
  job.guideId ??= newGuideId();
  try {
    await getStore().set(`guide:${job.guideId}`, composePartialGuide(job, reason), 30 * DAY);
  } catch (e) {
    job.guideId = undefined;
    console.error(`[job ${job.id}] partial guide failed`, e);
  }
}

const STEPS: Record<StepName, (job: JobState) => Promise<Outcome>> = {
  async resolve(job) {
    const parsed = parseAppInput(job.input);
    let rows: Awaited<ReturnType<typeof loadToolkitIndex>> | null = null;
    let loadError = "";
    try {
      rows = await loadToolkitIndex();
    } catch (e) {
      loadError = (e as Error).message;
    }
    if (!rows) {
      job.composioRetries = (job.composioRetries ?? 0) + 1;
      if (job.composioRetries <= MAX_COMPOSIO_RETRIES)
      {
        const note = `Composio's toolkit list did not load (${loadError}). Trying again in 5 s.`;
        job.notice = { code: "INTERNAL", message: note };
        return { retryInSec: 5, note };
      }
      job.composioUnchecked = true;
    }
    // Only an exact name or slug match is acted on. A whole-word match is a hint, never a fact.
    const match = rows ? matchToolkit(rows, parsed.name) : null;
    const toolkit = match?.exact ? match.row : null;
    const name = toolkit?.name ?? titleCase(parsed.name);
    job.app = { name, slug: slugify(name), domain: parsed.domain };
    job.composio = {
      toolkit,
      docsUrl: null,
      authSchemes: toolkit?.auth ?? [],
      managedOAuth: toolkit?.managed ?? "unknown",
      redirectUris: [],
      externalLinks: [],
      pageText: null,
      api: null,
    };
    if (toolkit && !toolkit.auth.some((a) => /OAUTH/i.test(a))) throw new StepFail("NOT_OAUTH", msg.notOauth(name, toolkit.auth));
    const note = !rows
      ? msg.composioUnchecked(loadError)
      : toolkit
        ? `Matched Composio toolkit ${toolkit.name} (${toolkit.slug}): auth ${toolkit.auth.join(", ")}, managed app ${toolkit.managed}.`
        : match
          ? `Composio has no toolkit named "${name}". The closest is ${match.row.name}, not used because the names differ. Continuing with the provider's own docs.`
          : `Composio has no toolkit named "${name}". Continuing with the provider's own docs.`;
    return { status: toolkit ? "ok" : "warn", note };
  },

  async composio(job) {
    const c = job.composio!;
    if (!c.toolkit)
      return { status: "warn", note: job.composioUnchecked ? "Skipped: Composio's toolkit list did not load." : "Skipped: no Composio toolkit." };
    const [page, api] = await Promise.allSettled([readToolkitPage(c.toolkit), readToolkitApi(c.toolkit.slug)]);
    const notes: string[] = [];
    if (page.status === "fulfilled") {
      Object.assign(c, page.value);
      notes.push(
        `Managed OAuth app: ${c.managedOAuth}. Redirect URI on the page: ${c.redirectUris.join(", ") || "none printed"}.`,
      );
    } else notes.push(`Toolkit page did not load (${(page.reason as Error).message}).`);
    if (api.status === "fulfilled" && api.value) {
      c.api = api.value;
      notes.push(`API: managed schemes ${api.value.managedSchemes.join(", ") || "none"}; fields ${api.value.fields.join(", ") || "none"}.`);
    } else if (!process.env.COMPOSIO_API_KEY) notes.push("Toolkit API skipped (no COMPOSIO_API_KEY).");
    return { status: page.status === "fulfilled" ? "ok" : "warn", note: notes.join(" ") };
  },

  async search(job) {
    const name = job.app!.name;
    const queries = searchQueries(name);
    const settled = await Promise.allSettled([
      ...queries.map((q) => webSearch(q)),
      webSearch(`${name} OAuth app setup tutorial`, { includeDomains: ["youtube.com"], maxResults: 6 }),
    ]);
    const docs = settled.slice(0, queries.length);
    const ok = docs.filter((r) => r.status === "fulfilled");
    job.hits = ok.flatMap((r) => (r.status === "fulfilled" ? r.value.hits : []));
    const vid = settled[queries.length];
    job.videoHits = vid.status === "fulfilled" ? vid.value.hits : [];
    const allCached = ok.length > 0 && ok.every((r) => r.status === "fulfilled" && r.value.cached);
    if (ok.length === 0) {
      const errors = docs.map((r) => (r.status === "rejected" ? r.reason : null)).filter(Boolean);
      const reasons = errors.map((e) => (e instanceof SearchError ? e.message : "error"));
      const keyMissing = errors.some((e) => e instanceof SearchError && e.code === "NO_KEY");
      const message = msg.searchFailed({ reasons, keyMissing, composioPage: Boolean(job.composio?.pageText) });
      job.notice = { code: "SEARCH_FAILED", message };
      return { status: "warn", note: message };
    }
    return {
      status: allCached ? "cached" : "ok",
      note: `${job.hits.length} results from ${ok.length} searches${allCached ? " (cached)" : ""}; ${job.videoHits.length} video candidates.`,
    };
  },

  async pick(job) {
    const name = job.app!.name;
    const c = job.composio!;
    // A typed address that is not a public host name is ignored (the API route refuses it too).
    const typedDomain = job.app!.domain && isPublicHostname(job.app!.domain) ? job.app!.domain : null;
    const picked = pickOfficialDomain({
      appName: name,
      typedDomain,
      composioLinks: c.externalLinks,
      hits: job.hits ?? [],
    });
    const { domain, reason } = picked;
    job.officialDomain = domain;
    job.domainReason = reason;
    job.domainSource = picked.source;
    job.trustedDomains = picked.trusted;
    const searchRan = job.notice?.code !== "SEARCH_FAILED";
    if (!domain) throw new StepFail("NO_OFFICIAL_SOURCES", msg.noOfficialSources(name, { searchRan }), Boolean(c.pageText));
    const typedUrl = typedDomain ? parseAppInput(job.input).url : null;
    job.urls = pickUrls([domain, ...picked.trusted], job.hits ?? [], [...(typedUrl ? [typedUrl] : []), ...c.externalLinks]);
    if (job.urls.length === 0) throw new StepFail("NO_OFFICIAL_SOURCES", msg.noDocsOnDomain(name, domain), Boolean(c.pageText));
    const verified = domainVerified(job);
    return {
      status: verified ? "ok" : "warn",
      note: verified
        ? `Official domain: ${domain} (from ${reason}). ${job.urls.length} pages to read.`
        : `Docs domain: ${domain} (from ${reason}). Composio's toolkit page does not link to it, so its pages are used as given and their quotes are not labelled official. ${job.urls.length} pages to read.`,
    };
  },

  async read(job) {
    const name = job.app!.name;
    const c = job.composio!;
    const confirmed = new Set(job.trustedDomains ?? []);
    if (domainVerified(job) && job.officialDomain) confirmed.add(job.officialDomain);
    const results = await Promise.all((job.urls ?? []).map(async (url) => ({ url, r: await readTrimmed(url) })));
    const pages: Page[] = [];
    let budget = TOTAL_PAGE_CHARS;
    if (c.pageText && c.docsUrl) {
      const text = c.pageText.slice(0, 8000);
      pages.push({ id: "S1", url: c.docsUrl, title: `Composio: ${c.toolkit?.name ?? name} toolkit`, text, official: "composio" });
      budget -= text.length;
    }
    job.pageFailures = [];
    let cachedCount = 0;
    for (const { url, r } of results) {
      if (!r.ok) {
        job.pageFailures.push({ url, reason: r.reason });
        continue;
      }
      if (budget <= 1500) break;
      const text = r.text.slice(0, budget);
      budget -= text.length;
      if (r.cached) cachedCount++;
      const official = confirmed.has(registrableDomain(new URL(url).hostname)) ? "provider" : "user-supplied";
      pages.push({ id: `S${pages.length + 1}`, url, title: r.title, text, official });
    }
    job.pages = pages;
    job.videos = await verifyVideos(job.videoHits ?? [], name).catch(() => []);
    const provider = pages.filter((p) => p.official === "provider").length;
    const typed = pages.filter((p) => p.official === "user-supplied").length;
    if (provider + typed === 0) throw new StepFail("PAGES_UNREADABLE", msg.pagesUnreadable(job.pageFailures), true);
    return {
      status: job.pageFailures.length || typed ? "warn" : cachedCount === provider ? "cached" : "ok",
      note:
        `Read ${provider} official page${provider === 1 ? "" : "s"}` +
        (typed ? ` and ${typed} page${typed === 1 ? "" : "s"} from the site you typed` : "") +
        (c.pageText ? " plus Composio's toolkit page" : "") +
        (job.pageFailures.length ? `; ${job.pageFailures.length} could not be read` : "") +
        `. ${job.videos.length} video${job.videos.length === 1 ? "" : "s"} confirmed on YouTube.`,
    };
  },

  async write(job) {
    if (!hasAnyModelKey()) throw new StepFail("NO_MODEL_KEY", msg.noModelKey(), true);
    const models = modelChain();
    const MAX_MODEL_ATTEMPTS = maxModelAttempts(models);
    if (job.attempts.length >= MAX_MODEL_ATTEMPTS || job.modelIndex >= models.length) {
      const last = job.attempts[job.attempts.length - 1]?.result ?? "no attempt";
      if (job.thinDraft) {
        job.draft = job.thinDraft.draft as Draft;
        job.draftModel = job.thinDraft.model;
        return { status: "warn", note: `Kept ${job.thinDraft.model}'s shorter draft: no model after it answered (${last}).` };
      }
      throw new StepFail("BAD_MODEL_OUTPUT", msg.outOfAttempts(job.attempts.length, last), true);
    }
    const quota = await takeModelAttempt();
    if (!quota.ok) throw new StepFail("DAILY_QUOTA", msg.dailyQuota(hoursUntilPacificMidnight()), true);

    const model = models[job.modelIndex];
    const res = await generateJson({
      model,
      system: SYSTEM_PROMPT,
      prompt: buildPrompt(job, job.pages ?? []),
      timeoutMs: MODEL_TIMEOUT_MS,
    });
    const attemptNo = job.attempts.length + 1;
    const nextModel = () => {
      job.modelIndex++;
      return attemptNo < MAX_MODEL_ATTEMPTS && job.modelIndex < models.length ? models[job.modelIndex] : null;
    };
    const giveUp = (code: ErrorCode, message: string) => {
      // A thinner guide beats no guide: keep the draft set aside earlier.
      if (job.thinDraft) {
        job.draft = job.thinDraft.draft as Draft;
        job.draftModel = job.thinDraft.model;
        return { status: "warn" as const, note: `Kept ${job.thinDraft.model}'s shorter draft: the models after it failed (${message})` };
      }
      throw new StepFail(code, msg.outOfAttempts(attemptNo, message), true);
    };

    if (res.ok) {
      const parsed = parseDraft(res.text);
      // A thin answer (a couple of steps or claims) goes to the next model while one is left; the last model's answer is kept.
      const thin = parsed.ok ? thinDraftReason(parsed.draft) : null;
      if (parsed.ok && thin && attemptNo < MAX_MODEL_ATTEMPTS && job.modelIndex + 1 < models.length) {
        job.attempts.push({ model, result: `unusable answer: ${thin}`, ms: res.ms });
        job.thinDraft ??= { draft: parsed.draft, model };
        const next = nextModel();
        const message = msg.badOutput({ model, reason: thin, next });
        job.notice = { code: "BAD_MODEL_OUTPUT", message };
        return { retryInSec: 2, note: message };
      }
      if (parsed.ok) {
        job.attempts.push({ model, result: "ok", ms: res.ms });
        job.draft = parsed.draft;
        job.draftModel = model;
        return { status: "ok", note: `${model} wrote ${parsed.draft.steps.length} steps and ${parsed.draft.claims.length} quoted claims in ${(res.ms / 1000).toFixed(1)} s.` };
      }
      // A cut-off answer is never valid JSON: name the real cause.
      const reason =
        res.finishReason === "MAX_TOKENS"
          ? `the answer was cut off at the ${MAX_OUTPUT_TOKENS}-token output limit (finish reason MAX_TOKENS)`
          : res.finishReason && res.finishReason !== "STOP"
            ? `the model stopped early (finish reason ${res.finishReason}), so ${parsed.reason}`
            : parsed.reason;
      job.attempts.push({ model, result: `unusable answer: ${reason}`, ms: res.ms });
      const next = nextModel();
      const message = msg.badOutput({ model, reason, next });
      if (!next) return giveUp("BAD_MODEL_OUTPUT", message);
      job.notice = { code: "BAD_MODEL_OUTPUT", message };
      return { retryInSec: 2, note: message };
    }

    job.attempts.push({ model, result: `${res.kind}${res.status ? ` ${res.status}` : ""}: ${res.message}`, ms: res.ms });
    const next = nextModel();
    if (res.kind === "rate") {
      if (res.quota === "per-day" && !next) {
        if (job.thinDraft) return giveUp("DAILY_QUOTA", msg.dailyQuota(hoursUntilPacificMidnight()));
        throw new StepFail("DAILY_QUOTA", msg.dailyQuota(hoursUntilPacificMidnight()), true);
      }
      // Each model has its own quota: with another model next, waiting for this one's quota only delays the switch.
      const waitSec = next ? 2 : Math.min(60, res.retryAfterSec ?? 20);
      const message = msg.rateLimited({ model, quota: res.quota, next, waitSec, attempt: attemptNo, max: MAX_MODEL_ATTEMPTS });
      if (!next) return giveUp("MODEL_RATE_LIMITED", message);
      job.notice = { code: "MODEL_RATE_LIMITED", message };
      return { retryInSec: waitSec, note: message };
    }
    if (res.kind === "overloaded") {
      const message = msg.overloaded({ model, next, waitSec: 5, status: res.status });
      if (!next) return giveUp("MODEL_OVERLOADED", message);
      job.notice = { code: "MODEL_OVERLOADED", message };
      return { retryInSec: 5, note: message };
    }
    if (res.kind === "timeout") {
      const message = msg.timeout({ model, sec: MODEL_TIMEOUT_MS / 1000, next });
      if (!next) return giveUp("MODEL_TIMEOUT", message);
      job.notice = { code: "MODEL_TIMEOUT", message };
      return { retryInSec: 1, note: message };
    }
    const message = msg.modelError({ model, detail: res.message, next });
    if (!next) return giveUp("MODEL_ERROR", message);
    job.notice = { code: "MODEL_ERROR", message };
    return { retryInSec: 2, note: message };
  },

  async check(job) {
    const draft = job.draft as Draft;
    job.quoteResults = checkQuotes(draft, job.pages ?? []);
    const total = Object.keys(job.quoteResults).length;
    const matched = Object.values(job.quoteResults).filter(Boolean).length;
    return {
      status: total > 0 && matched / total >= 0.6 ? "ok" : "warn",
      note: `${matched} of ${total} quotes were found on the page they cite. The rest are marked "Could not verify".`,
    };
  },

  async compose(job) {
    job.guideId ??= newGuideId();
    const store = getStore();
    // Log the compose step before the run log is copied into the guide; never leave it behind.
    job.log.push({ name: "compose", status: "ok", ms: 0, note: "Headline computed from the steps; guide saved." });
    let guide: Guide;
    try {
      guide = composeGuide(job, job.draft as Draft, job.pages ?? [], job.quoteResults ?? {});
    } catch (e) {
      const issue = (e as { issues?: { path?: (string | number)[]; message?: string }[] }).issues?.[0];
      const detail = issue ? `${issue.path?.join(".") || "guide"}: ${issue.message ?? "invalid"}` : (e as Error).message || "unknown error";
      throw new StepFail("BAD_MODEL_OUTPUT", msg.composeFailed(detail), true);
    } finally {
      job.log.pop();
    }
    await store.set(`guide:${job.guideId}`, guide, 30 * DAY);
    const verified = domainVerified(job);
    const shared = await shareInIndex(job, guide);
    if (verified)
      await addRecent({
        id: job.guideId,
        name: guide.app.name,
        toolkitSlug: job.composio?.toolkit?.slug ?? null,
        builtOn: guide.lastChecked,
      });
    const claims = guide.claims.filter((c) => c.label !== "estimate" && c.label !== "checked");
    const official = claims.filter((c) => c.label === "official").length;
    return {
      status: "ok",
      note:
        `Saved. ${official} of ${claims.length} claims are backed by a matched quote.` +
        (shared ? "" : " Kept at its own link only: not offered to other visitors who check this app."),
    };
  },
};

/**
 * Offer this guide to later visitors who type the same app, unless it should stay at
 * its own link: a docs domain only the visitor vouched for, a Composio lookup that never
 * ran, or a free-text task that shaped the guide (and could steer the model). An entry
 * confirmed more strongly (Composio's links beat a search result) is never replaced.
 */
async function shareInIndex(job: JobState, guide: Guide): Promise<boolean> {
  if (!job.app || !job.guideId || job.task || job.composioUnchecked || !domainVerified(job)) return false;
  const rank = job.domainSource === "search" ? 1 : 2;
  const key = `idx:${job.app.slug}`;
  const store = getStore();
  const existing = await store.get<Partial<IndexEntry>>(key);
  if (existing?.guideId && (existing.rank ?? 0) > rank) return false;
  const entry: IndexEntry = {
    guideId: job.guideId,
    builtOn: guide.lastChecked,
    whoConnects: job.whoConnects,
    access: job.access,
    rank,
    domain: job.officialDomain ?? null,
  };
  await store.set(key, entry, 30 * DAY);
  return true;
}

function titleCase(s: string): string {
  return s.replace(/\b[a-z]/g, (c) => c.toUpperCase());
}
