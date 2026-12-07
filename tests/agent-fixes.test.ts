import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { checkQuotes, composeGuide, composePartialGuide, quoteSupportsWait } from "../lib/agent/compose";
import { matchToolkit, parseToolkitTable, readToolkitPage } from "../lib/agent/composio";
import { msg } from "../lib/agent/errors";
import { nameScore, pickOfficialDomain, pickUrls } from "../lib/agent/pick";
import { isOfficialChannel, verifyVideos } from "../lib/agent/read";
import { advanceJob, createJob, loadJob } from "../lib/agent/runner";
import { toPublic, type JobState, type Page } from "../lib/agent/types";
import { parseDraft, type Draft } from "../lib/agent/write";
import { generateJson } from "../lib/gemini";
import { computeHeadline } from "../lib/headline";
import { htmlToText, isPrivateAddress, publicUrlProblem, readPage } from "../lib/reader";
import { getStore } from "../lib/store";

beforeAll(() => {
  // The in-memory store, never a real Redis, for every test here.
  for (const k of ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN", "KV_REST_API_URL", "KV_REST_API_TOKEN"]) delete process.env[k];
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const PAGES: Page[] = [
  { id: "S1", url: "https://docs.composio.dev/toolkits/miro", title: "Composio: Miro", text: "Composio-managed OAuth available? No", official: "composio" },
  {
    id: "S2",
    url: "https://developers.miro.com/docs/oauth",
    title: "Miro OAuth",
    text: "Apps must be submitted to the Marketplace. Review takes up to 10 business days. App review usually takes up to 6 weeks for apps that request restricted scopes. Review times vary; plan for several weeks before launch.",
    official: "provider",
  },
];

const baseJob = (over: Partial<JobState> = {}) =>
  ({
    id: "abcdefabcdef",
    input: "Miro",
    whoConnects: "customers",
    access: "read",
    task: "read Acme's boards",
    log: [],
    attempts: [],
    app: { name: "Miro", slug: "miro", domain: null },
    composio: { toolkit: null, docsUrl: null, authSchemes: ["OAUTH2"], managedOAuth: "no", redirectUris: [], externalLinks: [], pageText: null, api: null },
    officialDomain: "miro.com",
    domainSource: "search",
    trustedDomains: [],
    ...over,
  }) as unknown as JobState;

type StepIn = Record<string, unknown>;
function draftOf(steps: StepIn[], claims: StepIn[], paths: { team: string[]; customers: string[] }): Draft {
  const parsed = parseDraft(
    JSON.stringify({
      oneLiner: "x",
      claims,
      steps,
      paths: {
        team: { label: "Team", summary: "s", stepIds: paths.team },
        customers: { label: "Customers", summary: "s", stepIds: paths.customers },
      },
    }),
  );
  if (!parsed.ok) throw new Error(parsed.reason);
  return parsed.draft;
}
const compose = (draft: Draft, job = baseJob(), pages = PAGES) => composeGuide(job, draft, pages, checkQuotes(draft, pages));

describe("compose: model output the schema accepts but the guide does not", () => {
  it("skips claims with empty text and clamps or drops negative effort instead of throwing", () => {
    const draft = draftOf(
      [
        { id: "a", title: "Create app", actor: "you", gate: "none", effortMinutes: { min: -5, max: -1 } },
        { id: "b", title: "Configure", actor: "you", gate: "none", effortMinutes: { min: 5, max: 2 } },
      ],
      [{ id: "c-empty", text: "  ", source: "S2", quote: "Review takes up to 10 business days." }],
      { team: ["a", "b"], customers: ["a", "b"] },
    );
    const g = compose(draft);
    expect(g.claims.find((c) => c.id === "c-empty")).toBeUndefined();
    expect(g.steps[0].effortMinutes).toBeUndefined(); // negative effort is rejected by the draft schema
    expect(g.steps[1].effortMinutes).toMatchObject({ min: 5, max: 5 });
  });

  it("a repeated claim id never borrows another claim's quote result", () => {
    const draft = draftOf(
      [{ id: "r", title: "Review", actor: "provider", gate: "review", wait: { minValue: null, maxValue: 10, unit: "business-days", claimIds: ["c-wait"] } }],
      [
        { id: "c-wait", text: "Review is instant.", source: "S2", quote: "Review is instant for every app." },
        { id: "c-wait", text: "Review takes up to 10 business days.", source: "S2", quote: "Review takes up to 10 business days." },
      ],
      { team: ["r"], customers: ["r"] },
    );
    expect(checkQuotes(draft, PAGES)).toEqual({ "c-wait": false });
    const g = compose(draft);
    expect(g.claims.find((c) => c.id === "c-wait")).toMatchObject({ text: "Review is instant.", label: "could-not-verify" });
    expect(g.steps[0].wait?.known).toBe(false);
    expect(g.run?.quotesTotal).toBe(1);
  });

  it("rejects a draft whose path matches no step, or that leaves a gate step off every path", () => {
    const steps = [
      { id: "create-app", title: "Create app", actor: "you", gate: "none" },
      { id: "marketplace-review", title: "Marketplace review", actor: "provider", gate: "marketplace-gate" },
    ];
    const json = (team: string[], customers: string[]) =>
      JSON.stringify({ steps, paths: { team: { label: "", summary: "", stepIds: team }, customers: { label: "", summary: "", stepIds: customers } } });
    expect(parseDraft(json(["create-app"], [])).ok).toBe(false);
    expect(parseDraft(json(["create-app"], ["1", "2"])).ok).toBe(false);
    expect(parseDraft(json(["create-app"], ["create-app"])).ok).toBe(false); // gate step on no path
    expect(parseDraft(json(["create-app"], ["create-app", "marketplace-review"])).ok).toBe(true);
  });

  it("removes repeated steps from a path", () => {
    const draft = draftOf(
      [
        { id: "create-app", title: "Create app", actor: "you", gate: "none", effortMinutes: { min: 5, max: 10 } },
        { id: "Create App", title: "Duplicate", actor: "you", gate: "none" },
      ],
      [],
      { team: ["create-app", "create-app"], customers: ["create-app", "Create App"] },
    );
    const g = compose(draft);
    expect(g.useCases.map((u) => u.stepIds)).toEqual([["create-app"], ["create-app"]]);
  });

  it("reads a gate the model spelled differently as a gate, never as 'none'", () => {
    const draft = draftOf(
      [
        { id: "create", title: "Create app", actor: "you", gate: "none" },
        { id: "wait", title: "Wait for app review", actor: "Provider", gate: "Review", wait: { minValue: null, maxValue: 6, unit: "weeks", claimIds: ["c-six"] } },
        { id: "wait2", title: "Wait again", actor: "provider", gate: "app-review", wait: { minValue: null, maxValue: 6, unit: "weeks", claimIds: ["c-six"] } },
        { id: "odd", title: "Odd gate", actor: "provider", gate: "frobnicate" },
      ],
      [{ id: "c-six", text: "Review takes up to 6 weeks.", source: "S2", quote: "App review usually takes up to 6 weeks for apps that request restricted scopes." }],
      { team: ["create", "wait", "wait2", "odd"], customers: ["create", "wait", "wait2", "odd"] },
    );
    const g = compose(draft);
    expect(g.steps.map((s) => s.gate)).toEqual(["none", "review", "review", "review"]);
    expect(g.steps[1].actor).toBe("provider");
    expect(g.steps[1].wait?.known).toBe(true);
    const h = computeHeadline(g, "customers");
    expect(h.difficulty.value).not.toBe("Easy");
    expect(h.verdict.kind).not.toBe("own");
    expect(g.couldNotVerify.some((n) => n.includes("frobnicate"))).toBe(true);
  });

  it("counts a wait as known only when its quote states the same number and unit", () => {
    expect(quoteSupportsWait("App review usually takes up to 6 weeks.", 6, "weeks")).toBe(true);
    expect(quoteSupportsWait("App review usually takes up to 6 weeks.", 6, "days")).toBe(false);
    expect(quoteSupportsWait("Review times vary; plan for several weeks.", 3, "days")).toBe(false);
    expect(quoteSupportsWait("Review takes up to 10 business days.", 10, "days")).toBe(false);
    expect(quoteSupportsWait("Review takes up to 10 business days.", 10, "business-days")).toBe(true);
    expect(quoteSupportsWait("Review takes 5–10 working days.", 5, "business-days")).toBe(true);
    expect(quoteSupportsWait("a 6-week review", 6, "weeks")).toBe(true);
    expect(quoteSupportsWait("version 16 weeks", 6, "weeks")).toBe(false);

    const step = (unit: string, maxValue: number, claimIds: string[]) => ({
      id: "review",
      title: "Review",
      actor: "provider",
      gate: "review",
      wait: { minValue: null, maxValue, unit, claimIds },
    });
    const claims = [
      { id: "c-six", text: "Six weeks.", source: "S2", quote: "App review usually takes up to 6 weeks for apps that request restricted scopes." },
      { id: "c-other", text: "Submit to marketplace.", source: "S2", quote: "Apps must be submitted to the Marketplace." },
    ];
    const known = (s: StepIn) => compose(draftOf([s], claims, { team: ["review"], customers: ["review"] })).steps[0].wait?.known;
    expect(known(step("weeks", 6, ["c-six"]))).toBe(true);
    expect(known(step("days", 6, ["c-six"]))).toBe(false);
    expect(known(step("weeks", 5, ["c-six"]))).toBe(false);
    expect(known(step("weeks", 6, ["c-other"]))).toBe(false); // an unrelated matched quote proves nothing
  });

  it("never labels quotes from a typed site official unless Composio links to it", () => {
    const pages: Page[] = [{ ...PAGES[1], url: "https://asana-oauth-guide.com/setup", official: "user-supplied" }];
    const draft = draftOf(
      [{ id: "a", title: "Create app", actor: "you", gate: "none" }],
      [{ id: "c-r", text: "Review.", source: "S2", quote: "Review takes up to 10 business days." }],
      { team: ["a"], customers: ["a"] },
    );
    const g = compose(
      draft,
      baseJob({ officialDomain: "asana-oauth-guide.com", domainSource: "typed", trustedDomains: ["asana.com"] }),
      [{ ...pages[0], id: "S2" }],
    );
    expect(g.claims[0].label).toBe("could-not-verify");
    expect(g.app.homepage).toBeUndefined();
    expect(g.docs[0].publisher).toBe("asana-oauth-guide.com");
  });

  it("keeps the visitor's free-text task off the public guide", () => {
    const draft = draftOf([{ id: "a", title: "Create app", actor: "you", gate: "none" }], [], { team: ["a"], customers: ["a"] });
    expect(compose(draft).run?.task).toBe("");
    expect(composePartialGuide(baseJob(), "reason").run?.task).toBe("");
  });

  it("labels only exact provider channels official", () => {
    expect(isOfficialChannel("notion", ["Notion"])).toBe(true);
    expect(isOfficialChannel("slack", ["Slack Developers"])).toBe(true);
    expect(isOfficialChannel("notion", ["Notion Mastery"])).toBe(false);
    expect(isOfficialChannel("box", ["Xbox Tutorials"])).toBe(false);
    expect(isOfficialChannel("shopify", ["Fayyaz Ahmed | Shopify Developer"])).toBe(false);
    expect(isOfficialChannel("salesforce", ["SalesforceByIndian"])).toBe(false);
    expect(isOfficialChannel("gmail", ["Composio"])).toBe(true);
  });
});

describe("partial guide", () => {
  it("links the pages the agent could not read and describes only what it has", () => {
    const job = baseJob({
      input: "foo.com",
      app: { name: "Foo", slug: "foo", domain: "foo.com" },
      officialDomain: "foo.com",
      domainSource: "typed",
      pages: [],
      urls: ["https://developers.foo.com/oauth", "https://foo.com/docs/apps"],
      pageFailures: [
        { url: "https://developers.foo.com/oauth", reason: "HTTP 404" },
        { url: "https://foo.com/docs/apps", reason: "timed out after 15 s" },
      ],
    });
    const reason = msg.pagesUnreadable(job.pageFailures!);
    const g = composePartialGuide(job, reason);
    expect(g.steps[0].links.map((l) => l.url)).toEqual(["https://developers.foo.com/oauth", "https://foo.com/docs/apps"]);
    expect(g.steps[0].detail).not.toContain("Composio's toolkit page");
    expect(g.steps[0].detail).not.toContain("provider's own pages");
    expect(g.oneLiner).not.toContain(reason);
    expect(g.couldNotVerify[0]).toBe(reason);
  });
});

describe("messages built from the real state", () => {
  it("does not repeat the last model message or misuse the plural", () => {
    const last = "Google's free AI tier returned 429 for m3. No other model is left to try.";
    const out = msg.outOfAttempts(3, last);
    expect(out.split("returned 429").length - 1).toBe(1);
    expect(msg.outOfAttempts(1, "x")).toContain("1 attempt.");
  });
  it("search failure: no 'Retry later' without a key, no Composio page that was not read", () => {
    const text = msg.searchFailed({ reasons: ["TAVILY_API_KEY is not set"], keyMissing: true, composioPage: false });
    expect(text).not.toContain("Retry later");
    expect(text).not.toContain("Composio's toolkit page only");
    expect(msg.searchFailed({ reasons: ["HTTP 502"], keyMissing: false, composioPage: true })).toContain("Retry later");
  });
  it("names HTTP 500 as an internal error, not an overload", () => {
    expect(msg.overloaded({ model: "m1", next: "m2", waitSec: 5, status: 500 })).toContain("HTTP 500");
    expect(msg.overloaded({ model: "m1", next: "m2", waitSec: 5, status: 500 })).not.toContain("overloaded");
  });
  it("reports a cut-off answer's finish reason", async () => {
    process.env.GEMINI_API_KEY = "test";
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: '{"steps": [' }] }, finishReason: "MAX_TOKENS" }] }))),
    );
    const res = await generateJson({ model: "m", system: "s", prompt: "p", timeoutMs: 1000 });
    delete process.env.GEMINI_API_KEY;
    expect(res).toMatchObject({ ok: true, finishReason: "MAX_TOKENS" });
  });
});

