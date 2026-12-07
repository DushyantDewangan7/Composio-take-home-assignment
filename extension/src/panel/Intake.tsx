import { useState } from "react";
import { ClipboardList } from "lucide-react";
import type { RunState } from "../background/run";
import type { IntakeField, Profile } from "../../../lib/setup-agent/types";
import { sendEvent } from "./App";

const toText = (v: Profile[string] | undefined) => (Array.isArray(v) ? v.join("\n") : (v ?? ""));
const fromText = (f: IntakeField, t: string): string | string[] =>
  f.kind === "list"
    ? t
        .split(/[\n,]+/)
        .map((x) => x.trim())
        .filter(Boolean)
    : t.trim();

/** One form with everything the agent needs before it touches the console. Answers are saved for next time. */
export function Intake({ run }: { run: RunState }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(run.fields.map((f) => [f.key, toText(run.profile[f.key])])));
  const [err, setErr] = useState("");

  function save() {
    const profile: Profile = {};
    for (const f of run.fields) profile[f.key] = fromText(f, values[f.key] ?? "");
    const missing = run.fields.filter((f) => f.required && (Array.isArray(profile[f.key]) ? !(profile[f.key] as string[]).length : !profile[f.key]));
    if (missing.length) return setErr(`Still needed: ${missing.map((m) => m.label).join(", ")}.`);
    const badUrl = run.fields.find((f) => f.kind === "url" && profile[f.key] && !/^https?:\/\//.test(String(profile[f.key])));
    if (badUrl) return setErr(`${badUrl.label} should start with https://`);
    void sendEvent({ type: "intakeSaved", profile });
  }

  return (
    <section className="card">
      <h1 className="h1">
        <ClipboardList size={20} strokeWidth={1.75} aria-hidden="true" /> Your details
      </h1>
      <p className="hint">I fill these into {run.app}&rsquo;s console. I never make a value up: anything missing, I&rsquo;ll ask.</p>
      {run.fields.map((f) => (
        <label key={f.key} className="field">
          <span>
            {f.label}
            {!f.required && <small> optional</small>}
          </span>
          {f.kind === "list" ? (
            <textarea rows={3} value={values[f.key] ?? ""} onChange={(e) => setValues({ ...values, [f.key]: e.target.value })} placeholder="One per line" />
          ) : (
            <input
              type={f.kind === "email" ? "email" : f.kind === "url" ? "url" : "text"}
              value={values[f.key] ?? ""}
              onChange={(e) => setValues({ ...values, [f.key]: e.target.value })}
            />
          )}
          <small className="hint">{f.hint}</small>
        </label>
      ))}
      {err && <p className="err">{err}</p>}
      <button className="btn btn-primary" onClick={save}>
        Start filling
      </button>
    </section>
  );
}
