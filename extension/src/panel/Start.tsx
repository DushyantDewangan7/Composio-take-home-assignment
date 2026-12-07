import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { send } from "./App";
import type { Prepared } from "../background/site";

const GENERIC = new Set(["www", "developers", "developer", "dev", "api", "console", "app", "apps", "dashboard", "portal", "platform", "admin", "accounts", "account", "cloud", "my", "build", "marketplace"]);

/** "developers.notion.com" → "Notion"; the person can change it. */
export function guessApp(hostname: string): string {
  const parts = hostname.toLowerCase().split(".").filter((p) => !GENERIC.has(p));
  const name = parts.length > 1 ? parts[parts.length - 2] : (parts[0] ?? "");
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "";
}

/**
 * The provider's console tab. In the side panel: the tab in front. Opened as a normal tab (panel.html), the panel
 * itself is in front, so: the most recently used https tab in its window.
 */
async function consoleTab(): Promise<chrome.tabs.Tab | undefined> {
  const self = await chrome.tabs.getCurrent?.();
  if (!self) return (await chrome.tabs.query({ active: true, currentWindow: true }))[0];
  const tabs = await chrome.tabs.query({ windowId: self.windowId });
  return tabs
    .filter((t) => t.id !== self.id && t.url?.startsWith("https://"))
    .sort((a, b) => (b.lastAccessed ?? 0) - (a.lastAccessed ?? 0))[0];
}

export function Start() {
  const [tab, setTab] = useState<chrome.tabs.Tab | null>(null);
  const [app, setApp] = useState("");
  const [who, setWho] = useState<"team" | "customers">("customers");
  const [access, setAccess] = useState<"read" | "write" | "readwrite">("read");
  const [task, setTask] = useState("");
  const [err, setErr] = useState("");
  const [prepared, setPrepared] = useState<Prepared | null>(null);

  useEffect(() => {
    void (async () => {
      const p = ((await chrome.storage.session.get("prepared")).prepared as Prepared | undefined) ?? null;
      setPrepared(p);
      const t = await consoleTab();
      setTab(t ?? null);
      if (p) return setApp(p.app);
      try {
        if (t?.url) setApp(guessApp(new URL(t.url).hostname));
      } catch {
        /* chrome:// pages */
      }
    })();
    // The console tab opened from the site may still be loading: pick up its address when it does.
    const onUpd = (_id: number, _info: chrome.tabs.OnUpdatedInfo, t: chrome.tabs.Tab) => {
      if (t.active && t.url?.startsWith("https://")) setTab(t);
    };
    chrome.tabs.onUpdated.addListener(onUpd);
    // The panel may already be open when the person clicks a guide's button on the site: follow the new guide.
    const onStore = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area !== "session" || !("prepared" in changes)) return;
      const p = (changes.prepared.newValue as Prepared | undefined) ?? null;
      setPrepared(p);
      if (p) setApp(p.app);
    };
    chrome.storage.onChanged.addListener(onStore);
    return () => {
      chrome.tabs.onUpdated.removeListener(onUpd);
      chrome.storage.onChanged.removeListener(onStore);
    };
  }, []);

  let origin = "";
  try {
    origin = tab?.url ? new URL(tab.url).origin : "";
  } catch {
    origin = "";
  }
  const usable = origin.startsWith("https://");

  async function start() {
    setErr("");
    // The tab in front now, not the one in front when the panel opened (a console tab opened from the site may have
    // finished loading before the panel was listening). Chrome keeps the click's activation for a few seconds.
    const now = await consoleTab();
    let nowOrigin = "";
    try {
      nowOrigin = now?.url ? new URL(now.url).origin : "";
    } catch {
      nowOrigin = "";
    }
    if (now) setTab(now);
    if (!now?.id || !nowOrigin.startsWith("https://")) return setErr("Open the provider's developer console in this tab first (an https:// page).");
    if (!app.trim()) return setErr("Type the app's name.");
    // Must run inside the click: Chrome only asks for site access during a user gesture.
    const granted = await chrome.permissions.request({ origins: [`${nowOrigin}/*`] });
    if (!granted) return setErr(`I need access to ${new URL(nowOrigin).hostname} to read and fill its forms.`);
    await send({
      type: "start",
      app: app.trim(),
      tabId: now.id,
      providerOrigin: nowOrigin,
      whoConnects: who,
      access,
      task,
      ...(prepared && prepared.app === app.trim() ? { guideId: prepared.guideId, useCaseId: prepared.useCaseId, site: prepared.site } : {}),
    });
  }

  return (
    <section className="card">
      <h1 className="h1">Set up an OAuth app</h1>
      {prepared && <p className="hint">From the {prepared.app} guide you were reading on OAuth Launch Check.</p>}
      <p className="hint">
        {usable ? (
          <>
            You&rsquo;re on <strong>{new URL(origin).hostname}</strong>. I&rsquo;ll read this console, fill in your details and stop whenever you need to act.
          </>
        ) : (
          "Open the provider's developer console (for example github.com/settings/developers) in this tab."
        )}
      </p>
      <label className="field">
        <span>App to set up</span>
        <input value={app} onChange={(e) => setApp(e.target.value)} placeholder="Notion, Miro, zoom.us…" />
      </label>
      <fieldset className="field">
        <legend>Who will connect?</legend>
        <div className="seg">
          {(
            [
              ["team", "Only my team"],
              ["customers", "My customers"],
            ] as const
          ).map(([v, l]) => (
            <label key={v}>
              <input type="radio" name="who" checked={who === v} onChange={() => setWho(v)} />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset className="field">
        <legend>Your agent needs to</legend>
        <div className="seg">
          {(
            [
              ["read", "Read"],
              ["write", "Write"],
              ["readwrite", "Both"],
            ] as const
          ).map(([v, l]) => (
            <label key={v}>
              <input type="radio" name="access" checked={access === v} onChange={() => setAccess(v)} />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="field">
        <span>
          What will your agent do? <small>optional</small>
        </span>
        <input value={task} onChange={(e) => setTask(e.target.value)} placeholder="Summarise new Notion pages every morning" />
      </label>
      {err && <p className="err">{err}</p>}
      <button className="btn btn-primary" onClick={start}>
        <Play size={16} strokeWidth={1.75} aria-hidden="true" /> Start
      </button>
    </section>
  );
}