const TABLE = `| Toolkit | Slug | Tools | Triggers | Auth | Managed App |
|---------|------|-------|----------|------|-------------|
| [Xata](/toolkits/xata.md) | \`XATA\` | 1 | 0 | API_KEY | No |
| [Twitter](/toolkits/twitter.md) | \`TWITTER\` | 1 | 0 | OAUTH2 | Yes |
| [Loomio](/toolkits/loomio.md) | \`LOOMIO\` | 1 | 0 | API_KEY | No |
| [Gitea](/toolkits/gitea.md) | \`GITEA\` | 1 | 0 | API_KEY | No |
| [Gong](/toolkits/gong.md) | \`GONG\` | 1 | 0 | OAUTH2 | No |
| [Notion](/toolkits/notion.md) | \`NOTION\` | 1 | 0 | OAUTH2 | Yes |
| [Sage Intacct](/toolkits/sage_intacct.md) | \`SAGE_INTACCT\` | 1 | 0 | OAUTH2 | No |
| [Asana](/toolkits/asana.md) | \`ASANA\` | 1 | 0 | OAUTH2 | Yes |`;

describe("Composio toolkit match", () => {
  const rows = parseToolkitTable(TABLE);
  it("never matches on a string prefix", () => {
    expect(matchToolkit(rows, "x")).toMatchObject({ row: { slug: "TWITTER" }, exact: true });
    expect(matchToolkit(rows, "loom")).toBeNull();
    expect(matchToolkit(rows, "git")).toBeNull();
    expect(matchToolkit(rows, "go")).toBeNull();
    // A whole-word hit is only a hint: the runner never names the app or the cache key after it.
    expect(matchToolkit(rows, "asana-oauth-guide")?.exact).toBe(false);
  });
  it("treats a whole-word match as a hint, not a fact", () => {
    expect(matchToolkit(rows, "notion calendar")).toMatchObject({ row: { slug: "NOTION" }, exact: false });
    expect(matchToolkit(rows, "sage")).toMatchObject({ row: { slug: "SAGE_INTACCT" }, exact: false });
  });
  it("keeps the FAQ once and drops the front matter", async () => {
    const md = `---\ncanonical_url: x\n---\n\n# Slack\n\n**Auth:** OAUTH2\n\n## Frequently Asked Questions\n\nWhere can I find scopes? Here.\n`;
    vi.stubGlobal("fetch", vi.fn(async () => new Response(md)));
    const page = await readToolkitPage(rows[0]);
    expect(page.pageText!.split("## Frequently Asked Questions").length - 1).toBe(1);
    expect(page.pageText).not.toContain("canonical_url");
  });
});

