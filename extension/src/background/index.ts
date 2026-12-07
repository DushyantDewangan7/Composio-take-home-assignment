import { pickUseCase, planFromGuide } from "../../../lib/setup-agent/plan";
import { intakeFields } from "../../../lib/setup-agent/intake";
import { buildAuthorizeUrl, classifyAuthorizeResult } from "../../../lib/setup-agent/verify";
import type { Action, Profile, Snapshot } from "../../../lib/setup-agent/types";
import { assist, DEFAULT_SITE, getGuide, pollJob, startPlan } from "./api";
import { injectSiteHelper, parseSiteStart } from "./site";
import { afterDecision, initialState, reduce, type RunEvent, type RunState } from "./run";

/**
 * The service worker: holds the run, talks to the site and to the content script.
 * Every change goes through reduce() and is saved to chrome.storage.session at once.
 */

export interface Settings {
  site: string;
  autoFill: boolean;
  noticeAccepted: boolean;
}
const DEFAULT_SETTINGS: Settings = { site: DEFAULT_SITE, autoFill: false, noticeAccepted: false };

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let state: RunState | null = null;
let looping = false;

async function load(): Promise<RunState> {
  if (state) return state;
  const s = (await chrome.storage.session.get("run")).run as RunState | undefined;
  const profile = ((await chrome.storage.local.get("profile")).profile as Profile | undefined) ?? {};
  state = s ?? { ...initialState(), profile };
  return state;
}

export async function settings(): Promise<Settings> {
  return { ...DEFAULT_SETTINGS, ...((await chrome.storage.local.get("settings")).settings as Partial<Settings> | undefined) };
}

async function dispatch(ev: RunEvent): Promise<RunState> {
  const next = reduce(await load(), ev);
  state = next;
  await chrome.storage.session.set({ run: next });
  if (ev.type === "intakeSaved" || ev.type === "askAnswered") await chrome.storage.local.set({ profile: next.profile });
  return next;
}

async function inject(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
}

/** Rejects after ms: a tab that never answers (frozen, discarded, mid-navigation) must not freeze the run. */
const within = <T,>(p: Promise<T>, ms: number, what: string): Promise<T> =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(new Error(`${what} didn't answer in ${ms / 1000} s.`)), ms))]);

async function toContent<T>(tabId: number, msg: unknown): Promise<T> {
  await within(inject(tabId), 20_000, "The page");
  const r = (await within(chrome.tabs.sendMessage(tabId, msg), 20_000, "The page")) as { ok: boolean; error?: string } & T;
  if (!r?.ok) throw new Error(r?.error ?? "The page didn't answer.");
  return r;
}

type PlanInput = {
  app: string;
  whoConnects: "team" | "customers";
  access: "read" | "write" | "readwrite";
  task: string;
  guideId?: string;
  useCaseId?: string;
  /** Set when the run was started from a guide page: that site has the guide (an agent-written one may exist only there). */
  site?: string;
};

async function plan(input: PlanInput) {
  const site = input.site ?? (await settings()).site;
  const runId = (await load()).runId;
  try {
    // Started from a guide page: use that guide and path, no need to ask the site which guide fits.
    const start = input.guideId
      ? ({ kind: "guide", guideId: input.guideId, useCaseId: input.useCaseId } as const)
      : await startPlan(site, { input: input.app, whoConnects: input.whoConnects, access: input.access, task: input.task });
    let guideId: string;
    let useCaseId: string | undefined;
    if (start.kind === "job") {
      await dispatch({ type: "planProgress", runId, note: "No checked guide for this app: the live agent is writing one (about 2 minutes)." });
      guideId = await pollJob(site, start.jobId, (note) => void dispatch({ type: "planProgress", runId, note }));
    } else {
      guideId = start.guideId;
      useCaseId = start.useCaseId;
    }
    const guide = await getGuide(site, guideId);
    const p = planFromGuide(guide, useCaseId);
    await dispatch({
      type: "planReady",
      runId,
      plan: p.steps,
      fields: intakeFields(guide, p.useCaseId),
      useCaseId: p.useCaseId,
      guideId,
      oauth: guide.oauth ?? null,
      scopes: pickUseCase(guide, p.useCaseId).scopes.map((s) => s.name),
    });
  } catch (e) {
    await dispatch({ type: "planFailed", runId, reason: (e as Error).message });
  }
  void work();
}

