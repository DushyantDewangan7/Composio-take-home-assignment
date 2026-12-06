import { z } from "zod";
import { toDays } from "./waits";

/**
 * One schema for every guide: the hand-checked library guides in data/guides/
 * and the guides the live agent writes. The headline tiles are never stored:
 * lib/headline.ts computes them from the steps of the chosen use case.
 */

/** Strongest first. A tile shows the weakest label among the claims it was computed from. */
export const EVIDENCE_LABELS = [
  "tested", // I did it myself on a date; links an evidence file
  "official", // quoted verbatim from a provider or Composio page, quote matched by code
  "checked", // a structured value read from an API (e.g. Composio's toolkit API)
  "docs-disagree", // two official pages say different things; both quotes kept
  "estimate", // judgment with a stated reason; never used for an official review wait
  "could-not-verify", // nothing solid found, or the quote check failed
] as const;
export const EvidenceLabel = z.enum(EVIDENCE_LABELS);
export type EvidenceLabel = z.infer<typeof EvidenceLabel>;

/** Who does a step. "agent-drafts-you-submit" is never counted as agent-doable. */
export const Actor = z.enum(["you", "agent", "agent-drafts-you-submit", "provider"]);
export type Actor = z.infer<typeof Actor>;

/**
 * What can hold a developer up on this step.
 * - install-cap: a limit on how many users or workspaces can connect (e.g. Google Testing mode = 100 users)
 * - rate-cap: a limit that makes the main task impractical (e.g. Slack's 1 request/minute for unlisted apps)
 * - review: the provider must approve something and you wait
 * - terms-agreement: you must accept legal terms before going further
 * - marketplace-gate: a listing requirement (e.g. "10 active workspaces before you can apply")
 * - security-assessment: a third-party audit such as Google's CASA
 * - business-verification: the provider verifies your legal business
 */
export const Gate = z.enum([
  "none",
  "install-cap",
  "rate-cap",
  "review",
  "terms-agreement",
  "marketplace-gate",
  "security-assessment",
  "business-verification",
]);
export type Gate = z.infer<typeof Gate>;

export const Unit = z.enum(["minutes", "hours", "days", "business-days", "weeks"]);
export type Unit = z.infer<typeof Unit>;

/** A number exactly as the source wrote it. Code converts units; nobody else does. value=null means "no number given". */
export const Quantity = z.object({ value: z.number().nonnegative().nullable(), unit: Unit });
export type Quantity = z.infer<typeof Quantity>;

export const Source = z.object({
  url: z.url(),
  /** Verbatim text from the page, at most ~300 characters. Required for official claims. */
  quote: z.string().max(600).default(""),
  /** ISO date the page was read, e.g. "2026-12-06". */
  fetchedAt: z.string(),
});
export type Source = z.infer<typeof Source>;

export const Claim = z.object({
  id: z.string().regex(/^c-[a-z0-9-]+$/, "claim ids look like c-some-slug"),
  /** The claim in plain words, one sentence. */
  text: z.string().min(1),
  label: EvidenceLabel,
  sources: z.array(Source).default([]),
  /** Required for estimates: why this number is reasonable. */
  estimateReason: z.string().optional(),
  /** For tested claims. */
  testedOn: z.string().optional(),
  evidenceFile: z.string().optional(),
});
export type Claim = z.infer<typeof Claim>;

export const IfBlocked = z.object({
  symptom: z.string(),
  cause: z.string(),
  fix: z.string(),
  claimIds: z.array(z.string()).default([]),
  /** When no source backs this help, say why it is still a reasonable fix. */
  estimateReason: z.string().optional(),
});
export type IfBlocked = z.infer<typeof IfBlocked>;

export const Link = z.object({ label: z.string(), url: z.url() });

export const Step = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string(),
  actor: Actor,
  gate: Gate,
  /** What to do and why, 1–3 sentences. */
  detail: z.string(),
  /** Concrete clicks or commands, in order. */
  substeps: z.array(z.string()).default([]),
  links: z.array(Link).default([]),
  /** Hands-on minutes for whoever does the step. claimId points at a tested or estimate claim. */
  effortMinutes: z
    .object({ min: z.number().nonnegative(), max: z.number().nonnegative(), claimId: z.string() })
    .optional(),
  /** Only for gate steps that make you wait. known=false when no source gives a number. */
  wait: z
    .object({
      min: Quantity.nullable(),
      max: Quantity.nullable(),
      known: z.boolean(),
      claimIds: z.array(z.string()).default([]),
    })
    .optional(),
  agentCan: z.string().optional(),
  youMust: z.string().optional(),
  /** A prompt the developer can paste into their own coding agent for this step. */
  agentPrompt: z.string().optional(),
  /** Required on every step whose gate is not "none". */
  ifBlocked: z.array(IfBlocked).default([]),
  claimIds: z.array(z.string()).default([]),
});
export type Step = z.infer<typeof Step>;

