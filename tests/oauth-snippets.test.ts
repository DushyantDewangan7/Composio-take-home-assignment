import { describe, expect, it } from "vitest";
import { oauthFromDraft } from "../lib/agent/compose";
import type { Page } from "../lib/agent/types";
import { Draft } from "../lib/agent/write";
import { buildOAuthSnippets } from "../lib/oauth-snippets";
import { UseCase } from "../lib/guide-schema";

const useCase = UseCase.parse({
  id: "u",
  label: "Read",
  whoConnects: "customers",
  access: "read",
  summary: "s",
  managedCovers: { value: "unknown", note: "n" },
  stepIds: ["a"],
  scopes: [
    { name: "boards:read", purpose: "read boards" },
    { name: "Read content", purpose: "a description, not a scope string" },
  ],
});

describe("raw OAuth snippets", () => {
  const steps = buildOAuthSnippets({
    appName: "Miro",
    envPrefix: "MIRO",
    useCase,
    oauth: {
      authorizeUrl: "https://miro.com/oauth/authorize",
      tokenUrl: "https://api.miro.com/v1/oauth/token",
      scopeParam: "scope",
      scopeSeparator: "space",
      extraAuthorizeParams: {},
      clientAuth: "body",
      tokenRequest: "form",
      headers: {},
      refresh: "yes",
      pkce: "unknown",
      firstCall: { method: "GET", url: "https://api.miro.com/v1/users/me", what: "the user" },
      notes: [],
      claimIds: [],
    },
  });
  it("covers authorize, exchange, refresh and a first call in three languages", () => {
    expect(steps.map((s) => s.id)).toEqual(["oauth-authorize", "oauth-exchange", "oauth-refresh", "oauth-first-call"]);
    for (const s of steps) expect(s.variants.map((v) => v.id)).toEqual(["ts", "py", "curl"]);
  });
  it("puts only real scope strings into the authorize URL", () => {
    const ts = steps[0].variants[0].code;
    expect(ts).toContain('scope: "boards:read"');
    expect(ts).not.toContain("Read content");
  });
  it("uses HTTP Basic and a JSON body when the provider asks for them", () => {
    const [, ex] = buildOAuthSnippets({
      appName: "Notion",
      envPrefix: "NOTION",
      useCase,
      oauth: {
        authorizeUrl: "https://api.notion.com/v1/oauth/authorize",
        tokenUrl: "https://api.notion.com/v1/oauth/token",
        scopeParam: "scope",
        scopeSeparator: "space",
        extraAuthorizeParams: { owner: "user" },
        clientAuth: "basic",
        tokenRequest: "json",
        headers: { "Notion-Version": "2026-12-01" },
        refresh: "no",
        pkce: "unknown",
        notes: [],
        claimIds: [],
      },
    });
    expect(ex.variants[0].code).toContain("Basic");
    expect(ex.variants[0].code).toContain("JSON.stringify");
    expect(ex.variants[1].code).toContain("json={");
    expect(ex.variants[2].code).toContain('-u "$NOTION_CLIENT_ID:$NOTION_CLIENT_SECRET"');
    expect(ex.variants[0].code).toContain('"Notion-Version": "2026-12-01"');
    expect(ex.variants[2].code).toContain('-H "Notion-Version: 2026-12-01"');
  });
});

describe("agent-found endpoints", () => {
  const page: Page = {
    id: "S2",
    url: "https://developers.miro.com/docs/getting-started-with-oauth",
    title: "OAuth",
    official: "provider",
    text: "Send the user to https://miro.com/oauth/authorize then POST to https://api.miro.com/v1/oauth/token to get tokens.",
  };
  const draft = (oauth: object) =>
    Draft.parse({ steps: [{ id: "a", title: "A", actor: "you", gate: "none" }], paths: { team: { label: "", summary: "", stepIds: ["a"] }, customers: { label: "", summary: "", stepIds: ["a"] } }, oauth });
  it("keeps endpoints that appear on an official page", () => {
    const o = oauthFromDraft(draft({ authorizeUrl: "https://miro.com/oauth/authorize", tokenUrl: "https://api.miro.com/v1/oauth/token", claimIds: [] }), [page], () => []);
    expect(o?.tokenUrl).toBe("https://api.miro.com/v1/oauth/token");
  });
  it("drops an endpoint the model invented, or one on a page the user typed", () => {
    expect(oauthFromDraft(draft({ authorizeUrl: "https://miro.com/oauth/authorize", tokenUrl: "https://evil.example/token", claimIds: [] }), [page], () => [])).toBeUndefined();
    expect(oauthFromDraft(draft({ authorizeUrl: "https://miro.com/oauth/authorize", tokenUrl: "https://api.miro.com/v1/oauth/token", claimIds: [] }), [{ ...page, official: "user-supplied" }], () => [])).toBeUndefined();
  });
});
