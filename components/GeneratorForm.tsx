"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { CircleX, History, ScanSearch, ShieldAlert } from "lucide-react";

type Cached = { guideId: string; builtOn: string; whoConnects?: "team" | "customers"; access?: string };

export function GeneratorForm({ initialApp = "", force = false }: { initialApp?: string; force?: boolean }) {
  const router = useRouter();
  const appInput = useRef<HTMLInputElement>(null);
  const [app, setApp] = useState(initialApp);
  const [who, setWho] = useState<"team" | "customers">("customers");
  const [access, setAccess] = useState<"read" | "write" | "readwrite">("read");
  const [task, setTask] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cached, setCached] = useState<Cached | null>(null);

  // The side panel's "Check any app" links to #check: put the cursor in the app field.
  useEffect(() => {
    const focus = () => {
      if (window.location.hash === "#check") appInput.current?.focus();
    };
    focus();
    window.addEventListener("hashchange", focus);
    return () => window.removeEventListener("hashchange", focus);
  }, []);

  useEffect(() => setApp(initialApp), [initialApp]);

  async function submit(forceRun: boolean) {
    setError(null);
    setCached(null);
    if (app.trim().length < 2) {
      setError("Type the app's name or website first, for example HubSpot or miro.com.");
      appInput.current?.focus();
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: app, whoConnects: who, access, task, force: forceRun }),
      });
      const j = await res.json();
      if (!res.ok) throw new Error(j.error ?? `Request failed (HTTP ${res.status}).`);
      if (j.kind === "library") {
        const q = new URLSearchParams({ uc: j.uc });
        // Say "because you said ..." only when the task actually chose the path.
        if (task.trim() && j.reason === "task") q.set("from", task.trim());
        router.push(`/g/${j.id}?${q}`);
      } else if (j.kind === "cached") {
        setCached(j);
        setBusy(false);
      } else {
        router.push(`/generate/${j.jobId}`);
      }
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  return (
    <form
      id="check"
      className="tool"
      aria-labelledby="check-title"
      onSubmit={(e) => {
        e.preventDefault();
        submit(force);
      }}
    >
      <h2 id="check-title" className="tool-title">
        <ScanSearch size={18} strokeWidth={1.75} aria-hidden="true" />
        Check an app that isn&rsquo;t listed
      </h2>
      <div className="tool-row">
        <div className="field field-grow">
          <label className="field-label" htmlFor="app">
            App name or website
          </label>
          <input
            id="app"
            ref={appInput}
            className="input"
            value={app}
            onChange={(e) => setApp(e.target.value)}
            placeholder="miro.com"
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
          />
        </div>
        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? "Checking" : "Check it"}
        </button>
      </div>
      <div className="tool-row">
        <fieldset className="field">
          <legend className="field-label">Who connects</legend>
          <div className="seg">
            {(
              [
                ["team", "Only my team"],
                ["customers", "My customers"],
              ] as const
            ).map(([v, l]) => (
              <label key={v}>
                <input type="radio" name="who" value={v} checked={who === v} onChange={() => setWho(v)} />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset className="field">
          <legend className="field-label">Agent needs</legend>
          <div className="seg">
            {(
              [
                ["read", "Read"],
                ["write", "Write or send"],
                ["readwrite", "Both"],
              ] as const
            ).map(([v, l]) => (
              <label key={v}>
                <input type="radio" name="access" value={v} checked={access === v} onChange={() => setAccess(v)} />
                <span>{l}</span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="tool-row">
        <div className="field field-grow">
          <label className="field-label" htmlFor="task">
            What will your agent do? <small>Optional</small>
          </label>
          <input
            id="task"
            className="input"
            value={task}
            onChange={(e) => setTask(e.target.value)}
            maxLength={200}
            placeholder="Read my clients' ad spend every morning and flag campaigns over budget"
          />
        </div>
      </div>
      <p className="hint tool-note">
        <ShieldAlert size={14} strokeWidth={1.75} aria-hidden="true" />
        Don&rsquo;t paste secrets. For apps outside the library your text goes to Google&rsquo;s Gemini free tier, which may use it
        to improve Google&rsquo;s products. Guides the agent writes are public and listed here for 30 days; your task text is not
        shown to others. Library apps open their checked guide with the path that fits.
      </p>

      {error && (
        <div className="note note-stop form-msg" role="alert">
          <CircleX size={16} strokeWidth={1.75} aria-hidden="true" />
          <p>{error}</p>
        </div>
      )}
      {cached && (
        <div className="note form-msg" role="status">
          <History size={16} strokeWidth={1.75} aria-hidden="true" />
          <div className="note-body">
            <p>
              The agent wrote a guide for this app on {cached.builtOn}
              {cached.whoConnects ? <> ({cached.whoConnects === "team" ? "only the team connects" : "customers connect"})</> : null}.
              Open it, or have the agent write a new one for your task.
            </p>
            <div className="actions">
              <a className="btn btn-sm" href={`/g/${cached.guideId}`}>
                Open that guide
              </a>
              <button type="button" className="btn btn-sm" onClick={() => submit(true)}>
                Write a new one now
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