describe("official domain", () => {
  const hit = (url: string) => ({ title: "", url, content: "" });
  it("scores whole names and brands, never substrings", () => {
    const pick = (appName: string, urls: string[]) => pickOfficialDomain({ appName, typedDomain: null, composioLinks: [], hits: urls.map(hit) }).domain;
    expect(pick("Help Scout", ["https://helpdesk.com/oauth-guide", "https://developer.helpscout.com/x"])).toBe("helpscout.com");
    expect(pick("Google Calendar", ["https://calendarlabs.com/a", "https://calendar.com/b", "https://developers.google.com/calendar"])).toBe("google.com");
    expect(pick("Linear", ["https://linearb.io/a", "https://developers.linear.app/b"])).toBe("linear.app");
    expect(nameScore("crm.org", "Zoho CRM")).toBe(0);
  });
  it("trusts Composio's own docs links, but not placeholders or consoles", () => {
    const jira = pickOfficialDomain({
      appName: "Jira",
      typedDomain: null,
      composioLinks: ["https://example.com", "https://url", "https://developer.atlassian.com/cloud/jira/platform/oauth-2-3lo-apps/"],
      hits: [],
    });
    expect(jira).toMatchObject({ domain: "atlassian.com", source: "composio" });
    const outlook = pickOfficialDomain({
      appName: "Outlook",
      typedDomain: null,
      composioLinks: ["https://portal.azure.com/#home", "https://learn.microsoft.com/en-us/graph/auth-register-app-v2"],
      hits: [],
    });
    expect(outlook.domain).toBe("microsoft.com");
  });
  it("a typed domain is only official when Composio links to it", () => {
    const p = pickOfficialDomain({ appName: "Asana", typedDomain: "asana.xyz", composioLinks: ["https://developers.asana.com/docs/oauth"], hits: [] });
    expect(p).toMatchObject({ domain: "asana.xyz", source: "typed", trusted: ["asana.com"] });
    expect(pickOfficialDomain({ appName: "X", typedDomain: "localhost", composioLinks: [], hits: [] }).domain).toBeNull();
  });
  it("keeps pages on every trusted domain and drops forums", () => {
    const urls = pickUrls(
      ["slack.com", "slack.dev"],
      [hit("https://community.salesforce.com/t5/x"), hit("https://docs.slack.dev/reference/scopes/"), hit("https://slack.com/t5/Connected-Apps/q/td-p/1")],
      ["https://api.slack.com/apps"],
    );
    expect(urls).toContain("https://docs.slack.dev/reference/scopes/");
    expect(urls).toContain("https://api.slack.com/apps");
    expect(urls.some((u) => u.includes("/t5/"))).toBe(false);
    expect(pickUrls("salesforce.com", [hit("https://community.salesforce.com/t5/Connected-Apps/oauth/td-p/123")], [])).toEqual([]);
  });
});

