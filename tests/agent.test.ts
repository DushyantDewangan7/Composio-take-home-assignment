import { describe, expect, it } from "vitest";
import { findToolkit, parseToolkitTable } from "../lib/agent/composio";
import { checkQuotes, composeGuide } from "../lib/agent/compose";
import { pickOfficialDomain, pickUrls } from "../lib/agent/pick";
import { trimToKeywords } from "../lib/agent/read";
import type { JobState, Page } from "../lib/agent/types";
import { parseDraft } from "../lib/agent/write";
import { computeHeadline } from "../lib/headline";
import { matchLibraryId, parseAppInput, registrableDomain } from "../lib/match";
import { ALIASES } from "../data/guides";

const TABLE = `| Toolkit | Slug | Tools | Triggers | Auth | Managed App |
|---------|------|-------|----------|------|-------------|
| [HubSpot](/toolkits/hubspot.md) | \`HUBSPOT\` | 200 | 3 | OAUTH2 | Yes |
| [HubSpot MCP](/toolkits/hubspot_mcp.md) | \`HUBSPOT_MCP\` | 20 | 0 | DCR_OAUTH | No |
| [Threads](/toolkits/threads.md) | \`THREADS\` | 10 | 0 | OAUTH2 | No |
| [7shifts](/toolkits/7shifts.md) | \`7SHIFTS\` | 18 | 0 | API_KEY | — |`;

describe("Composio toolkit table", () => {
  const rows = parseToolkitTable(TABLE);
  it("parses rows", () => {
    expect(rows).toHaveLength(4);
    expect(rows[0]).toMatchObject({ name: "HubSpot", slug: "HUBSPOT", auth: ["OAUTH2"], managed: "yes" });
    expect(rows[3].managed).toBe("unknown");
  });
  it("prefers the plain toolkit over its MCP variant", () => {
    expect(findToolkit(rows, "hubspot")?.slug).toBe("HUBSPOT");
    expect(findToolkit(rows, "Threads")?.managed).toBe("no");
    expect(findToolkit(rows, "nothing-like-this")).toBeNull();
  });
});

describe("input matching", () => {
  it("parses names and URLs", () => {
    expect(parseAppInput("https://www.HubSpot.com/pricing").domain).toBe("hubspot.com");
    expect(parseAppInput("miro.com").name).toBe("miro");
    expect(parseAppInput("  Google Calendar ").name).toBe("google calendar");
    expect(registrableDomain("developers.hubspot.com")).toBe("hubspot.com");
    expect(registrableDomain("api.example.co.uk")).toBe("example.co.uk");
  });
  it("opens library guides by alias or domain, without fuzzy guessing", () => {
    expect(matchLibraryId("Facebook Ads", ALIASES)).toBe("meta-ads");
    expect(matchLibraryId("https://developers.facebook.com/docs/marketing-api", ALIASES)).toBe("meta-ads");
    expect(matchLibraryId("https://developers.google.com/gmail/api", ALIASES)).toBe("gmail");
    expect(matchLibraryId("https://developers.google.com/calendar", ALIASES)).toBeNull();
    expect(matchLibraryId("Slackbot clone", ALIASES)).toBeNull();
  });
});

describe("official domain", () => {
  const hits = [
    { title: "OAuth | YouTube", url: "https://www.youtube.com/watch?v=abc", content: "" },
    { title: "Miro OAuth", url: "https://developers.miro.com/docs/getting-started-with-oauth", content: "" },
    { title: "Blog", url: "https://miro.com/blog/oauth-news", content: "" },
    { title: "Other", url: "https://some-tutorials.dev/miro-oauth", content: "" },
  ];
  it("uses a search result whose domain carries the app's name", () => {
    expect(pickOfficialDomain({ appName: "Miro", typedDomain: null, composioLinks: [], hits })).toMatchObject({ domain: "miro.com" });
  });
  it("prefers what the user typed, and never guesses", () => {
    expect(pickOfficialDomain({ appName: "Miro", typedDomain: "developers.miro.com", composioLinks: [], hits: [] }).domain).toBe("miro.com");
    expect(pickOfficialDomain({ appName: "Zzz", typedDomain: null, composioLinks: [], hits }).domain).toBeNull();
  });
  it("keeps docs pages on that domain and drops blogs", () => {
    expect(pickUrls("miro.com", hits, [])).toEqual(["https://developers.miro.com/docs/getting-started-with-oauth"]);
  });
});

