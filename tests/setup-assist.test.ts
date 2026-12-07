import { beforeEach, describe, expect, it, vi } from "vitest";

const gen = vi.fn();
vi.mock("@/lib/llm", () => ({
  generateJson: (...a: unknown[]) => gen(...a),
  assistChain: () => ["m1", "groq:m2", "openrouter:m3", "m4", "groq:m5"],
  hasAnyModelKey: () => true,
}));
vi.mock("@/lib/budget", () => ({ checkIpLimit: async () => ({ ok: true, limit: 60, resetAt: new Date() }) }));

import { POST } from "../app/api/assist/route";
import { buildDecidePrompt, parseDecision, valueSource } from "../lib/setup-agent/prompt";
import type { Snapshot } from "../lib/setup-agent/types";

const snap: Snapshot = {
  url: "https://github.com/settings/applications/new",
  origin: "https://github.com",
  title: "Register a new OAuth app",
  headings: ["Register a new OAuth app"],
  text: "Application name Homepage URL Authorization callback URL Client ID Ov23liABC",
  elements: [
    { id: "e1", tag: "input", type: "text", role: "", label: "Application name", nearText: "", required: true, value: "", options: [], secret: false, disabled: false },
    { id: "e2", tag: "input", type: "text", role: "", label: "Client secret", nearText: "", required: false, value: "[redacted]", options: [], secret: true, disabled: false },
  ],
  frames: [],
  signals: { password: false, captcha: false, otp: false, payment: false, signIn: false },
};
const input = { app: "GitHub", step: null, profile: { appName: "Acme Agent", privacyPolicyUrl: "https://acme.dev/privacy" }, snapshot: snap, done: [] };
const post = (body: unknown) =>
  POST(new Request("http://localhost/api/assist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }));
const ok = (decision: unknown, model = "m1") => ({ ok: true, text: JSON.stringify(decision), ms: 5, model });

beforeEach(() => gen.mockReset());

describe("POST /api/assist", () => {
  it("returns the model's decision", async () => {
    gen.mockResolvedValueOnce(ok({ message: "Filling the name", actions: [{ kind: "fill", id: "e1", value: "Acme Agent", reason: "app name" }], ask: [], handoff: null, stepDone: false, clientId: null }));
    const res = await post({ kind: "decide", input });
    expect(res.status).toBe(200);
    const j = (await res.json()) as { decision: { actions: unknown[] }; model: string };
    expect(j.decision.actions).toHaveLength(1);
    expect(j.model).toBe("m1");
  });

  it("moves to the next model when one is rate-limited", async () => {
    gen.mockResolvedValueOnce({ ok: false, kind: "rate", message: "429", ms: 1, model: "m1" });
    gen.mockResolvedValueOnce(ok({ message: "ok", actions: [] }, "groq:m2"));
    const j = (await (await post({ kind: "decide", input })).json()) as { model: string };
    expect(j.model).toBe("groq:m2");
  });

  it("keeps going past the third model when the first three are busy", async () => {
    gen.mockResolvedValueOnce({ ok: false, kind: "overloaded", status: 503, message: "busy", ms: 1, model: "m1" });
    gen.mockResolvedValueOnce({ ok: false, kind: "timeout", message: "slow", ms: 1, model: "groq:m2" });
    gen.mockResolvedValueOnce({ ok: false, kind: "rate", message: "429", ms: 1, model: "openrouter:m3" });
    gen.mockResolvedValueOnce(ok({ message: "ok", actions: [] }, "m4"));
    const j = await (await post({ kind: "decide", input })).json();
    expect(j.model).toBe("m4");
  });

  it("names what went wrong when no model answers, instead of always blaming quotas", async () => {
    gen.mockResolvedValue({ ok: false, kind: "overloaded", status: 503, message: "busy", ms: 1, model: "x" });
    const res = await post({ kind: "decide", input });
    const j = await res.json();
    expect(res.status).toBe(503);
    expect(j.error).toMatch(/busy/);
    expect(j.error).not.toMatch(/quotas are used up/);
    expect(j.tried).toHaveLength(5);
  });

  it("says plainly when every free quota is used up", async () => {
    gen.mockResolvedValue({ ok: false, kind: "rate", message: "429", ms: 1, model: "x", retryAfterSec: 120 });
    const res = await post({ kind: "decide", input });
    expect(res.status).toBe(503);
    const j = (await res.json()) as { error: string; retryInSec: number };
    expect(j.error).toMatch(/free model quotas are used up/);
    expect(j.retryInSec).toBeGreaterThan(0);
  });

  it("rejects an oversized snapshot", async () => {
    const big = { ...input, snapshot: { ...snap, text: "x".repeat(20000) } };
    expect((await post({ kind: "decide", input: big })).status).toBe(400);
  });
});

describe("parseDecision", () => {
  it("drops actions on elements that are not on the page", () => {
    const d = parseDecision(JSON.stringify({ message: "", actions: [{ kind: "fill", id: "e99", value: "x", reason: "" }] }), snap);
    expect(d.actions).toEqual([]);
  });
  it("keeps a client ID only if the page shows it", () => {
    expect(parseDecision(JSON.stringify({ clientId: "Ov23liABC" }), snap).clientId).toBe("Ov23liABC");
    expect(parseDecision(JSON.stringify({ clientId: "made-up-id" }), snap).clientId).toBeNull();
  });
  it("never throws on a broken answer", () => {
    const d = parseDecision("not json", snap);
    expect(d.actions).toEqual([]);
    expect(d.handoff?.reason).toMatch(/couldn't be read/);
  });
});

describe("buildDecidePrompt", () => {
  it("includes the developer's answers and keeps secrets redacted", () => {
    const p = buildDecidePrompt(input);
    expect(p).toContain("https://acme.dev/privacy");
    expect(p).toContain("[redacted]");
  });
});

describe("valueSource", () => {
  it("knows where a value came from", () => {
    expect(valueSource("https://acme.dev/privacy", input.profile, null, snap)).toBe("profile");
    expect(valueSource("Ov23liABC", {}, null, snap)).toBe("page");
    expect(valueSource("something invented", {}, null, snap)).toBe("model");
  });
});
