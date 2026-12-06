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

/** One Tavily search, cached for 7 days by query. */
export async function tavilySearch(
  query: string,
  opts: { includeDomains?: string[]; maxResults?: number } = {},
): Promise<{ hits: SearchHit[]; cached: boolean }> {
  const key = process.env.TAVILY_API_KEY;
  if (!key) throw new SearchError("TAVILY_API_KEY is not set", "NO_KEY");
  const cacheKey = `search:${createHash("sha1").update(JSON.stringify([query, opts])).digest("hex")}`;
  const store = getStore();
  const hit = await store.get<SearchHit[]>(cacheKey);
  if (hit) return { hits: hit, cached: true };
  let res: Response;
  try {
    res = await fetch("https://api.tavily.com/search", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({
        query,
        search_depth: "basic",
        max_results: opts.maxResults ?? 8,
        include_domains: opts.includeDomains,
      }),
      signal: AbortSignal.timeout(15000),
    });
  } catch (e) {
    const timeout = e instanceof Error && e.name === "TimeoutError";
    throw new SearchError(timeout ? "timeout after 15 s" : "network error", timeout ? "TIMEOUT" : "NETWORK");
  }
  if (!res.ok) throw new SearchError(`HTTP ${res.status}`, "HTTP");
  const j = (await res.json()) as { results?: { title?: string; url?: string; content?: string }[] };
  const hits = (j.results ?? [])
    .filter((r) => r.url)
    .map((r) => ({ title: r.title ?? r.url!, url: r.url!, content: (r.content ?? "").slice(0, 500) }));
  await store.set(cacheKey, hits, WEEK);
  return { hits, cached: false };
}

export function searchQueries(app: string): string[] {
  return [
    `${app} OAuth app client ID redirect URI developer documentation`,
    `${app} OAuth scopes app review verification marketplace`,
    `${app} developer API docs authentication`,
  ];
}
