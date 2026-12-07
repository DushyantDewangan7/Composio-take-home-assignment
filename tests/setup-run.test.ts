import { describe, expect, it } from "vitest";
import { afterDecision, initialState, reduce, type RunState } from "../extension/src/background/run";
import { intakeFields } from "../lib/setup-agent/intake";
import type { Decision, ElementInfo, PlanStep, Snapshot } from "../lib/setup-agent/types";

const el = (id: string, over: Partial<ElementInfo> = {}): ElementInfo => ({
  id, tag: "input", type: "text", role: "", label: "", nearText: "", required: false, value: "", options: [], secret: false, disabled: false, ...over,
});
const snap = (elements: ElementInfo[], url = "https://github.com/settings/applications/new"): Snapshot => ({
  url, origin: "https://github.com", title: "", headings: [], text: "Client ID Ov23liABC", elements, frames: [],
  signals: { password: false, captcha: false, otp: false, payment: false, signIn: false },
});
const step = (id: string): PlanStep => ({ id, title: id, who: "agent", detail: "", substeps: [], links: [], gate: "none" });
const decision = (over: Partial<Decision>): Decision => ({ message: "", actions: [], ask: [], handoff: null, stepDone: false, clientId: null, ...over });
const FULL = {
  appName: "Acme Agent", company: "Acme", website: "https://acme.dev", description: "Reads repos", privacyPolicyUrl: "https://acme.dev/privacy",
  termsUrl: "https://acme.dev/terms", redirectUris: ["https://acme.dev/cb"], supportEmail: "help@acme.dev", scopes: ["repo"],
};

function working(over: Partial<RunState> = {}): RunState {
  let s = reduce(initialState(), { type: "reset", app: "GitHub", providerOrigin: "https://github.com", tabId: 1, autoFill: true });
  s = reduce(s, { type: "planReady", plan: [step("a"), step("b")], fields: intakeFields(null), useCaseId: "x", guideId: "github", oauth: null, scopes: [] });
  s = reduce(s, { type: "intakeSaved", profile: FULL });
  return { ...s, ...over };
}