export const Scope = z.object({
  name: z.string(),
  /** Provider's own tier word when it has one: standard/advanced (Meta), non-sensitive/sensitive/restricted (Google). */
  tier: z.string().default("none"),
  /** The agent action that needs this scope. A scope without a purpose gets a lint warning. */
  purpose: z.string(),
  claimIds: z.array(z.string()).default([]),
});
export type Scope = z.infer<typeof Scope>;

export const WhoConnects = z.enum(["team", "customers"]);
export type WhoConnects = z.infer<typeof WhoConnects>;
export const Access = z.enum(["read", "write", "readwrite"]);
export type Access = z.infer<typeof Access>;

export const UseCase = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  /** Short, in the developer's words: "Read my clients' ad accounts". */
  label: z.string(),
  whoConnects: WhoConnects,
  access: Access,
  /** One or two sentences: what this path means in practice. */
  summary: z.string(),
  scopes: z.array(Scope).default([]),
  /** Does Composio's managed OAuth app cover these scopes for this audience? */
  managedCovers: z.object({
    value: z.enum(["yes", "no", "unknown"]),
    note: z.string(),
    /**
     * What to check before relying on the managed app for this path, as an instruction
     * ("Call conversations.history 3 times in a minute and look for ratelimited errors.").
     * The verdict shows it when coverage is unknown; without it, a generic consent-screen test.
     */
    test: z.string().optional(),
    claimIds: z.array(z.string()).default([]),
  }),
  /** Ordered step ids for this path. */
  stepIds: z.array(z.string()).min(1),
  /** Words that point to this use case when someone describes their agent's task. */
  keywords: z.array(z.string()).default([]),
});
export type UseCase = z.infer<typeof UseCase>;

/** An official page the guide is built on. Its bullet points are the claims whose sources cite this url. */
export const OfficialDoc = z.object({
  url: z.url(),
  title: z.string(),
  publisher: z.string(),
  /** One sentence: what this page is for and when to open it. */
  summary: z.string(),
});
export type OfficialDoc = z.infer<typeof OfficialDoc>;

export const Video = z.object({
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/),
  title: z.string(),
  channel: z.string(),
  /** True only when the channel belongs to the provider (e.g. "Meta for Developers") or to Composio. */
  official: z.boolean(),
  /** What it shows, and anything that has changed since it was recorded. */
  note: z.string(),
  /** Date the id was confirmed to exist and allow embedding (YouTube oEmbed). */
  checkedOn: z.string(),
});
export type Video = z.infer<typeof Video>;

export const ComposioInfo = z.object({
  toolkitSlug: z.string(),
  toolkitDocsUrl: z.url().optional(),
  authSchemes: z.array(z.string()).default([]),
  managedOAuth: z.enum(["yes", "no", "unknown"]),
  /** The callback URL Composio's docs show for this toolkit, verbatim. */
  redirectUriInDocs: z.string().optional(),
  /** Fields Composio asks for when you bring your own app. */
  fields: z.array(z.string()).default([]),
  note: z.string().optional(),
  claimIds: z.array(z.string()).default([]),
});
export type ComposioInfo = z.infer<typeof ComposioInfo>;

/**
 * The provider's own OAuth 2.0 endpoints, so a guide can show the raw flow (authorize, exchange, refresh, first call)
 * without any middleman. Every value must be backed by a claim that quotes the provider's docs.
 */
