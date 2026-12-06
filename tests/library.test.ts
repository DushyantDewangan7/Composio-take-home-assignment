import { describe, expect, it } from "vitest";
import { LIBRARY } from "../data/guides";
import { integrityProblems } from "../lib/guide-schema";
import { computeHeadline, isWaitingStep } from "../lib/headline";

/** What each library path must compute to. Changing a guide so these move needs a reason in the PR. */
const EXPECTED: Record<string, Record<string, string>> = {
  "meta-ads": { "own-ads": "Medium", "client-ads": "Very hard" },
  gmail: { internal: "Easy", testing: "Medium", "send-for-customers": "Hard", "read-for-customers": "Very hard" },
  github: { "act-as-user": "Easy", "bot-on-selected-repos": "Easy" },
  notion: { "own-workspace": "Easy", customers: "Easy" },
  slack: {
    "own-workspace": "Easy",
    "post-for-customers": "Hard",
    // Capped history reads before listing: the terms agreement is the highest gate.
    "read-on-demand-for-customers": "Hard",
    "read-history-for-customers": "Very hard",
  },
  // first-customers: up to 25 installs before listing; the AUP terms agreement is the highest gate.
  hubspot: { team: "Easy", "first-customers": "Hard", customers: "Very hard" },
  outlook: { "own-org": "Easy", "customer-tenants": "Very hard", "personal-accounts": "Easy" },
  salesforce: { "own-org": "Easy", "customer-orgs": "Medium", appexchange: "Very hard" },
  zoom: { "own-meetings": "Easy", "company-recordings": "Easy", "customers-meetings": "Very hard", "beta-pilot": "Hard" },
  dropbox: { "own-account": "Easy", "customers-beta": "Medium", "customers-production": "Very hard" },
  // Every X path starts with signing up for paid API access, a terms agreement.
  twitter: { "post-own-account": "Hard", "post-for-customers": "Hard", "monitor-mentions": "Hard" },
};

const isStub = (oneLiner: string) => oneLiner === "Guide in progress.";

describe.each(LIBRARY.map((g) => [g.id, g] as const))("library guide %s", (id, g) => {
  it("has no dangling ids, unquoted official claims or gate steps without help", () => {
    expect(integrityProblems(g)).toEqual([]);
  });

  it.skipIf(isStub(g.oneLiner))("computes the expected difficulty for every path", () => {
    const expected = EXPECTED[id];
    for (const u of g.useCases) {
      expect(expected[u.id], `unexpected use case ${u.id}`).toBeDefined();
      expect(computeHeadline(g, u.id).difficulty.value, u.id).toBe(expected[u.id]);
    }
    expect(g.useCases.map((u) => u.id).sort()).toEqual(Object.keys(expected).sort());
  });

  it("never says 'no approval' on a path that waits for the provider", () => {
    for (const u of g.useCases) {
      const h = computeHeadline(g, u.id);
      if (h.path.some(isWaitingStep)) expect(h.wait.text).not.toBe("No approval step");
    }
  });

  it("creates no tested claims without evidence", () => {
    for (const c of g.claims.filter((c) => c.label === "tested")) {
      expect(c.evidenceFile, c.id).toBeTruthy();
      expect(c.testedOn, c.id).toBeTruthy();
    }
  });

  it("lists only videos with a real-looking id and a check date", () => {
    for (const v of g.videos) {
      expect(v.youtubeId).toMatch(/^[A-Za-z0-9_-]{11}$/);
      expect(v.checkedOn).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});
