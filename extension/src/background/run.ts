import type { OAuthInfo } from "../../../lib/guide-schema";
import { splitAsks } from "../../../lib/setup-agent/asks";
import { classifyAction, detectHandover } from "../../../lib/setup-agent/guard";
import { intakeFields, missingFields } from "../../../lib/setup-agent/intake";
import { fallbackPlan } from "../../../lib/setup-agent/plan";
import { valueSource } from "../../../lib/setup-agent/prompt";
import type { Action, Ask, Decision, IntakeField, PlanStep, Profile, Risk, RunLogEntry, Snapshot } from "../../../lib/setup-agent/types";

/**
 * The whole run as plain data, changed only by reduce(). The service worker saves it after every event,
 * so a page reload or a sleeping worker resumes exactly where it was.
 */
export type Phase = "start" | "planning" | "intake" | "working" | "handover" | "asking" | "verify" | "done" | "error";

export interface Pending {
  action: Action;
  risk: Risk;
  source: "profile" | "plan" | "page" | "model";
  label: string;
}

export interface RunState {
  /** Bumped whenever a run is replaced; async work tags its events with the id it started under. */
  runId: number;
  /** The site a run started from (a guide page's button); its guide and model calls come from there. Unset: Settings' site. */
  site?: string;
  phase: Phase;
  app: string;
  providerOrigin: string;
  tabId: number | null;
  autoFill: boolean;
  guideId?: string;
  useCaseId?: string;
  oauth: OAuthInfo | null;
  scopes: string[];
  plan: PlanStep[];
  fields: IntakeField[];
  stepIndex: number;
  profile: Profile;
  planningNote?: string;
  /** Approved actions waiting for the content script. */
  queue: Action[];
  /** Actions waiting for the person's OK. */
  pending: Pending[];
  asks: Ask[];
  handover?: string;
  message?: string;
  clientId?: string;
  verify?: { result: string; reason: string };
  lastUrl?: string;
  decisionsOnPage: number;
  log: RunLogEntry[];
  error?: string;
}

export type RunEvent =
  | { type: "reset"; app: string; providerOrigin: string; tabId: number | null; autoFill: boolean; site?: string }
  | { type: "planProgress"; note: string; runId?: number }
  | { type: "planReady"; runId?: number; plan: PlanStep[]; fields: IntakeField[]; useCaseId?: string; guideId?: string; oauth: OAuthInfo | null; scopes: string[] }
  | { type: "planFailed"; reason: string; runId?: number }
  | { type: "intakeSaved"; profile: Profile }
  | { type: "editDetails" }
  | { type: "snapshot"; snap: Snapshot; runId?: number }
  | { type: "decision"; decision: Decision; snap: Snapshot; model: string; runId?: number }
  | { type: "actionResult"; id: string; ok: boolean; detail: string; runId?: number }
  | { type: "approve"; index: number }
  | { type: "approveAll" }
  | { type: "reject"; index: number }
  | { type: "handoverCleared" }
  | { type: "pageChanged" }
  | { type: "askAnswered"; values: Profile }
  | { type: "stepSkipped" }
  | { type: "clientIdFound"; clientId: string }
  | { type: "verifyResult"; result: string; reason: string }
  | { type: "fail"; error: string };

/** After this many model answers on one page without moving on, the agent hands over instead of looping. */
export const MAX_DECISIONS_PER_PAGE = 3;

/**
 * What the agent loop does after a model answer: run approved changes, read the page again (a step finished and
 * the next one starts on this page), or stop until the person acts. Never "stop" while the panel shows "working":
 * nothing would wake the loop up on a page that doesn't change. MAX_DECISIONS_PER_PAGE bounds the re-reads.
 */
export function afterDecision(s: RunState): "act" | "observe" | "stop" {
  if (s.queue.length) return "act";
  if (s.phase === "working" && !s.pending.length) return "observe";
  return "stop";
}

export function initialState(): RunState {
  return {
    runId: 0,
    phase: "start",
    app: "",
    providerOrigin: "",
    tabId: null,
    autoFill: false,
    oauth: null,
    scopes: [],
    plan: [],
    fields: [],
    stepIndex: 0,
    profile: {},
    queue: [],
    pending: [],
    asks: [],
    decisionsOnPage: 0,
    log: [],
  };
}

const describe = (a: Action, label: string) =>
  a.kind === "click" ? `click "${label}"` : a.kind === "check" ? `tick "${label}"` : `${label || a.id} → ${a.value ?? ""}`;