export const OAuthInfo = z.object({
  /** Where you send the user to approve your app, e.g. https://github.com/login/oauth/authorize */
  authorizeUrl: z.url(),
  /** Where your server exchanges the code (and refresh token) for tokens. */
  tokenUrl: z.url(),
  /** The authorize parameter that carries the scopes: "scope" almost everywhere; Slack user scopes use "user_scope". */
  scopeParam: z.string().default("scope"),
  /** How the scope list is joined in the authorize URL: a space (most providers) or a comma (Slack, Facebook). */
  scopeSeparator: z.enum(["space", "comma"]).default("space"),
  /** Extra authorize parameters the provider documents, e.g. { access_type: "offline", prompt: "consent" } for Google. */
  extraAuthorizeParams: z.record(z.string(), z.string()).default({}),
  /** How the token endpoint expects the client secret: in the request body, or HTTP Basic auth. */
  clientAuth: z.enum(["body", "basic", "unknown"]).default("body"),
  /** How the token request is sent: a form-encoded POST (most), a JSON POST (Notion), or GET query parameters (Meta). */
  tokenRequest: z.enum(["form", "json", "query"]).default("form"),
  /** Headers the provider requires on token and API calls, e.g. { "Notion-Version": "..." }. */
  headers: z.record(z.string(), z.string()).default({}),
  /** Some providers answer HTTP 200 with an error body (Slack: { "ok": false }): the boolean field to check. */
  okField: z.string().optional(),
  /** Does the provider issue refresh tokens for this kind of app? */
  refresh: z.enum(["yes", "no", "optional", "unknown"]).default("unknown"),
  pkce: z.enum(["required", "supported", "no", "unknown"]).default("unknown"),
  /** A cheap read-only call that proves the token works, e.g. GET https://api.github.com/user */
  firstCall: z.object({ method: z.enum(["GET", "POST"]).default("GET"), url: z.url(), what: z.string() }).optional(),
  /** Anything a developer would get wrong in the raw flow (token lifetimes, header names, required params). */
  notes: z.array(z.string()).default([]),
  claimIds: z.array(z.string()).default([]),
});
export type OAuthInfo = z.infer<typeof OAuthInfo>;

export const Guidance = z.object({
  title: z.string(),
  items: z.array(z.string()).min(1),
  claimIds: z.array(z.string()).default([]),
});

export const Gotcha = z.object({
  title: z.string(),
  detail: z.string(),
  claimIds: z.array(z.string()).default([]),
});

export const HandsOn = z.object({
  status: z.enum(["not-run", "partial", "done"]),
  summary: z.string().optional(),
  entries: z
    .array(
      z.object({
        date: z.string(),
        what: z.string(),
        result: z.string(),
        evidenceFile: z.string().optional(),
      }),
    )
    .default([]),
});

export const RunLog = z.object({
  builtAt: z.string(),
  input: z.string(),
  /** Where the official domain came from: the address typed in, a link on Composio's page, or a search result. */
  domainSource: z.enum(["typed", "composio", "search"]).nullable().optional(),
  task: z.string().default(""),
  whoConnects: WhoConnects,
  access: Access,
  model: z.string().nullable(),
  attempts: z.array(z.object({ model: z.string(), result: z.string(), ms: z.number() })).default([]),
  steps: z
    .array(z.object({ name: z.string(), ms: z.number(), status: z.string(), note: z.string().default("") }))
    .default([]),
  resolvedDomain: z.string().nullable(),
  pagesRead: z.array(z.string()).default([]),
  quotesMatched: z.number(),
  quotesTotal: z.number(),
});
export type RunLog = z.infer<typeof RunLog>;

export const Guide = z.object({
  id: z.string().regex(/^[a-z0-9_-]+$/),
  kind: z.enum(["library", "generated"]),
  /**
   * tested: I set it up myself; docs-checked: built from official pages, quotes matched;
   * generated: written by the live agent; partial: the agent failed, built without AI.
   */
  status: z.enum(["tested", "docs-checked", "generated", "partial"]),
  app: z.object({
    name: z.string(),
    provider: z.string(),
    homepage: z.url().optional(),
    /** Where you create the OAuth app. */
    developerPortal: z.url().optional(),
    docsHome: z.url().optional(),
  }),
  /** One sentence for the library list: what makes this app easy or hard. */
  oneLiner: z.string(),
  lastChecked: z.string(),
  useCases: z.array(UseCase).min(1),
  defaultUseCase: z.string(),
  steps: z.array(Step).min(1),
  claims: z.array(Claim).default([]),
  docs: z.array(OfficialDoc).default([]),
  videos: z.array(Video).default([]),
  /** The provider's raw OAuth endpoints. Optional: the code section falls back to Composio only without it. */
  oauth: OAuthInfo.optional(),
  composio: ComposioInfo,
  switchPlan: z.object({
    startOn: z.enum(["managed", "own"]),
    switchWhen: z.array(z.string()).default([]),
    switchCost: z.array(z.string()).default([]),
    claimIds: z.array(z.string()).default([]),
  }),
  guidance: z.array(Guidance).default([]),
  /** Where the docs are wrong, outdated, or disagree with each other. */
  gotchas: z.array(Gotcha).default([]),
  couldNotVerify: z.array(z.string()).default([]),
  handsOn: HandsOn.default({ status: "not-run", entries: [] }),
  run: RunLog.optional(),
});
export type Guide = z.infer<typeof Guide>;
/** What a library file is written as (defaults may be left out). */
export type GuideInput = z.input<typeof Guide>;

