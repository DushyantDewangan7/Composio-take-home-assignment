import { useEffect, useState } from "react";
import { Play } from "lucide-react";
import { send } from "./App";

const GENERIC = new Set(["www", "developers", "developer", "dev", "api", "console", "app", "apps", "dashboard", "portal", "platform", "admin", "accounts", "account", "cloud", "my", "build", "marketplace"]);

/** "developers.notion.com" → "Notion"; the person can change it. */
export function guessApp(hostname: string): string {
  const parts = hostname.toLowerCase().split(".").filter((p) => !GENERIC.has(p));
  const name = parts.length > 1 ? parts[parts.length - 2] : (parts[0] ?? "");
  return name ? name.charAt(0).toUpperCase() + name.slice(1) : "";
}

export function Start() {
  const [tab, setTab] = useState<chrome.tabs.Tab | null>(null);
  const [app, setApp] = useState("");
  const [who, setWho] = useState<"team" | "customers">("customers");
  const [access, setAccess] = useState<"read" | "write" | "readwrite">("read");
  const [task, setTask] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    void chrome.tabs.query({ active: true, currentWindow: true }).then(([t]) => {
      setTab(t ?? null);
      try {
        if (t?.url) setApp(guessApp(new URL(t.url).hostname));
      } catch {
        /* chrome:// pages */
      }
    });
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
    if (!tab?.id || !usable) return setErr("Open the provider's developer console in this tab first (an https:// page).");
    if (!app.trim()) return setErr("Type the app's name.");
    // Must run inside the click: Chrome only asks for site access during a user gesture.
    const granted = await chrome.permissions.request({ origins: [`${origin}/*`] });
    if (!granted) return setErr(`I need access to ${new URL(origin).hostname} to read and fill its forms.`);
    await send({ type: "start", app: app.trim(), tabId: tab.id, providerOrigin: origin, whoConnects: who, access, task });
  }

  return (
    <section className="card">
      <h1 className="h1">Set up an OAuth app</h1>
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
