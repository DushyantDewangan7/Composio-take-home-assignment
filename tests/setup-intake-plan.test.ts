import { describe, expect, it } from "vitest";
import { getLibraryGuide, LIBRARY } from "../data/guides";
import { intakeFields, missingFields } from "../lib/setup-agent/intake";
import { fallbackPlan, planFromGuide } from "../lib/setup-agent/plan";

const BASE = ["appName", "company", "website", "description", "privacyPolicyUrl", "termsUrl", "redirectUris", "supportEmail", "logoUrl", "scopes"];

describe("intakeFields", () => {
  it("asks the ten basics for an app with no guide", () => {
    expect(intakeFields(null).map((f) => f.key)).toEqual(BASE);
  });
  it("adds Meta's data-deletion URL", () => {
    expect(intakeFields(getLibraryGuide("meta-ads")!).map((f) => f.key)).toContain("dataDeletionUrl");
  });
  it("adds Google's authorized domains", () => {
    expect(intakeFields(getLibraryGuide("gmail")!).map((f) => f.key)).toContain("authorizedDomains");
  });
  it("splits Slack's bot and user scopes", () => {
    const keys = intakeFields(getLibraryGuide("slack")!).map((f) => f.key);
    expect(keys).toContain("botScopes");
    expect(keys).toContain("userScopes");
  });
  it("pre-fills the path's scopes in the hint", () => {
    const scopes = intakeFields(getLibraryGuide("gmail")!, "read-for-customers").find((f) => f.key === "scopes")!;
    expect(scopes.hint).toContain("https://www.googleapis.com/auth/gmail.readonly");
  });
  it("names the Composio callback as the usual redirect URI", () => {
    const r = intakeFields(null).find((f) => f.key === "redirectUris")!;
    expect(r.kind).toBe("list");
    expect(r.hint).toContain("https://backend.composio.dev/api/v3/toolkits/auth/callback");
  });
});

describe("missingFields", () => {
  it("lists required fields that are empty, but not the optional logo", () => {
    const fields = intakeFields(null);
    const missing = missingFields(fields, { appName: "Acme", redirectUris: [], logoUrl: "" }).map((f) => f.key);
    expect(missing).toContain("redirectUris");
    expect(missing).toContain("privacyPolicyUrl");
    expect(missing).not.toContain("appName");
    expect(missing).not.toContain("logoUrl");
  });
});

describe("planFromGuide", () => {
  it("follows the default path's provider steps in order", () => {
    const g = getLibraryGuide("github")!;
    expect(planFromGuide(g).useCaseId).toBe("act-as-user");
    const p = planFromGuide(g, "bot-on-selected-repos");
    expect(p.steps.map((s) => s.id)).toEqual(["register-github-app", "share-install-link"]);
    expect(p.steps.map((s) => s.who)).toEqual(["you", "agent"]);
  });
  it("uses the path you ask for and its scopes", () => {
    const p = planFromGuide(getLibraryGuide("gmail")!, "read-for-customers");
    expect(p.useCaseId).toBe("read-for-customers");
    expect(p.scopes).toEqual(["https://www.googleapis.com/auth/gmail.readonly"]);
  });
});

describe("fallbackPlan", () => {
  it("gives three generic steps for an unknown app", () => {
    const steps = fallbackPlan("Miro");
    expect(steps).toHaveLength(3);
    expect(steps.every((s) => s.title.includes("Miro") || s.detail.includes("Miro"))).toBe(true);
  });
});

describe("planFromGuide keeps the agent in the provider's console", () => {
  it("leaves out the steps done in Composio for every library path", () => {
    for (const g of LIBRARY)
      for (const uc of g.useCases) {
        const steps = planFromGuide(g, uc.id).steps;
        expect(steps.length, `${g.id}/${uc.id}`).toBeGreaterThan(0);
        for (const s of steps) {
          expect(s.title, `${g.id}/${uc.id}`).not.toMatch(/\b(in|into) Composio\b/i);
          expect(s.links.some((l) => new URL(l).host === "dashboard.composio.dev"), `${g.id}/${uc.id}/${s.id}`).toBe(false);
        }
      }
  });
  it("plans only GitHub's own step for GitHub's OAuth app path", () => {
    expect(planFromGuide(getLibraryGuide("github")!, "act-as-user").steps.map((s) => s.id)).toEqual(["create-oauth-app"]);
  });
  it("keeps Slack's steps in Slack, including adding Composio's redirect URL there", () => {
    expect(planFromGuide(getLibraryGuide("slack")!, "own-workspace").steps.map((s) => s.id)).toEqual(["create-app", "copy-redirect", "add-user-scopes"]);
  });
});