/**
 * Problems zod cannot express: dangling ids, missing blocker help, unquoted official claims,
 * gate steps that cite nothing, and waits whose minimum is larger than their maximum.
 */
export function integrityProblems(g: Guide): string[] {
  const out: string[] = [];
  const stepIds = new Set(g.steps.map((s) => s.id));
  const claimIds = new Set(g.claims.map((c) => c.id));
  const used = new Set(g.useCases.flatMap((u) => u.stepIds));
  for (const s of g.steps) if (!used.has(s.id)) out.push(`step ${s.id} is on no path`);
  for (const u of g.useCases) {
    const dup = u.stepIds.filter((id, i) => u.stepIds.indexOf(id) !== i);
    if (dup.length) out.push(`use case ${u.id} lists step ${[...new Set(dup)].join(", ")} more than once`);
  }
  const seen = new Set<string>();
  for (const c of g.claims) {
    if (seen.has(c.id)) out.push(`duplicate claim id ${c.id}`);
    seen.add(c.id);
    if ((c.label === "official" || c.label === "docs-disagree") && !c.sources.some((s) => s.quote.trim()))
      out.push(`${c.id}: ${c.label} claim has no quoted source`);
    if (c.label === "docs-disagree" && c.sources.filter((s) => s.quote.trim()).length < 2)
      out.push(`${c.id}: docs-disagree needs two quoted sources`);
    if (c.label === "estimate" && !c.estimateReason) out.push(`${c.id}: estimate without estimateReason`);
  }
  const ref = (where: string, ids: string[]) => {
    for (const id of ids) if (!claimIds.has(id)) out.push(`${where} cites unknown claim ${id}`);
  };
  if (!g.useCases.some((u) => u.id === g.defaultUseCase)) out.push(`defaultUseCase ${g.defaultUseCase} not found`);
  for (const u of g.useCases) {
    for (const id of u.stepIds) if (!stepIds.has(id)) out.push(`use case ${u.id} lists unknown step ${id}`);
    ref(`use case ${u.id} managedCovers`, u.managedCovers.claimIds);
    for (const s of u.scopes) ref(`scope ${s.name}`, s.claimIds);
  }
  for (const s of g.steps) {
    ref(`step ${s.id}`, s.claimIds);
    if (s.effortMinutes) ref(`step ${s.id} effort`, [s.effortMinutes.claimId]);
    if (s.wait) ref(`step ${s.id} wait`, s.wait.claimIds);
    if (s.wait?.min && s.wait.max) {
      const min = toDays(s.wait.min);
      const max = toDays(s.wait.max);
      if (min !== null && max !== null && min > max) out.push(`step ${s.id} wait min is larger than max`);
    }
    if (s.gate !== "none" && s.claimIds.length === 0 && !s.wait?.claimIds.length)
      out.push(`gate step ${s.id} cites no claim`);
    if (s.gate !== "none" && s.ifBlocked.length === 0) out.push(`gate step ${s.id} has no ifBlocked help`);
    for (const b of s.ifBlocked) {
      ref(`step ${s.id} ifBlocked`, b.claimIds);
      if (b.claimIds.length === 0 && !b.estimateReason)
        out.push(`step ${s.id}: ifBlocked "${b.symptom}" needs claimIds or an estimateReason`);
    }
  }
  ref("composio", g.composio.claimIds);
  if (g.oauth) {
    ref("oauth", g.oauth.claimIds);
    if (g.kind === "library" && g.oauth.claimIds.length === 0) out.push("oauth endpoints cite no claim");
  }
  ref("switchPlan", g.switchPlan.claimIds);
  for (const x of g.guidance) ref(`guidance "${x.title}"`, x.claimIds);
  for (const x of g.gotchas) ref(`gotcha "${x.title}"`, x.claimIds);
  return out;
}