describe("reader safety", () => {
  it("refuses addresses that are not public web pages", () => {
    for (const u of [
      "http://169.254.169.254/latest/meta-data/iam/",
      "http://localhost:6379/",
      "http://[::1]:3100/",
      "http://metadata.google.internal/computeMetadata/v1/",
      "http://127.0.0.1:3100/method",
      "http://0x7f000001/",
      "https://example.com:8443/x",
      "https://user:pw@example.com/",
      "file:///etc/passwd",
    ])
      expect(publicUrlProblem(u), u).not.toBeNull();
    expect(publicUrlProblem("https://developers.miro.com/docs/oauth")).toBeNull();
  });
  it("knows private addresses, IPv4-mapped forms included", () => {
    for (const a of ["127.0.0.1", "10.0.0.5", "172.16.0.1", "192.168.1.1", "169.254.169.254", "100.64.0.1", "::1", "fd00::1", "fe80::1", "::ffff:127.0.0.1"])
      expect(isPrivateAddress(a), a).toBe(true);
    for (const a of ["8.8.8.8", "1.1.1.1", "2606:4700::1111", "::ffff:8.8.8.8"]) expect(isPrivateAddress(a), a).toBe(false);
  });
  it("never sends a private address to any reader", async () => {
    const f = vi.fn();
    vi.stubGlobal("fetch", f);
    expect(await readPage("http://localhost:3100/method")).toMatchObject({ ok: false, reason: "not a public web page" });
    expect(f).not.toHaveBeenCalled();
  });
  it("treats Jina's 404 answers as failures", async () => {
    const nav = "navigation ".repeat(40);
    const answers = [
      `Title: Not found\n\nWarning: Target URL returned error 404: Not Found\n\nMarkdown Content:\n${nav}`,
      `Title: Page not found — Zoom Developers\n\nMarkdown Content:\n${nav}`,
    ];
    for (const body of answers) {
      vi.stubGlobal("fetch", vi.fn(async () => new Response(body)));
      const r = await readPage("https://this-host-does-not-exist.invalid-tld-for-tests.com/x", 2000);
      expect(r.ok).toBe(false);
    }
  });
  it("strips hostile HTML in linear time", () => {
    for (const evil of ["<script ".repeat(60_000), "<".repeat(500_000), "<title".repeat(100_000)]) {
      const t0 = Date.now();
      htmlToText(evil);
      expect(Date.now() - t0).toBeLessThan(500);
    }
    expect(htmlToText("<p>a</p><script>x</script><style>y</style>b<svg><g/></svg>c")).toBe("a\n b c");
  });
});

