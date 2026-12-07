import { useCallback, useEffect, useState } from "react";
import { Settings as Gear, ScanSearch } from "lucide-react";
import type { RunEvent, RunState } from "../background/run";
import { initialState } from "../background/run";
import { DEFAULT_SITE } from "../background/api";
import { Notice } from "./Notice";
import { Start } from "./Start";
import { Intake } from "./Intake";
import { Work } from "./Work";
import { Finish } from "./Finish";
import { SettingsView, type Settings } from "./Settings";

export const send = (msg: unknown) => chrome.runtime.sendMessage(msg);
export const sendEvent = (ev: RunEvent) => send({ type: "event", ev });

const DEFAULTS: Settings = { site: DEFAULT_SITE, autoFill: false, noticeAccepted: false };

export function App() {
  const [run, setRun] = useState<RunState>(initialState());
  const [settings, setSettings] = useState<Settings | null>(null);
  const [showSettings, setShowSettings] = useState(false);

  useEffect(() => {
    void chrome.storage.session.get("run").then((r) => r.run && setRun(r.run as RunState));
    void chrome.storage.local.get(["settings", "profile"]).then((r) => {
      setSettings({ ...DEFAULTS, ...((r.settings as Partial<Settings>) ?? {}) });
      if (r.profile) setRun((s) => (s.phase === "start" ? { ...s, profile: r.profile as RunState["profile"] } : s));
    });
    const on = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "session" && changes.run?.newValue) setRun(changes.run.newValue as RunState);
    };
    chrome.storage.onChanged.addListener(on);
    return () => chrome.storage.onChanged.removeListener(on);
  }, []);

  const saveSettings = useCallback(async (s: Settings) => {
    setSettings(s);
    await chrome.storage.local.set({ settings: s });
  }, []);

  if (!settings) return null;
  if (!settings.noticeAccepted) return <Notice onAccept={() => saveSettings({ ...settings, noticeAccepted: true })} />;

  let body;
  if (showSettings) body = <SettingsView settings={settings} onSave={saveSettings} onClose={() => setShowSettings(false)} />;
  else if (run.phase === "start") body = <Start />;
  else if (run.phase === "planning")
    body = (
      <section className="card">
        <p className="busy">
          <span className="spin" aria-hidden="true" /> Getting the plan for {run.app}…
        </p>
        {run.planningNote && <p className="hint">{run.planningNote}</p>}
      </section>
    );
  else if (run.phase === "intake") body = <Intake run={run} />;
  else if (run.phase === "verify" || run.phase === "done") body = <Finish run={run} />;
  else if (run.phase === "error")
    body = (
      <section className="card note-stop">
        <p>
          <strong>Something went wrong.</strong> {run.error}
        </p>
        <button className="btn" onClick={() => send({ type: "newRun" })}>
          Start again
        </button>
      </section>
    );
  else body = <Work run={run} />;

  return (
    <main className="panel">
      <header className="top">
        <span className="brand">
          <ScanSearch size={18} strokeWidth={1.75} aria-hidden="true" /> OAuth Setup Agent
        </span>
        <button className="icon-btn" aria-label="Settings" onClick={() => setShowSettings((v) => !v)}>
          <Gear size={18} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </header>
      {run.app && run.phase !== "start" && !showSettings && (
        <p className="app-line">
          Setting up <strong>{run.app}</strong>
          {run.guideId ? <> · plan from the {run.guideId.startsWith("gen_") ? "agent-written" : "checked"} guide</> : null}
          {(run.phase === "working" || run.phase === "handover" || run.phase === "asking") && (
            <button className="link-btn" onClick={() => sendEvent({ type: "editDetails" })}>
              Edit my details
            </button>
          )}
          <button className="link-btn" onClick={() => send({ type: "newRun" })}>
            New run
          </button>
        </p>
      )}
      {body}
    </main>
  );
}
