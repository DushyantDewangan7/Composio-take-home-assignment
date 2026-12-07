import { createHash } from "node:crypto";
import { getStore } from "../store";
import type { SearchHit } from "./types";

const WEEK = 7 * 24 * 3600;

export class SearchError extends Error {
  constructor(
    message: string,
    /** NO_KEY: search is switched off on this deployment, so a retry cannot help. */
    public code: "NO_KEY" | "TIMEOUT" | "HTTP" | "NETWORK" = "HTTP",
  ) {
    super(message);
  }
}

type Opts = { includeDomains?: string[]; maxResults?: number };

/** POST or GET with a 15 s limit; network trouble and timeouts become SearchErrors named after the provider. */
async function call(name: string, url: string, init: RequestInit): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, signal: AbortSignal.timeout(15000) });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    throw new SearchError(`${name} ${timeout ? "timeout after 15 s" : "network error"}`, timeout ? "TIMEOUT" : "NETWORK");
  }
  if (!res.ok) throw new SearchError(`${name} HTTP ${res.status}`, "HTTP");
  return res.json();
}

const hit = (title: string | undefined, url: string, content: string | undefined): SearchHit => ({ title: title ?? url, url, content: (content ?? "").slice(0, 500) });

/** Google-style query with the domain limit written into it (Serper and SerpApi have no domain filter of their own). */
const googleQuery = (query: string, o: Opts) =>
  o.includeDomains?.length ? `${query} (${o.includeDomains.map((d) => `site:${d}`).join(" OR ")})` : query;

const PROVIDERS: { name: string; keyEnv: string; run: (key: string, query: string, o: Opts) => Promise<SearchHit[]> }[] = [
  {
    name: "Tavily",
    keyEnv: "TAVILY_API_KEY",
    run: async (key, query, o) => {
      const j = (await call("Tavily", "https://api.tavily.com/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
        body: JSON.stringify({ query, search_depth: "basic", max_results: o.maxResults ?? 8, include_domains: o.includeDomains }),
      })) as { results?: { title?: string; url?: string; content?: string }[] };
      return (j.results ?? []).filter((r) => r.url).map((r) => hit(r.title, r.url!, r.content));
    },
  },
  {
    name: "Serper",
    keyEnv: "SERPER_API_KEY",
    run: async (key, query, o) => {
      const j = (await call("Serper", "https://google.serper.dev/search", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-API-KEY": key },
        body: JSON.stringify({ q: googleQuery(query, o), num: o.maxResults ?? 8 }),
      })) as { organic?: { title?: string; link?: string; snippet?: string }[] };
      return (j.organic ?? []).filter((r) => r.link).map((r) => hit(r.title, r.link!, r.snippet));
    },
  },
  {
    name: "SerpApi",
    keyEnv: "SERP_API_KEY",
    run: async (key, query, o) => {
      const u = new URL("https://serpapi.com/search.json");
      u.searchParams.set("engine", "google");
      u.searchParams.set("q", googleQuery(query, o));
      u.searchParams.set("num", String(o.maxResults ?? 8));
      u.searchParams.set("api_key", key);
      const j = (await call("SerpApi", u.toString(), { method: "GET" })) as { organic_results?: { title?: string; link?: string; snippet?: string }[] };
      return (j.organic_results ?? []).filter((r) => r.link).map((r) => hit(r.title, r.link!, r.snippet));
    },
  },
];

/**
 * One web search, cached for 7 days by query. Tries Tavily, then Serper, then SerpApi, skipping any
 * without a key, so one provider's bad key or used-up credits doesn't leave the guide without sources.
 */
export async function webSearch(query: string, opts: Opts = {}): Promise<{ hits: SearchHit[]; cached: boolean }> {
  const usable = PROVIDERS.filter((p) => process.env[p.keyEnv]);
  if (!usable.length) throw new SearchError("no search key is set (TAVILY_API_KEY, SERPER_API_KEY or SERP_API_KEY)", "NO_KEY");
  const cacheKey = `search:${createHash("sha1").update(JSON.stringify([query, opts])).digest("hex")}`;
  const store = getStore();
  const cachedHits = await store.get<SearchHit[]>(cacheKey);
  if (cachedHits) return { hits: cachedHits, cached: true };
  const failures: SearchError[] = [];
  for (const p of usable) {
    try {
      const hits = await p.run(process.env[p.keyEnv]!, query, opts);
      await store.set(cacheKey, hits, WEEK);
      return { hits, cached: false };
    } catch (e) {
      failures.push(e instanceof SearchError ? e : new SearchError(`${p.name} error`, "HTTP"));
    }
  }
  const last = failures[failures.length - 1];
  throw new SearchError(failures.map((f) => f.message).join("; "), last.code);
}

export function searchQueries(app: string): string[] {
  return [
    `${app} OAuth app client ID redirect URI developer documentation`,
    `${app} OAuth scopes app review verification marketplace`,
    `${app} developer API docs authentication`,
  ];
}