describe("runner", () => {
  async function seed(over: Partial<JobState>): Promise<JobState> {
    const job = await createJob({ input: "Frobozzle", whoConnects: "customers", access: "read", task: "" });
    const next = { ...job, ...over } as JobState;
    await getStore().set(`job:${job.id}`, next, 3600);
    return next;
  }

  it("moves to the next model at once when one is out of quota, instead of waiting a minute", async () => {
    const KEYS = ["GEMINI_API_KEY", "GEMINI_MODELS", "GROQ_API_KEY", "OPENROUTER_API_KEY", "USE_LITELM"];
    const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
    for (const k of KEYS) delete process.env[k];
    Object.assign(process.env, { GEMINI_API_KEY: "g", GEMINI_MODELS: "g1,g2" });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({ error: { message: "quota" } }), { status: 429, headers: { "retry-after": "60" } })));
    try {
      const job = await seed({ stepIndex: 5, pages: PAGES, app: { name: "Miro", slug: "miro", domain: null }, officialDomain: "miro.com" });
      const j = await advanceJob(job.id);
      expect(j?.status).toBe("waiting");
      expect((j!.waitUntil ?? 0) - Date.now()).toBeLessThanOrEqual(3000);
    } finally {
      for (const k of KEYS) if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("keeps a thin draft when every later model fails, instead of losing the guide", async () => {
    const KEYS = ["GEMINI_API_KEY", "GEMINI_MODELS", "GROQ_API_KEY", "OPENROUTER_API_KEY"];
    const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
    for (const k of KEYS) delete process.env[k];
    Object.assign(process.env, { GEMINI_API_KEY: "g", GEMINI_MODELS: "g1,g2" });
    const thin = {
      oneLiner: "x",
      claims: [],
      steps: [{ id: "a", title: "Create app", actor: "you", gate: "none", detail: "d", substeps: [], links: [] }],
      paths: { team: { label: "Team", summary: "s", stepIds: ["a"] }, customers: { label: "Customers", summary: "s", stepIds: ["a"] } },
    };
    let call = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        ++call === 1
          ? new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(thin) }] }, finishReason: "STOP" }] }), { status: 200 })
          : new Response(JSON.stringify({ error: { message: "overloaded" } }), { status: 503 }),
      ),
    );
    try {
      const store = getStore();
      const job = await seed({ stepIndex: 5, pages: PAGES, app: { name: "Miro", slug: "miro", domain: null }, officialDomain: "miro.com" });
      let j = await advanceJob(job.id);
      for (let i = 0; i < 5 && j?.status === "waiting" && j.stepIndex === 5; i++) {
        await store.set(`job:${job.id}`, { ...j, busy: undefined, waitUntil: Date.now() - 1 }, 3600);
        j = await advanceJob(job.id);
      }
      expect(j?.status).not.toBe("failed");
      expect(j?.stepIndex).toBeGreaterThan(5);
      expect(j?.draftModel).toBe("g1");
    } finally {
      for (const k of KEYS) if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("moves on to Groq and OpenRouter when every Gemini model is overloaded", async () => {
    const KEYS = ["GEMINI_API_KEY", "GEMINI_MODELS", "GROQ_API_KEY", "GROQ_MODELS", "OPENROUTER_API_KEY", "OPENROUTER_MODELS"];
    const saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
    Object.assign(process.env, { GEMINI_API_KEY: "g", GEMINI_MODELS: "g1,g2,g3", GROQ_API_KEY: "q", GROQ_MODELS: "q1", OPENROUTER_API_KEY: "o", OPENROUTER_MODELS: "o1" });
    const hosts: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        hosts.push(new URL(url).host);
        return new Response(JSON.stringify({ error: { message: "overloaded" } }), { status: 503 });
      }),
    );
    try {
      const store = getStore();
      const job = await seed({ stepIndex: 5, pages: PAGES, app: { name: "Miro", slug: "miro", domain: null }, officialDomain: "miro.com" });
      let j = await advanceJob(job.id);
      for (let i = 0; i < 10 && j?.status === "waiting"; i++) {
        await store.set(`job:${job.id}`, { ...j, busy: undefined, waitUntil: Date.now() - 1 }, 3600);
        j = await advanceJob(job.id);
      }
      expect(hosts).toContain("api.groq.com");
      expect(hosts).toContain("openrouter.ai");
      expect(j?.status).toBe("failed");
    } finally {
      for (const k of KEYS) if (saved[k] === undefined) delete process.env[k];
      else process.env[k] = saved[k];
    }
  });

  it("does not run a finished job again, and never runs past the last step", async () => {
    const done = await seed({ status: "done", stepIndex: 8, guideId: "gen_x" });
    expect((await advanceJob(done.id))?.status).toBe("done");
    const past = await seed({ status: "running", stepIndex: 8, guideId: "gen_abc" });
    const out = await advanceJob(past.id);
    expect(out?.status).toBe("done");
    expect(out?.log).toEqual([]);
  });

  it("says busy when another request holds the step", async () => {
    const job = await seed({});
    await getStore().setNx(`lock:job:${job.id}`, 1, 30);
    const out = await advanceJob(job.id);
    expect(out?.busy).toBe(true);
    expect(toPublic(out!).busy).toBe(true);
    expect((await loadJob(job.id))?.log).toEqual([]);
    await getStore().del(`lock:job:${job.id}`);
  });

  it("sends a server-relative wait", async () => {
    const job = await seed({ status: "waiting", waitUntil: Date.now() + 4000 });
    const pub = toPublic(job);
    expect(pub.retryInMs).toBeGreaterThan(3000);
    expect(pub.retryInMs).toBeLessThanOrEqual(4000);
  });

  it("without a search key and toolkit: no claim of a Composio page, no 'Retry later'", async () => {
    const saved = process.env.TAVILY_API_KEY;
    delete process.env.TAVILY_API_KEY;
    await getStore().set("composio:toolkits", parseToolkitTable(TABLE), 3600);
    const job = await seed({});
    let j = await advanceJob(job.id);
    while (j && (j.status === "running" || j.status === "waiting")) j = await advanceJob(job.id);
    if (saved) process.env.TAVILY_API_KEY = saved;
    expect(j?.error?.code).toBe("NO_OFFICIAL_SOURCES");
    const notes = j!.log.map((l) => l.note).join(" ");
    expect(notes).not.toContain("Retry later");
    expect(notes).not.toContain("Composio's toolkit page only");
    expect(j!.error!.message).not.toContain("Check the spelling");
  });

  it("retries a failed Composio list twice, then says 'not checked' instead of 'no toolkit'", async () => {
    const store = getStore();
    await store.del("composio:toolkits");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
    const job = await seed({});
    for (let i = 0; i < 2; i++) {
      const w = await advanceJob(job.id);
      expect(w?.status).toBe("waiting");
      await store.set(`job:${job.id}`, { ...w, busy: undefined, waitUntil: Date.now() - 1 }, 3600);
    }
    const out = await advanceJob(job.id);
    expect(out?.composioUnchecked).toBe(true);
    expect(out?.log[0].note).toContain("Could not check Composio's toolkit list");
    expect(out?.log[0].note).not.toContain("has no toolkit");
    expect(await store.get(`idx:frobozzle`)).toBeNull();
  });

  it("stores no free text in the shared index, and shares only code-confirmed guides", async () => {
    const draft = draftOf([{ id: "a", title: "Create app", actor: "you", gate: "none" }], [], { team: ["a"], customers: ["a"] });
    const run = async (over: Partial<JobState>) => {
      const job = await seed({ stepIndex: 7, draft, pages: PAGES, quoteResults: {}, ...over });
      return advanceJob(job.id);
    };
    const store = getStore();
    await store.del("idx:miro");
    await run({ task: "read Acme's churn notes", app: { name: "Miro", slug: "miro", domain: null }, officialDomain: "miro.com", domainSource: "search" });
    expect(await store.get("idx:miro")).toBeNull();
    await run({ task: "", app: { name: "Miro", slug: "miro", domain: "miro.xyz" }, officialDomain: "miro.xyz", domainSource: "typed", trustedDomains: ["miro.com"] });
    expect(await store.get("idx:miro")).toBeNull();
    const ok = await run({ task: "", app: { name: "Miro", slug: "miro", domain: null }, officialDomain: "miro.com", domainSource: "search" });
    expect(ok?.status).toBe("done");
    const entry = await store.get<Record<string, unknown>>("idx:miro");
    expect(entry).toMatchObject({ guideId: ok?.guideId, whoConnects: "customers", access: "read" });
    expect(entry).not.toHaveProperty("task");
  });

  it("ends a compose that cannot build a guide as failed with a partial guide, not a retry loop", async () => {
    const bad = { steps: [], paths: { team: { stepIds: [] }, customers: { stepIds: [] } } }; // not a Draft: compose throws
    const job = await seed({ stepIndex: 7, draft: bad, pages: PAGES, quoteResults: {}, officialDomain: "miro.com", domainSource: "search" });
    const out = await advanceJob(job.id);
    expect(out?.status).toBe("failed");
    expect(out?.error?.code).toBe("BAD_MODEL_OUTPUT");
    // The guide id must not reveal the job id (the job response holds the creator's task).
    expect(out?.guideId).toMatch(/^gen_[a-f0-9]{12}$/);
    expect(out?.guideId).not.toBe(`gen_${job.id}`);
    expect(out?.log.filter((l) => l.note.includes("guide saved"))).toEqual([]);
  });
});

describe("videos", () => {
  it("marks a third-party channel as not official", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        const id = /v%3D([A-Za-z0-9_-]{11})/.exec(url)?.[1];
        const channel = id === "aaaaaaaaaaa" ? "Notion Mastery" : "Notion";
        return new Response(JSON.stringify({ title: "t", author_name: channel, author_url: "https://www.youtube.com/@x" }));
      }),
    );
    const v = await verifyVideos(
      [
        { title: "", url: "https://www.youtube.com/watch?v=aaaaaaaaaaa", content: "" },
        { title: "", url: "https://www.youtube.com/watch?v=bbbbbbbbbbb", content: "" },
      ],
      "Notion",
    );
    expect(v.map((x) => x.official)).toEqual([false, true]);
  });
});