describe("run reducer", () => {
  it("asks for missing details before working", () => {
    let s = reduce(initialState(), { type: "reset", app: "GitHub", providerOrigin: "https://github.com", tabId: 1, autoFill: true });
    s = reduce(s, { type: "planReady", plan: [step("a")], fields: intakeFields(null), useCaseId: "x", guideId: "github", oauth: null, scopes: [] });
    expect(s.phase).toBe("intake");
    s = reduce(s, { type: "intakeSaved", profile: FULL });
    expect(s.phase).toBe("working");
  });

  it("lets the person edit saved details mid-run: back to the form, stale proposals dropped", () => {
    let s = working({ pending: [{ action: { id: "e6", kind: "fill", value: "Acme Agent" }, risk: "confirm", source: "profile", label: "App name" }] } as Partial<RunState>);
    s = reduce(s, { type: "editDetails" });
    expect(s.phase).toBe("intake");
    expect(s.pending).toEqual([]);
    s = reduce(s, { type: "intakeSaved", profile: { ...FULL, appName: "Acme (test)" } });
    expect(s.phase).toBe("working");
    expect(s.profile.appName).toBe("Acme (test)");
  });

  it("goes straight to work when the saved profile already has everything", () => {
    let s = reduce({ ...initialState(), profile: FULL }, { type: "reset", app: "GitHub", providerOrigin: "https://github.com", tabId: 1, autoFill: true });
    s = reduce(s, { type: "planReady", plan: [step("a")], fields: intakeFields(null), useCaseId: "x", guideId: "github", oauth: null, scopes: [] });
    expect(s.phase).toBe("working");
  });

  it("falls back to a generic plan when the site can't write one", () => {
    let s = reduce(initialState(), { type: "reset", app: "Miro", providerOrigin: "https://developers.miro.com", tabId: 1, autoFill: true });
    s = reduce(s, { type: "planFailed", reason: "daily budget used" });
    expect(s.plan).toHaveLength(3);
    expect(s.phase).toBe("intake");
    expect(s.log.some((e) => e.detail.includes("daily budget used"))).toBe(true);
  });

  it("hands over when the page needs a person", () => {
    const s = reduce(working(), { type: "snapshot", snap: { ...snap([]), signals: { password: true, captcha: false, otp: false, payment: false, signIn: true } } });
    expect(s.phase).toBe("handover");
    expect(s.handover).toMatch(/Sign in/);
  });

  it("queues safe fills, holds clicks for approval and hands over final buttons", () => {
    const page = snap([el("e1", { label: "Application name" }), el("e2", { tag: "button", label: "Next" }), el("e3", { tag: "button", type: "submit", label: "Register application" })]);
    const s = reduce(working(), {
      type: "decision",
      snap: page,
      model: "m",
      decision: decision({
        actions: [
          { kind: "fill", id: "e1", value: "Acme Agent", reason: "" },
          { kind: "click", id: "e2", reason: "" },
          { kind: "click", id: "e3", reason: "" },
        ],
      }),
    });
    expect(s.queue.map((a) => a.id)).toEqual(["e1"]);
    expect(s.pending.map((p) => p.action.id)).toEqual(["e2"]);
    expect(s.phase).toBe("handover");
    expect(s.handover).toMatch(/Register application/);
  });

  it("needs approval for a value the model made up", () => {
    const page = snap([el("e1", { label: "Description" })]);
    const s = reduce(working(), { type: "decision", snap: page, model: "m", decision: decision({ actions: [{ kind: "fill", id: "e1", value: "Something invented", reason: "" }] }) });
    expect(s.queue).toHaveLength(0);
    expect(s.pending[0].source).toBe("model");
  });

  it("skips fills that are already done", () => {
    const page = snap([el("e1", { label: "Application name", value: "Acme Agent" })]);
    const s = reduce(working(), { type: "decision", snap: page, model: "m", decision: decision({ actions: [{ kind: "fill", id: "e1", value: "Acme Agent", reason: "" }] }) });
    expect(s.queue).toHaveLength(0);
    expect(s.phase).toBe("handover");
  });

  it("approve moves a pending action to the queue and logs it", () => {
    const page = snap([el("e2", { tag: "button", label: "Next" })]);
    let s = reduce(working(), { type: "decision", snap: page, model: "m", decision: decision({ actions: [{ kind: "click", id: "e2", reason: "" }] }) });
    s = reduce(s, { type: "approve", index: 0 });
    expect(s.pending).toHaveLength(0);
    expect(s.queue.map((a) => a.id)).toEqual(["e2"]);
    expect(s.log.at(-1)!.detail).toMatch(/approved/i);
  });

  it("turns an upload ask into a hand-over, not a question", () => {
    const s = reduce(working(), {
      type: "decision",
      snap: snap([el("e1", { type: "file", label: "App logo" })]),
      model: "m",
      decision: decision({ ask: [{ field: "logo", label: "App logo", why: "upload" }] }),
    });
    expect(s.phase).toBe("handover");
    expect(s.handover).toMatch(/App logo/);
  });

  it("leaves asking when the page changes", () => {
    let s = reduce(working(), { type: "decision", snap: snap([]), model: "m", decision: decision({ ask: [{ field: "x", label: "X", why: "y" }] }) });
    expect(s.phase).toBe("asking");
    s = reduce(s, { type: "pageChanged" });
    expect(s.phase).toBe("working");
    expect(s.asks).toEqual([]);
  });

  it("leaves a pick-from-list field to the person instead of typing into it", () => {
    for (const autoFill of [true, false]) {
      const s = reduce(working({ autoFill }), {
        type: "decision",
        snap: snap([el("e1", { role: "combobox", label: "LinkedIn Page" })]),
        model: "m",
        decision: decision({ actions: [{ kind: "fill", id: "e1", value: "Acme", reason: "" }] }),
      });
      expect(s.queue).toEqual([]);
      expect(s.pending).toEqual([]);
      expect(s.handover).toMatch(/Type "Acme" into LinkedIn Page and pick it from the list yourself/);
    }
  });

  it("ignores a plan that arrives for a run that was replaced", () => {
    const first = reduce(initialState(), { type: "reset", app: "LinkedIn", providerOrigin: "https://www.linkedin.com", tabId: 1, autoFill: false });
    const second = reduce(first, { type: "reset", app: "GitHub", providerOrigin: "https://github.com", tabId: 2, autoFill: false });
    expect(second.runId).not.toBe(first.runId);
    const s = reduce(second, { type: "planReady", runId: first.runId, plan: [step("li")], fields: [], guideId: "gen_li", oauth: null, scopes: [] });
    expect(s).toBe(second);
  });

  it("ignores a model answer for a run that was replaced", () => {
    const w = working();
    const next = reduce(w, { type: "reset", app: "GitHub", providerOrigin: "https://github.com", tabId: 2, autoFill: false });
    const s = reduce(next, { type: "decision", runId: w.runId, snap: snap([el("e1")]), model: "m", decision: decision({ actions: [{ kind: "fill", id: "e1", value: "Acme Agent", reason: "" }] }) });
    expect(s).toBe(next);
  });

  it("remembers which site a run started from, so its model calls go there too", () => {
    const s = reduce(initialState(), { type: "reset", app: "Airtable", providerOrigin: "https://airtable.com", tabId: 1, autoFill: false, site: "http://localhost:3000" });
    expect(s.site).toBe("http://localhost:3000");
    expect(reduce(s, { type: "reset", app: "X", providerOrigin: "https://x.com", tabId: 1, autoFill: false }).site).toBeUndefined();
  });

  it("reads the page again after finishing a step with nothing to fill, instead of stopping while 'working'", () => {
    const s = reduce(working(), { type: "decision", snap: snap([]), model: "m", decision: decision({ stepDone: true, message: "I am viewing the OAuth2 page" }) });
    expect(s.phase).toBe("working");
    expect(s.queue).toEqual([]);
    expect(afterDecision(s)).toBe("observe");
  });

  it("runs queued fills, waits for approvals, and stops for hand-overs", () => {
    const w = working();
    expect(afterDecision({ ...w, queue: [{ kind: "fill", id: "e1", value: "x", reason: "" }] })).toBe("act");
    expect(afterDecision({ ...w, pending: [{ action: { kind: "click", id: "e1", reason: "" }, risk: "confirm", source: "page", label: "Next" }] })).toBe("stop");
    expect(afterDecision({ ...w, phase: "handover" })).toBe("stop");
  });

  it("ignores a plan when no run is planning", () => {
    const s0 = initialState();
    expect(reduce(s0, { type: "planReady", plan: [step("x")], fields: [], oauth: null, scopes: [] })).toBe(s0);
  });

  it("asks for a value the page needs, then carries on", () => {
    let s = reduce(working(), { type: "decision", snap: snap([]), model: "m", decision: decision({ ask: [{ field: "dataDeletionUrl", label: "Data deletion URL", why: "Meta asks" }] }) });
    expect(s.phase).toBe("asking");
    s = reduce(s, { type: "askAnswered", values: { dataDeletionUrl: "https://acme.dev/delete" } });
    expect(s.profile.dataDeletionUrl).toBe("https://acme.dev/delete");
    expect(s.phase).toBe("working");
  });

  it("records the client ID and moves through the steps to verification", () => {
    let s = reduce(working(), { type: "decision", snap: snap([]), model: "m", decision: decision({ stepDone: true, clientId: "Ov23liABC" }) });
    expect(s.clientId).toBe("Ov23liABC");
    expect(s.stepIndex).toBe(1);
    s = reduce(s, { type: "decision", snap: snap([]), model: "m", decision: decision({ stepDone: true }) });
    expect(s.phase).toBe("verify");
  });

  it("stops asking the model after several answers on the same page", () => {
    let s = working();
    const page = snap([el("e1", { tag: "button", label: "Next" })]);
    for (let i = 0; i < 4; i++) {
      s = reduce(s, { type: "decision", snap: page, model: "m", decision: decision({ actions: [{ kind: "click", id: "e1", reason: "" }] }) });
      s = reduce(s, { type: "approve", index: 0 });
      s = reduce(s, { type: "actionResult", id: "e1", ok: true, detail: "clicked" });
    }
    expect(s.phase).toBe("handover");
  });

  it("resumes identically after being saved and reloaded", () => {
    const page = snap([el("e2", { tag: "button", label: "Next" })]);
    const s = reduce(working(), { type: "decision", snap: page, model: "m", decision: decision({ actions: [{ kind: "click", id: "e2", reason: "" }] }) });
    const restored = JSON.parse(JSON.stringify(s)) as RunState;
    expect(reduce(restored, { type: "approve", index: 0 }, "t")).toEqual(reduce(s, { type: "approve", index: 0 }, "t"));
  });
});
