import { registrableDomain } from "../match";
import { isPublicHostname } from "../reader";
import type { SearchHit } from "./types";

/** Where the docs domain came from. Only "typed" is a visitor's word, not checked by code. */
export type DomainSource = "typed" | "composio" | "search";

/**
 * Choose the provider's official docs domain without a model: the domain the user
 * typed, else a link on Composio's toolkit page, else a search result whose domain
 * carries the app's name. Never a guess.
 *
 * `trusted` lists the docs domains Composio's own page links to. Composio curated
 * those links, so they count as official without a name match (Jira's docs live on
 * atlassian.com, YouTube's on google.com). A typed domain is official only when it
 * is one of them.
 */
export function pickOfficialDomain(args: {
  appName: string;
  typedDomain: string | null;
  composioLinks: string[];
  hits: SearchHit[];
}): { domain: string | null; reason: string; source: DomainSource | null; trusted: string[] } {
  const composio = composioDocsDomains(args.composioLinks, args.appName);
  const trusted = [...new Set([...(composio.named ? [composio.named] : []), ...composio.docs])];
  if (args.typedDomain && isPublicHostname(args.typedDomain))
    return { domain: registrableDomain(args.typedDomain), reason: "the website you typed", source: "typed", trusted };
  if (composio.named) return { domain: composio.named, reason: "a link on Composio's toolkit page", source: "composio", trusted };
  if (composio.docs[0]) return { domain: composio.docs[0], reason: "a docs link on Composio's toolkit page", source: "composio", trusted };
  const best = bestByName(
    args.hits.filter((h) => !isNoise(h.url)).map((h) => h.url),
    args.appName,
  );
  if (best) return { domain: best, reason: `a search result on ${best}`, source: "search", trusted };
  return { domain: null, reason: "no domain carries the app's name", source: null, trusted };
}

/**
 * Composio's links, cleaned: `named` is the best domain carrying the app's name;
 * `docs` are docs-like domains, most-linked first. Placeholders (example.com,
 * https://url), noise and sign-in consoles are dropped.
 */
function composioDocsDomains(links: string[], appName: string): { named: string | null; docs: string[] } {
  const usable: URL[] = [];
  for (const raw of links) {
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      continue;
    }
    if (!isPublicHostname(u.hostname) || isPlaceholder(u.hostname) || isNoise(raw)) continue;
    usable.push(u);
  }
  const named = bestByName(
    usable.map((u) => u.toString()),
    appName,
  );
  const counts = new Map<string, number>();
  for (const u of usable) {
    if (!isDocsLike(u)) continue;
    const d = registrableDomain(u.hostname);
    if (USER_CONTENT_DOMAIN.test(d)) continue;
    counts.set(d, (counts.get(d) ?? 0) + 1);
  }
  const docs = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([d]) => d);
  return { named, docs };
}

/** The domain with the highest name score (ties: the most URLs on it). Null when no domain scores. */
function bestByName(urls: string[], appName: string): string | null {
  const tally = new Map<string, { score: number; count: number; first: number }>();
  urls.forEach((url, i) => {
    const d = safeDomain(url);
    if (!d) return;
    const score = nameScore(d, appName);
    if (score === 0) return;
    const t = tally.get(d);
    if (t) t.count++;
    else tally.set(d, { score, count: 1, first: i });
  });
  const ranked = [...tally.entries()].sort((a, b) => b[1].score - a[1].score || b[1].count - a[1].count || a[1].first - b[1].first);
  return ranked[0]?.[0] ?? null;
}

const STOP_WORDS = new Set(["app", "api", "the", "for", "and", "com", "my", "a"]);

/**
 * 2 when the domain's first label is the whole name ("helpscout", "googlecalendar"),
 * 1 when it is the brand, the name's first word ("google", "zoho", "linear"),
 * 0 otherwise. No substring matching: "helpdesk" does not count for Help Scout,
 * "calendarlabs" not for Google Calendar, "linearb" not for Linear.
 */
