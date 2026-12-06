import { Guide, Unit, integrityProblems, type Claim, type GuideInput, type Step } from "../guide-schema";
import { normalizeText, quoteMatchesContiguous } from "../quotes";
import { keptSteps, normalizeActor, normalizeGate, resolvePath, slug, type Draft } from "./write";
import { domainVerified, type JobState, type Page } from "./types";

const today = () => new Date().toISOString().slice(0, 10);

/** Words that mean a human has to do the step, whatever the model said. */
const HUMAN_ONLY = /\b(log ?in|sign ?in|2fa|two-factor|password|payment|pay |billing|submit|verify (your )?business|business verification|legal|terms|agreement|screencast|record (a )?video|upload (your )?documents?)\b/i;

type DraftClaim = Draft["claims"][number];

/**
 * The claims compose keeps: non-empty text, first of each id. checkQuotes and
 * composeGuide both use this, so a repeated id can never borrow another claim's result.
 */
export function keptClaims(draft: Pick<Draft, "claims">): { c: DraftClaim; id: string }[] {
  const out: { c: DraftClaim; id: string }[] = [];
  for (const c of draft.claims) {
    if (!c.text.trim()) continue;
    const id = `c-${slug(c.id.replace(/^c-/, ""))}`;
    if (out.some((x) => x.c.id === c.id || x.id === id)) continue;
    out.push({ c, id });
  }
  return out;
}

const quoteOk = (c: DraftClaim, page: Page | undefined) =>
  Boolean(page && c.quote.trim().length >= 12 && quoteMatchesContiguous(c.quote, page.text));

/** Check every quote against the exact page text the model saw. */
export function checkQuotes(draft: Draft, pages: Page[]): Record<string, boolean> {
  const byId = new Map(pages.map((p) => [p.id.toUpperCase(), p]));
  const out: Record<string, boolean> = {};
  for (const { c } of keptClaims(draft)) out[c.id] = quoteOk(c, byId.get(c.source.trim().toUpperCase()));
  return out;
}

const UNIT_WORDS: Record<Unit, string> = {
  minutes: "(?:minutes?|mins?)",
  hours: "(?:hours?|hrs?)",
  days: "(?:calendar\\s+)?days?",
  "business-days": "(?:business|working)[\\s-]+days?",
  weeks: "weeks?",
};

/**
 * True when the quote states `value` as a number followed by a word for `unit`:
 * "up to 6 weeks", "5-10 business days", "5 to 10 business days", "a 6-week review".
 * "10 business days" does not support unit "days"; "several weeks" supports nothing.
 */
export function quoteSupportsWait(quote: string, value: number, unit: Unit): boolean {
  const q = normalizeText(quote);
  const v = String(value).replace(".", "\\.");
  const re = new RegExp(`(?<![\\d.])${v}(?![\\d.])\\s*(?:(?:-|to|or|and)\\s*\\d+(?:\\.\\d+)?\\s*)?(?:-\\s*)?${UNIT_WORDS[unit]}\\b`);
  return re.test(q);
}