/** The agent loop: observe → (hand over?) → decide → apply safe changes → observe again. */
async function work(): Promise<void> {
  if (looping) return;
  looping = true;
  try {
    for (let guard = 0; guard < 20; guard++) {
      let s = await load();
      const runId = s.runId;
      const tabId = s.tabId;
      if (tabId == null) break;
      // Approved actions run in any phase: the person may approve while the agent waits.
      while (s.queue.length) {
        const a: Action = s.queue[0];
        let result = { ok: false, detail: "page not reachable" };
        try {
          result = (await toContent<{ result: { ok: boolean; detail: string } }>(tabId, { type: "act", action: a })).result;
        } catch (e) {
          result = { ok: false, detail: (e as Error).message };
        }
        s = await dispatch({ type: "actionResult", runId, id: a.id, ...result });
        if (s.runId !== runId) return;
        await sleep(a.kind === "click" ? 1500 : 150);
      }
      if (s.phase !== "working" || s.pending.length) break;
      const { snap } = await toContent<{ snap: Snapshot }>(tabId, { type: "snapshot" });
      s = await dispatch({ type: "snapshot", runId, snap });
      if (s.phase !== "working") break;
      const site = s.site ?? (await settings()).site;
      try {
        const done = s.log.filter((l) => l.kind === "action" && l.result === "ok").map((l) => l.detail).slice(-15);
        const r = await assist(site, { app: s.app, step: s.plan[s.stepIndex] ?? null, profile: s.profile, snapshot: snap, done });
        s = await dispatch({ type: "decision", runId, decision: r.decision, snap, model: r.model });
      } catch (e) {
        const err = e as Error & { retryInSec?: number };
        s = await dispatch({
          type: "decision",
          runId,
          snap,
          model: "",
          decision: { message: "", actions: [], ask: [], handoff: { reason: err.message }, stepDone: false, clientId: null },
        });
        break;
      }
      if (s.runId !== runId || afterDecision(s) === "stop") break;
    }
  } catch (e) {
    await dispatch({ type: "fail", error: (e as Error).message });
  } finally {
    looping = false;
  }
}