export function nameScore(domain: string, appName: string): number {
  const label = domain.split(".")[0].replace(/[^a-z0-9]/g, "");
  const joined = appName.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (joined.length >= 2 && label === joined) return 2;
  const brand = appName
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .find((w) => w && !STOP_WORDS.has(w));
  if (brand && brand.length >= 3 && label === brand) return 1;
  return 0;
}

const BAD_PATH = /(\/blog\/|\/community\/|\/forum|\/questions\/|\/t\/|\/t5\/|\/discuss|\/trailblazer-community\/|\/feed\/|\/thread|\/news\/|\/press|\/careers|\/pricing)/i;
const GOOD_PATH = /(oauth|auth|scope|permission|app|review|verif|marketplace|publish|distribut|install|rate|limit|token|changelog)/i;
/** User-written pages on an official domain are not official: forums, Q&A, groups, shared documents. */
const FORUM_HOST = /^(community|communities|forums?|discuss|discussions|answers|groups|support-community|trailblazer)\.|^(docs|sites|drive|forms)\.google\.com$|^gist\.github\.com$/i;
/** Platforms anyone can publish on: a link there does not make the whole platform official. */
const USER_CONTENT_DOMAIN = /^(github\.com|github\.io|gitlab\.com|bitbucket\.org|npmjs\.com|pypi\.org|medium\.com|dev\.to|gitbook\.io|readthedocs\.io|notion\.site|substack\.com|wordpress\.com|blogspot\.com|vercel\.app|netlify\.app|herokuapp\.com|pages\.dev)$/i;

/** Up to `max` pages on the official domain(s), docs-like paths first. */
export function pickUrls(domains: string | string[], hits: SearchHit[], extra: string[], max = 6): string[] {
  const allowed = new Set(typeof domains === "string" ? [domains] : domains);
  const all = [...hits.map((h) => h.url), ...extra];
  const seen = new Set<string>();
  const scored: { url: string; score: number }[] = [];
  for (const raw of all) {
    let u: URL;
    try {
      u = new URL(raw);
    } catch {
      continue;
    }
    u.hash = "";
    const url = u.toString();
    if (seen.has(url)) continue;
    seen.add(url);
    if (!allowed.has(registrableDomain(u.hostname)) || !isPublicHostname(u.hostname)) continue;
    if (FORUM_HOST.test(u.hostname)) continue;
    if (BAD_PATH.test(u.pathname) && !/changelog/i.test(u.pathname)) continue;
    let score = 0;
    if (/^(developers?|docs|dev|api|platform)\./i.test(u.hostname)) score += 3;
    if (/^(support|help)\./i.test(u.hostname)) score += 1;
    if (GOOD_PATH.test(u.pathname)) score += 2;
    if (/docs|developer|reference|guide/i.test(u.pathname)) score += 1;
    scored.push({ url, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, max)
    .map((s) => s.url);
}

function safeDomain(url: string): string | null {
  try {
    return registrableDomain(new URL(url).hostname);
  } catch {
    return null;
  }
}

function isPlaceholder(host: string): boolean {
  return /^(example\.(com|org|net)|url|localhost)$/i.test(registrableDomain(host)) || !host.includes(".");
}

/** Docs pages, not sign-in consoles: developer./docs./learn./api. hosts, or /docs and /developer paths. */
function isDocsLike(u: URL): boolean {
  if (/^(console|portal|dashboard|app|apps|login|signin|accounts?|auth|admin|my)\./i.test(u.hostname)) return false;
  return /^(developers?|docs?|learn|api|dev|platform)\./i.test(u.hostname) || /\/(docs?|developers?|api-reference|reference)(\/|$)/i.test(u.pathname);
}

function isNoise(url: string): boolean {
  return /youtube\.com|youtu\.be|reddit\.com|stackoverflow\.com|medium\.com|github\.com\/[^/]+\/[^/]+\/issues/i.test(url);
}