export function composeGuide(job: JobState, draft: Draft, pages: Page[], results: Record<string, boolean>): Guide {
  const pageById = new Map(pages.map((p) => [p.id.toUpperCase(), p]));
  const builtOn = today();
  const notes: string[] = [];

  // Claims: matched quotes from confirmed pages are official; the rest could not be verified.
  const idMap = new Map<string, string>();
  const claims: Claim[] = [];
  const failed: string[] = [];
  const kept = keptClaims(draft);
  for (const { c, id } of kept) {
    idMap.set(c.id, id);
    const page = pageById.get(c.source.trim().toUpperCase());
    const matched = results[c.id] === true && quoteOk(c, page);
    const typedSite = matched && page?.official === "user-supplied";
    claims.push({
      id,
      text: c.text,
      label: matched && !typedSite ? "official" : "could-not-verify",
      sources: page ? [{ url: page.url, quote: c.quote.slice(0, 600), fetchedAt: builtOn }] : [],
    });
    if (!matched) failed.push(`${c.text} (quote not found on the cited page)`);
    else if (typedSite && page)
      failed.push(`${c.text} (quoted from ${hostOf(page.url)}, the site you typed; Composio's toolkit page does not link to it, so it is not counted as official)`);
  }
  const mapIds = (ids: string[]) => [...new Set(ids.map((i) => idMap.get(i)).filter((x): x is string => Boolean(x)))];
  const claimById = (id: string) => claims.find((c) => c.id === id);

  // Composio facts the code checked itself.
  const comp = job.composio;
  if (comp?.api) {
    claims.push({
      id: "c-composio-api",
      text: `Composio's toolkit API lists managed auth for: ${comp.api.managedSchemes.join(", ") || "none"}.`,
      label: "checked",
      sources: [],
    });
  }

  // Steps.
  const keptStepList = keptSteps(draft);
  const steps: Step[] = [];
  for (const { s, id } of keptStepList) {
    const modelActor = normalizeActor(s.actor);
    let actor = modelActor;
    if (actor === "agent" && HUMAN_ONLY.test(`${s.title} ${s.detail}`)) actor = s.agentPrompt ? "agent-drafts-you-submit" : "you";
    const { gate, note: gateNote } = normalizeGate(s.gate, { hasWait: Boolean(s.wait), actor: modelActor });
    if (gateNote) notes.push(`Format note: step "${s.title}": ${gateNote}.`);
    const effort = s.effortMinutes
      ? { min: Math.max(0, s.effortMinutes.min), max: Math.max(0, s.effortMinutes.min, s.effortMinutes.max) }
      : null;
    const effortClaim = effort ? `c-effort-${id}` : null;
    if (effortClaim && effort) {
      claims.push({
        id: effortClaim,
        text: `"${s.title}" takes about ${effort.min}–${effort.max} minutes of hands-on work.`,
        label: "estimate",
        estimateReason: "The agent's estimate from the steps on the official pages. Nobody timed it.",
        sources: [],
      });
    }
    if (s.wait && s.wait.minValue !== null && s.wait.maxValue !== null && s.wait.minValue > s.wait.maxValue)
      s.wait = { ...s.wait, minValue: s.wait.maxValue, maxValue: s.wait.minValue };
    const waitClaims = s.wait ? mapIds(s.wait.claimIds) : [];
    const parsedUnit = s.wait ? Unit.safeParse(s.wait.unit.trim().toLowerCase().replace(/[\s_]+/g, "-")) : null;
    const waitUnit = parsedUnit?.success ? parsedUnit.data : null;
    // A wait counts as known only when an official quote it cites states the same number and unit.
    let waitKnown = false;
    if (s.wait && waitUnit && s.wait.maxValue !== null) {
      const official = waitClaims.map(claimById).filter((c): c is Claim => c?.label === "official");
      const states = (value: number) => official.some((c) => c.sources.some((src) => quoteSupportsWait(src.quote, value, waitUnit)));
      waitKnown = states(s.wait.maxValue) && (s.wait.minValue === null || states(s.wait.minValue));
      if (!waitKnown && official.length && gate !== "none")
        notes.push(`The wait on "${s.title}" (${s.wait.maxValue} ${waitUnit}) is not stated in the quote it cites, so it counts as unknown.`);
    }
    if (s.wait && gate === "none" && (s.wait.maxValue !== null || s.wait.minValue !== null))
      notes.push(`Format note: step "${s.title}" gave a wait but no gate, so the wait is not counted.`);
    const links = s.links
      .map((l) => {
        const p = pageById.get(l.source.trim().toUpperCase());
        return p ? { label: l.label || p.title, url: p.url } : null;
      })
      .filter((l): l is { label: string; url: string } => l !== null);
    steps.push({
      id,
      title: s.title,
      actor,
      gate,
      detail: s.detail,
      substeps: s.substeps.slice(0, 10),
      links,
      effortMinutes: effortClaim && effort ? { ...effort, claimId: effortClaim } : undefined,
      wait:
        s.wait && gate !== "none"
          ? {
              min: waitUnit && s.wait.minValue !== null ? { value: Math.max(0, s.wait.minValue), unit: waitUnit } : null,
              max: waitUnit && s.wait.maxValue !== null ? { value: Math.max(0, s.wait.maxValue), unit: waitUnit } : null,
              known: waitKnown,
              claimIds: waitClaims,
            }
          : undefined,
      agentCan: s.agentCan || undefined,
      youMust: s.youMust || undefined,
      agentPrompt: s.agentPrompt || undefined,
      ifBlocked: s.ifBlocked.map((b) => {
        const ids = mapIds(b.claimIds);
        return {
          symptom: b.symptom,
          cause: b.cause,
          fix: b.fix,
          claimIds: ids,
          estimateReason: ids.length ? undefined : b.estimateReason || "The agent's suggestion; no page backs it.",
        };
      }),
      claimIds: mapIds(s.claimIds),
    });
  }
  const scopeFor = (names: string[]) =>
    draft.scopes
      .filter((s) => names.length === 0 || names.includes(s.name))
      .map((s) => ({ name: s.name, tier: s.tier || "none", purpose: s.purpose, claimIds: mapIds(s.claimIds) }));
  const managed = comp?.managedOAuth ?? "unknown";
  const pathFor = (who: "team" | "customers") => {
    const p = draft.paths[who];
    const label = p.label || (who === "team" ? "Only my team connects" : "My customers connect");
    let stepIds = resolvePath(p.stepIds, keptStepList);
    const unknown = p.stepIds.filter((i) => resolvePath([i], keptStepList).length === 0);
    if (stepIds.length === 0) {
      // Never fall back to one step: that could hide every gate. Show them all.
      stepIds = steps.map((s) => s.id);
      notes.push(`Format note: the model's step list for "${label}" matched none of its steps, so all steps are shown.`);
    } else if (unknown.length) {
      notes.push(`Format note: "${label}" listed step ids that match no step (${unknown.slice(0, 3).join(", ")}); they were left out.`);
    }
    return {
      id: who,
      label,
      whoConnects: who,
      access: job.access,
      summary: p.summary,
      scopes: scopeFor(p.scopeNames),
      managedCovers: {
        value: managed === "no" ? ("no" as const) : ("unknown" as const),
        note:
          managed === "no"
            ? "Composio has no managed OAuth app for this toolkit, so everyone brings their own."
            : managed === "yes"
              ? "Composio offers a managed app, but nothing checked here says which scopes it covers."
              : "Not checked.",
        claimIds: comp?.api ? ["c-composio-api"] : [],
      },
      stepIds,
      keywords: [],
    };
  };
  const useCases = [pathFor("team"), pathFor("customers")];

  const docUrls = new Set<string>();
  const docs = draft.docs
    .map((d) => {
      const p = pageById.get(d.source.trim().toUpperCase());
      if (!p || docUrls.has(p.url)) return null;
      docUrls.add(p.url);
      return { url: p.url, title: p.title, publisher: publisherFor(p, job), summary: d.summary };
    })
    .filter((d): d is NonNullable<typeof d> => d !== null);
  for (const p of pages) {
    if (docUrls.has(p.url)) continue;
    docs.push({ url: p.url, title: p.title, publisher: publisherFor(p, job), summary: "Read by the agent while writing this guide." });
  }

  const matched = kept.filter(({ c }) => results[c.id] === true).length;

  const input: GuideInput = {
    id: job.guideId ?? `gen_${job.id}`,
    kind: "generated",
    status: "generated",
    app: {
      name: job.app?.name ?? job.input,
      provider: job.app?.name ?? job.input,
      homepage: domainVerified(job) ? `https://${job.officialDomain}` : undefined,
      docsHome: pages.find((p) => p.official === "provider")?.url,
    },
    oneLiner: draft.oneLiner || `What it takes to set up your own ${job.app?.name ?? job.input} OAuth app.`,
    lastChecked: builtOn,
    useCases,
    defaultUseCase: job.whoConnects,
    steps,
    claims,
    docs,
    videos: (job.videos ?? []).map((v) => ({
      ...v,
      note: v.official
        ? "Found by the agent on the provider's channel. Check the date: screens may have moved."
        : "Found by the agent. The channel's owner was not confirmed: check it against the official pages.",
      checkedOn: builtOn,
    })),
    oauth: oauthFromDraft(draft, pages, mapIds),
    composio: composioInfo(job),
    switchPlan: {
      startOn: managed === "yes" ? "managed" : "own",
      switchWhen: managed === "yes" ? ["You need your own brand on the consent screen", "You need scopes or rate limits the managed app does not give you"] : [],
      switchCost: managed === "yes" ? ["Every user who connected through the managed app has to connect again", "Triggers have to be set up again"] : [],
    },
    guidance: draft.guidance.filter((g) => g.items.length > 0).map((g) => ({ title: g.title, items: g.items })),
    gotchas: draft.conflicts.map((c) => ({ title: c.title, detail: c.detail, claimIds: mapIds(c.claimIds) })),
    couldNotVerify: [...draft.couldNotVerify, ...failed, ...notes],
    // The visitor's free-text task is not kept on the public guide: other people open it.
    run: {
      builtAt: new Date().toISOString(),
      input: job.input,
      whoConnects: job.whoConnects,
      access: job.access,
      model: job.draftModel ?? null,
      attempts: job.attempts,
      steps: job.log.map((l) => ({ name: l.name, ms: l.ms, status: l.status, note: l.note })),
      resolvedDomain: job.officialDomain ?? null,
      domainSource: job.domainSource ?? null,
      pagesRead: pages.map((p) => p.url),
      quotesMatched: matched,
      quotesTotal: kept.length,
    },
  };

  const parsed = Guide.parse(input);
  // Drop dangling references rather than failing the whole guide.
  const known = new Set(parsed.claims.map((c) => c.id));
  for (const s of parsed.steps) {
    s.claimIds = s.claimIds.filter((i) => known.has(i));
    for (const b of s.ifBlocked) b.claimIds = b.claimIds.filter((i) => known.has(i));
    if (s.gate !== "none" && s.ifBlocked.length === 0)
      s.ifBlocked.push({
        symptom: `You are stuck on "${s.title}".`,
        cause: "The official pages the agent read did not describe what goes wrong here.",
        fix: "Open the linked official page and contact the provider's developer support.",
        claimIds: [],
        estimateReason: "Generic advice: no source covered this failure.",
      });
  }
  const problems = integrityProblems(parsed);
  if (problems.length) parsed.couldNotVerify.push(...problems.map((p) => `Format note: ${p}`));
  return parsed;
}