async function verify(): Promise<void> {
  const s = await load();
  const redirect = Array.isArray(s.profile.redirectUris) ? s.profile.redirectUris[0] : String(s.profile.redirectUris ?? "");
  if (!s.oauth || !s.clientId || !redirect) {
    await dispatch({ type: "verifyResult", result: "skipped", reason: "No authorize URL, client ID or redirect URI to check with." });
    return;
  }
  const scopes = Array.isArray(s.profile.scopes) ? s.profile.scopes : s.scopes;
  const url = buildAuthorizeUrl(s.oauth, s.clientId, redirect, scopes);
  const tab = await chrome.tabs.create({ url, active: true });
  await new Promise<void>((resolve) => {
    const onUpd = (id: number, info: chrome.tabs.OnUpdatedInfo) => {
      if (id === tab.id && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(onUpd);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(onUpd);
  });
  await sleep(1500);
  try {
    const { snap } = await toContent<{ snap: Snapshot }>(tab.id!, { type: "snapshot" });
    const r = classifyAuthorizeResult(snap);
    // A clear answer means nothing is left to see: close the tab so nobody approves the app by accident,
    // and go back to the console. An unclear answer keeps the tab open for the person to look at.
    if (r.result !== "unclear") {
      await chrome.tabs.remove(tab.id!).catch(() => {});
      if (s.tabId != null) await chrome.tabs.update(s.tabId, { active: true }).catch(() => {});
    }
    await dispatch({ type: "verifyResult", ...r });
  } catch (e) {
    await dispatch({ type: "verifyResult", result: "unclear", reason: `Couldn't read the provider's page (${(e as Error).message}). Look at the new tab.` });
  }
}

// When the person finishes a hand-over (signs in, moves page), the tab reloads: carry on.
chrome.tabs.onUpdated.addListener(async (tabId, info) => {
  if (info.status !== "complete") return;
  const s = await load();
  if (s.tabId !== tabId) return;
  // A page change ends a hand-over or a question: re-read the page (unanswered questions come back from that read).
  if (s.phase === "handover" || s.phase === "asking") await dispatch({ type: "pageChanged" });
  if (s.phase === "handover" || s.phase === "asking" || s.phase === "working") void work();
});

// Chrome stops an idle service worker, even one in the middle of a run. When it starts again, pick a working run back up
// (its state is in chrome.storage.session) instead of leaving the panel on "Reading the page..." for good.
void load().then((s) => {
  if (s.phase === "working" && s.tabId != null && !s.pending.length) void work();
});

chrome.action.onClicked.addListener((tab) => {
  if (tab.windowId != null) void chrome.sidePanel.open({ windowId: tab.windowId });
});
chrome.runtime.onInstalled.addListener(() => {
  void chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
  void injectSiteHelper(chrome as unknown as Parameters<typeof injectSiteHelper>[0]);
});

type PanelMsg =
  | ({ type: "start"; tabId: number; providerOrigin: string } & PlanInput)
  | { type: "siteStart" }
  | { type: "event"; ev: RunEvent }
  | { type: "verify" }
  | { type: "continue" }
  | { type: "newRun" };

/**
 * A click on "Set this up with the agent" on our site. The side panel is opened first, with no await before it,
 * so Chrome still counts the click; if Chrome refuses, the icon gets a badge and the page asks for a click on it.
 */
function onSiteStart(msg: unknown, sender: chrome.runtime.MessageSender, reply: (r: unknown) => void): void {
  const windowId = sender.tab?.windowId;
  const opening: Promise<boolean> = windowId != null ? chrome.sidePanel.open({ windowId }).then(() => true, () => false) : Promise.resolve(false);
  (async () => {
    const prepared = parseSiteStart(msg, sender.url);
    if (!prepared) return reply({ ok: false, panelOpened: false });
    const old = await load();
    state = { ...initialState(), runId: old.runId + 1, profile: old.profile };
    await chrome.storage.session.set({ run: state, prepared });
    await chrome.tabs.create({ url: prepared.consoleUrl, active: true, ...(windowId != null ? { windowId } : {}) });
    const panelOpened = await opening;
    if (!panelOpened) await chrome.action.setBadgeText({ text: "1" });
    reply({ ok: true, panelOpened });
  })();
}

chrome.runtime.onMessage.addListener((msg: PanelMsg, sender, reply) => {
  if (msg.type === "siteStart") {
    onSiteStart(msg, sender, reply);
    return true;
  }
  (async () => {
    if (msg.type === "start") {
      await chrome.action.setBadgeText({ text: "" });
      // The prepared guide (if any) travels in this message; it must not prefill a later run.
      await chrome.storage.session.remove("prepared");
      const { autoFill } = await settings();
      await dispatch({ type: "reset", app: msg.app, providerOrigin: msg.providerOrigin, tabId: msg.tabId, autoFill, site: msg.site });
      void plan(msg);
    } else if (msg.type === "event") {
      await dispatch(msg.ev);
      void work();
    } else if (msg.type === "continue") {
      await dispatch({ type: "handoverCleared" });
      void work();
    } else if (msg.type === "verify") {
      void verify();
    } else if (msg.type === "newRun") {
      const old = await load();
      state = { ...initialState(), runId: old.runId + 1, profile: old.profile };
      await chrome.storage.session.set({ run: state });
      await chrome.storage.session.remove("prepared");
    }
    reply({ ok: true });
  })();
  return true;
});
