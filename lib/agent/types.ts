import type { Access, WhoConnects } from "../guide-schema";

export const STEP_NAMES = ["resolve", "composio", "search", "pick", "read", "write", "check", "compose"] as const;
export type StepName = (typeof STEP_NAMES)[number];

export const STEP_LABELS: Record<StepName, string> = {
  resolve: "Work out which app you mean",
  composio: "Read Composio's toolkit page",
  search: "Search for the provider's developer docs",
  pick: "Choose the official docs domain",
  read: "Read the official pages",
  write: "Write the guide with Gemini",
  check: "Check every quote against its page",
  compose: "Compute the headline and save",
};

export type ErrorCode =
  | "SEARCH_FAILED"
  | "NO_OFFICIAL_SOURCES"
  | "NOT_OAUTH"
  | "PAGES_UNREADABLE"
  | "MODEL_RATE_LIMITED"
  | "MODEL_OVERLOADED"
  | "MODEL_TIMEOUT"
  | "MODEL_ERROR"
  | "BAD_MODEL_OUTPUT"
  | "DAILY_QUOTA"
  | "NO_MODEL_KEY"
  | "INTERNAL";

export interface StepLogEntry {
  name: StepName;
  status: "ok" | "warn" | "failed" | "cached";
  ms: number;
  note: string;
}

export interface ToolkitRow {
  name: string;
  slug: string;
  mdPath: string;
  auth: string[];
  managed: "yes" | "no" | "unknown";
}

export interface ComposioFacts {
  toolkit: ToolkitRow | null;
  docsUrl: string | null;
  authSchemes: string[];
  managedOAuth: "yes" | "no" | "unknown";
  redirectUris: string[];
  externalLinks: string[];
  /** Trimmed text of Composio's toolkit page, sent to the model as one of the sources. */
  pageText: string | null;
  /** From Composio's REST API when COMPOSIO_API_KEY is set. */
  api: { managedSchemes: string[]; fields: string[]; checkedAt: string } | null;
}

export interface SearchHit {
  title: string;
  url: string;
  content: string;
}

export interface Page {
  id: string; // S1, S2, ...
  url: string;
  title: string;
  text: string;
  /**
   * provider: on a domain code confirmed (Composio's links, or a name-matched search result);
   * user-supplied: on a website the visitor typed that Composio's page does not link to.
   * Quotes from user-supplied pages are never labelled official.
   */
  official: "provider" | "composio" | "user-supplied";
}

export interface VideoHit {
  youtubeId: string;
  title: string;
  channel: string;
  official: boolean;
}

export interface JobState {
  id: string;
  createdAt: string;
  input: string;
  whoConnects: WhoConnects;
  access: Access;
  task: string;
  status: "running" | "waiting" | "done" | "failed";
  stepIndex: number;
  log: StepLogEntry[];
  waitUntil?: number;
  notice?: { code: ErrorCode; message: string };
  error?: { code: ErrorCode; message: string; step: StepName };
  attempts: { model: string; result: string; ms: number }[];
  modelIndex: number;
  app?: { name: string; slug: string; domain: string | null };
  composio?: ComposioFacts;
  hits?: SearchHit[];
  videoHits?: SearchHit[];
  officialDomain?: string | null;
  domainReason?: string;
  /** Where officialDomain came from; "typed" is the visitor's word, not checked by code. */
  domainSource?: "typed" | "composio" | "search" | null;
  /** Docs domains Composio's toolkit page links to: official without a name match. */
  trustedDomains?: string[];
  /** How many times resolve retried a failed load of Composio's toolkit list. */
  composioRetries?: number;
  /** Composio's toolkit list never loaded, so "no toolkit" means "not checked". */
  composioUnchecked?: boolean;
  urls?: string[];
  pages?: Page[];
  pageFailures?: { url: string; reason: string }[];
  videos?: VideoHit[];
  draft?: unknown;
  draftModel?: string;
  /** A usable but thin draft set aside while a later model tries; kept if every later model fails. */
  thinDraft?: { draft: unknown; model: string };
  quoteResults?: Record<string, boolean>;
  guideId?: string;
}

/** True when the docs domain was confirmed by code, not only typed by the visitor. */
export function domainVerified(job: Pick<JobState, "officialDomain" | "domainSource" | "trustedDomains">): boolean {
  if (!job.officialDomain) return false;
  if (job.domainSource !== "typed") return true;
  return (job.trustedDomains ?? []).includes(job.officialDomain);
}

/** What the browser sees: no page text. */
export type PublicJob = Omit<JobState, "pages" | "draft" | "composio" | "hits" | "videoHits"> & {
  pages: { id: string; url: string; title: string }[];
  sourcesFound: number;
  composioPage: string | null;
  toolkitSlug: string | null;
  totalSteps: number;
  /** Another request holds this job's step lock: nothing moved, so wait about a second before asking again. */
  busy?: boolean;
  /** For waiting jobs: milliseconds until the next step may run, measured on the server's clock. */
  retryInMs?: number;
};

export function toPublic(job: JobState & { busy?: boolean }): PublicJob {
  const { pages, draft: _d, composio, hits, videoHits: _v, busy, ...rest } = job;
  return {
    ...rest,
    pages: (pages ?? []).map((p) => ({ id: p.id, url: p.url, title: p.title })),
    sourcesFound: hits?.length ?? 0,
    composioPage: composio?.docsUrl ?? null,
    toolkitSlug: composio?.toolkit?.slug ?? null,
    totalSteps: STEP_NAMES.length,
    ...(busy ? { busy: true } : {}),
    ...(job.status === "waiting" && job.waitUntil ? { retryInMs: Math.max(0, job.waitUntil - Date.now()) } : {}),
  };
}