/** When the agent cannot finish: everything the code found, written without AI. */
export function composePartialGuide(job: JobState, reason: string): Guide {
  const pages = job.pages ?? [];
  const comp = job.composio;
  const name = job.app?.name ?? job.input;
  const verified = domainVerified(job);
  const read = pages.filter((p) => p.official !== "composio");
  const readUrls = new Set(pages.map((p) => p.url));
  const unreadable = (
    job.pageFailures?.length
      ? job.pageFailures
      : (job.urls ?? []).filter((u) => !readUrls.has(u)).map((url) => ({ url, reason: "not read" }))
  ).filter((f) => !readUrls.has(f.url));
  const links = [
    ...read.map((p) => ({ label: p.official === "user-supplied" ? `${p.title} (the site you typed)` : p.title, url: p.url })),
    ...unreadable.map((f) => ({ label: `${f.url} (the agent could not read it: ${f.reason})`, url: f.url })),
    ...(comp?.docsUrl ? [{ label: `Composio's ${name} toolkit page`, url: comp.docsUrl }] : []),
  ].slice(0, 12);
  if (links.length === 0 && job.officialDomain)
    links.push({ label: `${job.officialDomain}${verified ? "" : " (the site you typed)"}`, url: `https://${job.officialDomain}` });

  const found: string[] = [];
  if (read.some((p) => p.official === "provider")) found.push("the provider's own pages the agent read");
  if (read.some((p) => p.official === "user-supplied")) found.push("pages from the site you typed, which code could not confirm as official");
  if (unreadable.length) found.push("pages the agent found but could not read: open them yourself");
  if (comp?.docsUrl) found.push("Composio's toolkit page");
  const detail = found.length
    ? `${found.length === 1 && comp?.docsUrl ? "The only source found is" : "Sources found:"} ${found.join("; ")}. Retry the agent later for a full guide.`
    : `The agent could not read any official page.${job.officialDomain ? ` Start from the developer site at ${job.officialDomain}.` : " Search the provider's developer site for its OAuth app setup page."} Retry the agent later for a full guide.`;

  const input: GuideInput = {
    id: job.guideId ?? `gen_${job.id}`,
    kind: "generated",
    status: "partial",
    app: { name, provider: name, homepage: verified ? `https://${job.officialDomain}` : undefined },
    // The reason is shown once, in the banner (couldNotVerify[0]); the one-liner stays short.
    oneLiner: `Partial guide for ${name}: the agent could not finish, so this lists the sources it found.`,
    lastChecked: today(),
    useCases: (["team", "customers"] as const).map((who) => ({
      id: who,
      label: who === "team" ? "Only my team connects" : "My customers connect",
      whoConnects: who,
      access: job.access,
      summary: "The agent did not finish, so this path has not been worked out. The sources below are what the agent found.",
      managedCovers: { value: comp?.managedOAuth === "no" ? "no" : "unknown", note: "Not checked." },
      stepIds: ["read-sources"],
    })),
    defaultUseCase: job.whoConnects,
    steps: [
      {
        id: "read-sources",
        title: links.length ? "Start from the pages the agent found" : "Start from the provider's developer site",
        actor: "you",
        gate: "none",
        detail,
        links,
      },
    ],
    docs: pages.map((p) => ({
      url: p.url,
      title: p.title,
      publisher: publisherFor(p, job),
      summary: "Found and read by the agent.",
    })),
    videos: (job.videos ?? []).map((v) => ({ ...v, note: "Found by the agent. Check it against the official pages.", checkedOn: today() })),
    composio: composioInfo(job),
    switchPlan: { startOn: comp?.managedOAuth === "yes" ? "managed" : "own" },
    couldNotVerify: [reason],
    run: {
      builtAt: new Date().toISOString(),
      input: job.input,
      whoConnects: job.whoConnects,
      access: job.access,
      model: null,
      attempts: job.attempts,
      steps: job.log.map((l) => ({ name: l.name, ms: l.ms, status: l.status, note: l.note })),
      resolvedDomain: job.officialDomain ?? null,
      domainSource: job.domainSource ?? null,
      pagesRead: pages.map((p) => p.url),
      quotesMatched: 0,
      quotesTotal: 0,
    },
  };
  return Guide.parse(input);
}