describe("page trimming", () => {
  it("keeps keyword windows within the size limit", () => {
    const filler = "lorem ipsum dolor sit amet ".repeat(800);
    const text = `${filler} The OAuth redirect URI must match exactly. ${filler} Apps need review before listing. ${filler}`;
    const out = trimToKeywords(text, 3000);
    expect(out.length).toBeLessThanOrEqual(3000);
    expect(out).toContain("redirect URI must match");
  });
});

describe("compose", () => {
  const pages: Page[] = [
    { id: "S1", url: "https://docs.composio.dev/toolkits/miro", title: "Composio: Miro", text: "Composio-managed OAuth available? No", official: "composio" },
    {
      id: "S2",
      url: "https://developers.miro.com/docs/oauth",
      title: "Miro OAuth",
      text: "Apps must be submitted to the Marketplace. Review takes up to 10 business days. Paste your redirect URI in app settings.",
      official: "provider",
    },
  ];
  const draftJson = JSON.stringify({
    oauthSupported: "yes",
    oneLiner: "Easy to build, review to list.",
    claims: [
      { id: "c-review", text: "Review takes up to 10 business days.", source: "S2", quote: "Review takes up to 10 business days." },
      { id: "c-made-up", text: "Review is instant.", source: "S2", quote: "Review is instant for all apps." },
    ],
    scopes: [{ name: "boards:read", tier: "none", purpose: "read boards", claimIds: [] }],
    steps: [
      { id: "create-app", title: "Create the app", actor: "agent", gate: "none", detail: "Log in to Miro and create the app.", effortMinutes: { min: 5, max: 10 } },
      { id: "review", title: "Marketplace review", actor: "provider", gate: "review", detail: "Wait.", wait: { minValue: null, maxValue: 10, unit: "business-days", claimIds: ["c-review"] }, claimIds: ["c-review"] },
      { id: "fake-wait", title: "Second check", actor: "provider", gate: "review", detail: "Wait.", wait: { minValue: null, maxValue: 1, unit: "days", claimIds: ["c-made-up"] } },
    ],
    paths: {
      team: { label: "Team", summary: "s", scopeNames: ["boards:read"], stepIds: ["create-app"] },
      customers: { label: "Customers", summary: "s", scopeNames: ["boards:read"], stepIds: ["create-app", "review", "fake-wait"] },
    },
    docs: [{ source: "S2", summary: "Miro's OAuth guide." }],
    guidance: [],
    conflicts: [],
    couldNotVerify: ["Install limits before listing."],
  });

  it("parses, checks quotes and builds a valid guide", () => {
    const parsed = parseDraft("```json\n" + draftJson + "\n```");
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;
    const results = checkQuotes(parsed.draft, pages);
    expect(results).toEqual({ "c-review": true, "c-made-up": false });
    const job = {
      id: "abcdefabcdef",
      input: "Miro",
      whoConnects: "customers",
      access: "read",
      task: "",
      log: [],
      attempts: [],
      app: { name: "Miro", slug: "miro", domain: null },
      composio: { toolkit: null, docsUrl: null, authSchemes: ["OAUTH2"], managedOAuth: "no", redirectUris: [], externalLinks: [], pageText: null, api: null },
      officialDomain: "miro.com",
    } as unknown as JobState;
    const g = composeGuide(job, parsed.draft, pages, results);
    expect(g.claims.find((c) => c.id === "c-review")?.label).toBe("official");
    expect(g.claims.find((c) => c.id === "c-made-up")?.label).toBe("could-not-verify");
    // "Log in" forces a human, whatever the model said.
    expect(g.steps.find((s) => s.id === "create-app")?.actor).toBe("you");
    // A wait whose quote failed the check is unknown, not "1 day".
    expect(g.steps.find((s) => s.id === "fake-wait")?.wait?.known).toBe(false);
    // Gate steps get blocker help even when the model gave none.
    expect(g.steps.find((s) => s.id === "review")?.ifBlocked.length).toBeGreaterThan(0);
    const h = computeHeadline(g, "customers");
    expect(h.wait.text).toContain("+ unknown");
    expect(h.difficulty.value).toBe("Very hard");
    expect(computeHeadline(g, "team").difficulty.value).toBe("Easy");
  });

  it("rejects answers that are not JSON or have no steps", () => {
    expect(parseDraft("sorry, I can't").ok).toBe(false);
    expect(parseDraft(JSON.stringify({ steps: [], paths: { team: { label: "", summary: "", stepIds: [] }, customers: { label: "", summary: "", stepIds: [] } } })).ok).toBe(false);
  });
});
