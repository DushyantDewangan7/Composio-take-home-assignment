import { describe, expect, it } from "vitest";
import { getLibraryGuide } from "../data/guides";
import { logToMarkdown } from "../lib/setup-agent/log";
import type { Snapshot } from "../lib/setup-agent/types";
import { buildAuthorizeUrl, classifyAuthorizeResult } from "../lib/setup-agent/verify";

const page = (over: Partial<Snapshot>): Snapshot => ({
  url: "https://github.com/login/oauth/authorize?client_id=abc",
  origin: "https://github.com",
  title: "",
  headings: [],
  text: "",
  elements: [],
  frames: [],
  signals: { password: false, captcha: false, otp: false, payment: false, signIn: false },
  ...over,
});

describe("buildAuthorizeUrl", () => {
  it("builds GitHub's URL with space-separated scopes", () => {
    const u = buildAuthorizeUrl(getLibraryGuide("github")!.oauth!, "abc", "http://localhost/cb", ["repo", "read:user"]);
    expect(u.startsWith("https://github.com/login/oauth/authorize?")).toBe(true);
    const q = new URL(u).searchParams;
    expect(q.get("client_id")).toBe("abc");
    expect(q.get("redirect_uri")).toBe("http://localhost/cb");
    expect(q.get("response_type")).toBe("code");
    expect(q.get("scope")).toBe("repo read:user");
    expect(q.get("state")).toBe("setup-agent-check");
    expect(u).toContain("scope=repo%20read%3Auser");
  });
  it("joins Slack's scopes with commas", () => {
    const u = buildAuthorizeUrl(getLibraryGuide("slack")!.oauth!, "1.2", "https://x/cb", ["channels:history", "users:read"]);
    expect(new URL(u).searchParams.get("scope")).toBe("channels:history,users:read");
  });
});

describe("classifyAuthorizeResult", () => {
  it("fails on a redirect URI mismatch", () => {
    const r = classifyAuthorizeResult(page({ text: "The redirect_uri MUST match the registered callback URL for this application." }));
    expect(r.result).toBe("fail");
  });
  it("fails on an unknown client", () => {
    expect(classifyAuthorizeResult(page({ text: "Error 401: invalid_client. The OAuth client was not found." })).result).toBe("fail");
  });
  it("passes when the provider shows its sign-in or consent screen", () => {
    expect(classifyAuthorizeResult(page({ signals: { password: true, captcha: false, otp: false, payment: false, signIn: true } })).result).toBe("pass");
    const consent = page({
      text: "Acme Agent by acme wants to access your account",
      elements: [{ id: "e1", tag: "button", type: "submit", role: "", label: "Authorize acme", nearText: "", required: false, value: "", options: [], secret: false, disabled: false }],
    });
    expect(classifyAuthorizeResult(consent).result).toBe("pass");
  });
  it("names the consent screen when a signed-in person sees it, even if the page also links to sign-in", () => {
    const signedInConsent = page({
      signals: { password: false, captcha: false, otp: false, payment: false, signIn: true },
      elements: [{ id: "e1", tag: "button", type: "submit", role: "", label: "Authorize OAuth Launch Check (test)", nearText: "", required: false, value: "", options: [], secret: false, disabled: false }],
    });
    const r = classifyAuthorizeResult(signedInConsent);
    expect(r.result).toBe("pass");
    expect(r.reason).toMatch(/consent screen/);
    expect(r.reason).toMatch(/closed that tab/);
  });
  it("is unclear otherwise", () => {
    expect(classifyAuthorizeResult(page({ text: "Loading" })).result).toBe("unclear");
  });
});

describe("logToMarkdown", () => {
  it("strips query strings from logged URLs", () => {
    const md = logToMarkdown("GitHub", [{ at: "2026-12-07T10:00:00Z", url: "https://github.com/cb?code=xyz&state=s", kind: "action", detail: "filled Application name" }]);
    expect(md).toContain("https://github.com/cb");
    expect(md).not.toContain("code=xyz");
    expect(md).toContain("filled Application name");
  });
});