function composioInfo(job: JobState): GuideInput["composio"] {
  const comp = job.composio;
  return {
    toolkitSlug: comp?.toolkit?.slug ?? "none",
    toolkitDocsUrl: comp?.docsUrl ?? undefined,
    authSchemes: comp?.authSchemes ?? [],
    managedOAuth: comp?.managedOAuth ?? "unknown",
    redirectUriInDocs: comp?.redirectUris[0],
    fields: comp?.api?.fields ?? [],
    note: job.composioUnchecked
      ? "Composio's toolkit list did not load while the agent ran, so these Composio facts were not checked."
      : comp && comp.redirectUris.length > 1
        ? `Composio's page prints more than one redirect URI (${comp.redirectUris.join(", ")}). Copy the one your auth config shows.`
        : undefined,
    claimIds: comp?.api ? ["c-composio-api"] : [],
  };
}

function publisherFor(p: Page, job: JobState): string {
  if (p.official === "composio") return "Composio";
  if (p.official === "user-supplied") return hostOf(p.url);
  return job.app?.name ?? hostOf(p.url);
}

function hostOf(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

/**
 * The provider's raw OAuth endpoints from the model's answer, kept only when code finds each URL
 * on an official page the model was given: a model cannot invent an endpoint into the guide.
 */
export function oauthFromDraft(draft: Draft, pages: Page[], mapIds: (ids: string[]) => string[]): GuideInput["oauth"] {
  const o = draft.oauth;
  if (!o) return undefined;
  const official = pages.filter((p) => p.official === "provider" || p.official === "composio").map((p) => p.text.toLowerCase());
  const onAPage = (raw: string | null) => {
    if (!raw) return null;
    let u: URL;
    try {
      u = new URL(raw.trim().replace(/[).,;]+$/, ""));
    } catch {
      return null;
    }
    if (u.protocol !== "https:") return null;
    const bare = `${u.host}${u.pathname}`.replace(/\/$/, "").toLowerCase();
    // Placeholders such as {version} are percent-encoded by URL(): compare the readable form too.
    const readable = decodeURIComponent(bare);
    return official.some((t) => t.includes(bare) || t.includes(readable)) ? `${u.origin}${decodeURIComponent(u.pathname)}` : null;
  };
  const authorizeUrl = onAPage(o.authorizeUrl);
  const tokenUrl = onAPage(o.tokenUrl);
  if (!authorizeUrl || !tokenUrl) return undefined;
  const pick = <T extends string>(v: string | null, allowed: readonly T[], fallback: T): T =>
    v && (allowed as readonly string[]).includes(v.trim().toLowerCase()) ? (v.trim().toLowerCase() as T) : fallback;
  const firstCallUrl = onAPage(o.firstCallUrl);
  return {
    authorizeUrl,
    tokenUrl,
    scopeParam: o.scopeParam && /^[a-z_]{3,20}$/.test(o.scopeParam.trim()) ? o.scopeParam.trim() : "scope",
    scopeSeparator: pick(o.scopeSeparator, ["space", "comma"] as const, "space"),
    clientAuth: pick(o.clientAuth, ["body", "basic", "unknown"] as const, "unknown"),
    tokenRequest: pick(o.tokenRequest, ["form", "json", "query"] as const, "form"),
    refresh: pick(o.refresh, ["yes", "no", "optional", "unknown"] as const, "unknown"),
    pkce: pick(o.pkce, ["required", "supported", "no", "unknown"] as const, "unknown"),
    firstCall: firstCallUrl ? { method: "GET", url: firstCallUrl, what: (o.firstCallWhat ?? "the signed-in account").slice(0, 120) } : undefined,
    notes: [
      "The agent read these endpoints from the provider's pages, and code found each URL on an official page. Check them in the provider's docs before you ship.",
    ],
    claimIds: mapIds(o.claimIds),
  };
}
