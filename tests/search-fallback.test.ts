import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { SearchError, webSearch } from "../lib/agent/search";
import { getStore } from "../lib/store";

const KEYS = ["TAVILY_API_KEY", "SERPER_API_KEY", "SERP_API_KEY"];
let saved: Record<string, string | undefined>;
beforeAll(() => {
  for (const k of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"]) delete process.env[k];
});
beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  Object.assign(process.env, { TAVILY_API_KEY: "t", SERPER_API_KEY: "s", SERP_API_KEY: "p" });
});
afterEach(() => {
  for (const k of KEYS) if (saved[k] === undefined) delete process.env[k];
  else process.env[k] = saved[k];
  vi.unstubAllGlobals();
});

let n = 0;
const q = () => `airtable oauth ${++n} ${Math.random()}`; // a fresh query each test, so the cache never answers

function route(handlers: Record<string, (url: URL, init?: RequestInit) => Response>) {
  const calls: { host: string; url: URL; init?: RequestInit }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (u: string, init?: RequestInit) => {
      const url = new URL(u);
      calls.push({ host: url.host, url, init });
      const h = handlers[url.host];
      return h ? h(url, init) : new Response("no", { status: 500 });
    }),
  );
  return calls;
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

describe("webSearch", () => {
  it("uses Tavily when it answers", async () => {
    const calls = route({ "api.tavily.com": () => json({ results: [{ title: "T", url: "https://airtable.com/developers", content: "c" }] }) });
    const r = await webSearch(q());
    expect(r.hits[0].url).toBe("https://airtable.com/developers");
    expect(calls.map((c) => c.host)).toEqual(["api.tavily.com"]);
  });

  it("falls back to Serper when Tavily refuses the key", async () => {
    const calls = route({
      "api.tavily.com": () => json({ detail: "Unauthorized" }, 401),
      "google.serper.dev": () => json({ organic: [{ title: "Airtable OAuth", link: "https://airtable.com/developers/web/guides/oauth-integrations", snippet: "s" }] }),
    });
    const r = await webSearch(q());
    expect(r.hits).toEqual([{ title: "Airtable OAuth", url: "https://airtable.com/developers/web/guides/oauth-integrations", content: "s" }]);
    const serper = calls.find((c) => c.host === "google.serper.dev")!;
    expect((serper.init?.headers as Record<string, string>)["X-API-KEY"]).toBe("s");
  });

  it("falls back to SerpApi when Tavily and Serper both fail, and keeps domain limits", async () => {
    const calls = route({
      "api.tavily.com": () => json({}, 429),
      "google.serper.dev": () => json({}, 403),
      "serpapi.com": () => json({ organic_results: [{ title: "Video", link: "https://www.youtube.com/watch?v=x", snippet: "v" }] }),
    });
    const r = await webSearch(q(), { includeDomains: ["youtube.com"], maxResults: 6 });
    expect(r.hits[0].url).toBe("https://www.youtube.com/watch?v=x");
    const serp = calls.find((c) => c.host === "serpapi.com")!;
    expect(serp.url.searchParams.get("q")).toContain("site:youtube.com");
    expect(serp.url.searchParams.get("engine")).toBe("google");
  });

  it("skips providers with no key, and says which ones failed when all do", async () => {
    delete process.env.SERPER_API_KEY;
    const calls = route({ "api.tavily.com": () => json({}, 401), "serpapi.com": () => json({}, 500) });
    const err = await webSearch(q()).catch((e) => e);
    expect(err).toBeInstanceOf(SearchError);
    expect(err.message).toContain("Tavily HTTP 401");
    expect(err.message).toContain("SerpApi HTTP 500");
    expect(calls.map((c) => c.host)).toEqual(["api.tavily.com", "serpapi.com"]);
  });

  it("reports NO_KEY only when no search key is set at all", async () => {
    for (const k of KEYS) delete process.env[k];
    const err = await webSearch(q()).catch((e) => e);
    expect(err.code).toBe("NO_KEY");
  });

  it("caches a fallback answer like any other", async () => {
    const query = q();
    route({ "api.tavily.com": () => json({}, 401), "google.serper.dev": () => json({ organic: [{ title: "A", link: "https://a.dev", snippet: "" }] }) });
    await webSearch(query);
    route({});
    const again = await webSearch(query);
    expect(again.cached).toBe(true);
    expect(again.hits[0].url).toBe("https://a.dev");
    await getStore().del("x");
  });
});