export function reduce(s: RunState, ev: RunEvent, now: string = new Date().toISOString()): RunState {
  const log = (kind: RunLogEntry["kind"], detail: string, extra: Partial<RunLogEntry> = {}): RunLogEntry[] => [
    ...s.log,
    { at: now, url: s.lastUrl ?? "", kind, detail, ...extra },
  ];
  const afterPlan = (next: RunState): RunState => ({ ...next, phase: missingFields(next.fields, next.profile).length ? "intake" : "working" });

  // Work started under a replaced run (a new run, or a click on the site's button) must not touch this one.
  if ("runId" in ev && ev.runId !== undefined && ev.runId !== s.runId) return s;
  if ((ev.type === "planReady" || ev.type === "planFailed" || ev.type === "planProgress") && s.phase !== "planning") return s;

  switch (ev.type) {
    case "reset":
      return { ...initialState(), runId: s.runId + 1, site: ev.site, profile: s.profile, app: ev.app, providerOrigin: ev.providerOrigin, tabId: ev.tabId, autoFill: ev.autoFill, phase: "planning" };
    case "planProgress":
      return { ...s, planningNote: ev.note };
    case "planReady": {
      const profile = { ...s.profile };
      if (ev.scopes.length && !(Array.isArray(profile.scopes) && profile.scopes.length)) profile.scopes = ev.scopes;
      return afterPlan({
        ...s,
        profile,
        plan: ev.plan,
        fields: ev.fields,
        useCaseId: ev.useCaseId,
        guideId: ev.guideId,
        oauth: ev.oauth,
        scopes: ev.scopes,
        stepIndex: 0,
        log: log("observe", `Plan ready: ${ev.plan.length} steps${ev.guideId ? ` from guide ${ev.guideId}` : ""}.`),
      });
    }
    case "planFailed":
      return afterPlan({
        ...s,
        plan: fallbackPlan(s.app),
        fields: intakeFields(null),
        oauth: null,
        log: log("error", `The site couldn't write a plan (${ev.reason}); working from the page with a generic plan.`),
      });
    case "intakeSaved": {
      const next = { ...s, profile: { ...s.profile, ...ev.profile } };
      return missingFields(next.fields, next.profile).length ? { ...next, phase: "intake" } : { ...next, phase: "working" };
    }
    case "snapshot": {
      const h = detectHandover(ev.snap);
      const moved = ev.snap.url !== s.lastUrl;
      const base = { ...s, lastUrl: ev.snap.url, decisionsOnPage: moved ? 0 : s.decisionsOnPage };
      return h ? { ...base, phase: "handover", handover: h.reason, log: log("handover", h.reason) } : base;
    }
    case "decision": {
      const { decision: d, snap } = ev;
      const count = (snap.url === s.lastUrl ? s.decisionsOnPage : 0) + 1;
      let next: RunState = { ...s, lastUrl: snap.url, decisionsOnPage: count, message: d.message };
      let entries = [...s.log, { at: now, url: snap.url, kind: "observe" as const, detail: d.message || "Read the page.", model: ev.model }];
      const queue = [...s.queue];
      const pending = [...s.pending];
      const blocked: string[] = [];
      const pickFromList: string[] = [];
      const asks = splitAsks(d.ask, snap);
      const step = s.plan[s.stepIndex] ?? null;
      for (const a of d.actions) {
        const el = snap.elements.find((e) => e.id === a.id);
        const label = el ? el.label || el.nearText || el.id : a.id;
        if ((a.kind === "fill" || a.kind === "select") && el && el.value === (a.value ?? "")) continue;
        const g = classifyAction(a, snap, { providerOrigin: s.providerOrigin, autoFill: s.autoFill });
        const source = a.kind === "click" || a.kind === "check" ? "page" : valueSource(a.value ?? "", s.profile, step, snap);
        // Typing into a pick-from-list box starts a search the person must finish; typing after they pick would undo it.
        if (a.kind === "fill" && el?.role === "combobox") {
          pickFromList.push(`Type "${a.value ?? ""}" into ${label} and pick it from the list yourself.`);
          continue;
        }
        if (g.risk === "blocked") {
          blocked.push(g.reason);
          entries.push({ at: now, url: snap.url, kind: "handover", detail: `${describe(a, label)}: ${g.reason}` });
        } else if (g.risk === "auto" && source !== "model") queue.push(a);
        else pending.push({ action: a, risk: "confirm", source, label });
      }
      next = { ...next, queue, pending };
      if (d.clientId && d.clientId !== s.clientId) {
        next.clientId = d.clientId;
        entries.push({ at: now, url: snap.url, kind: "observe", detail: `Found the client ID: ${d.clientId}` });
      }
      if (asks.typed.length) {
        next = { ...next, phase: "asking", asks: asks.typed };
        entries.push({ at: now, url: snap.url, kind: "ask", detail: asks.typed.map((a) => a.label).join(", ") });
        return { ...next, log: entries };
      }
      const personOnly = [...asks.handover, ...pickFromList];
      if (d.stepDone) {
        const idx = s.stepIndex + 1;
        next = { ...next, stepIndex: idx, decisionsOnPage: 0 };
        entries.push({ at: now, url: snap.url, kind: "observe", detail: `Step done: ${step?.title ?? ""}` });
        if (idx >= s.plan.length) return { ...next, phase: "verify", log: entries };
      }
      const handover =
        (personOnly.length ? [...personOnly, ...blocked.slice(0, 1)].join(" ") : undefined) ??
        blocked[0] ??
        d.handoff?.reason ??
        (count > MAX_DECISIONS_PER_PAGE
          ? "I've looked at this page several times without finishing it. Do the next part yourself, then press Continue."
          : !d.stepDone && queue.length === 0 && pending.length === 0
            ? `Nothing left for me to fill here. ${d.message} Move on, then press Continue.`.trim()
            : undefined);
      if (handover) {
        entries = entries.concat(blocked.length || (d.handoff && !personOnly.length) ? [] : [{ at: now, url: snap.url, kind: "handover", detail: handover }]);
        return { ...next, phase: "handover", handover, log: entries };
      }
      return { ...next, phase: "working", log: entries };
    }
    case "actionResult": {
      const a = s.queue.find((q) => q.id === ev.id);
      return {
        ...s,
        queue: s.queue.filter((q) => q !== a),
        log: log(ev.ok ? "action" : "error", `${a ? describe(a, a.id) : ev.id}: ${ev.detail}`, { result: ev.ok ? "ok" : "failed" }),
      };
    }
    case "approve": {
      const p = s.pending[ev.index];
      if (!p) return s;
      return {
        ...s,
        pending: s.pending.filter((_, i) => i !== ev.index),
        queue: [...s.queue, p.action],
        log: log("action", `You approved: ${describe(p.action, p.label)}`),
      };
    }
    case "approveAll":
      return {
        ...s,
        pending: [],
        queue: [...s.queue, ...s.pending.map((p) => p.action)],
        log: s.pending.length ? log("action", `You approved ${s.pending.length} changes.`) : s.log,
      };
    case "reject": {
      const p = s.pending[ev.index];
      if (!p) return s;
      return { ...s, pending: s.pending.filter((_, i) => i !== ev.index), log: log("action", `You skipped: ${describe(p.action, p.label)}`) };
    }
    case "pageChanged":
      return s.phase === "asking" || s.phase === "handover" ? { ...s, phase: "working", asks: [], handover: undefined, decisionsOnPage: 0 } : s;
    case "editDetails":
      // Proposals were built from the old details: drop them; the agent reads the page again once the form is saved.
      return { ...s, phase: "intake", pending: [], queue: [], asks: [], handover: undefined, decisionsOnPage: 0, log: log("action", "You opened your details to edit them.") };
    case "handoverCleared":
      return { ...s, phase: "working", handover: undefined, decisionsOnPage: 0 };
    case "askAnswered":
      return { ...s, profile: { ...s.profile, ...ev.values }, asks: [], phase: "working", log: log("ask", `You answered: ${Object.keys(ev.values).join(", ")}`) };
    case "stepSkipped": {
      const idx = s.stepIndex + 1;
      return { ...s, stepIndex: idx, phase: idx >= s.plan.length ? "verify" : "working", handover: undefined, log: log("observe", "You skipped a step.") };
    }
    case "clientIdFound":
      return { ...s, clientId: ev.clientId, log: log("observe", `Client ID set: ${ev.clientId}`) };
    case "verifyResult":
      return { ...s, verify: { result: ev.result, reason: ev.reason }, phase: "done", log: log("verify", ev.reason, { result: ev.result }) };
    case "fail":
      return { ...s, phase: "error", error: ev.error, log: log("error", ev.error) };
  }
}
