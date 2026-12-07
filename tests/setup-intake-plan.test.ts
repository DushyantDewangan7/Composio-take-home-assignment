import { describe, expect, it } from "vitest";
import { getLibraryGuide } from "../data/guides";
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
  it("follows the default path's steps in order", () => {
    const g = getLibraryGuide("github")!;
    const p = planFromGuide(g);
    expect(p.useCaseId).toBe("act-as-user");
    expect(p.steps.map((s) => s.id)).toEqual(["start-auth-config", "create-oauth-app", "finish-auth-config", "connect-test-user"]);
    expect(p.steps.every((s) => s.who === "you")).toBe(true);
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
