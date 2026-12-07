import { useState } from "react";
import { Bot, Check, CircleCheck, Hand, Landmark, MessageCircleQuestion, SkipForward, UserRound, X } from "lucide-react";
import type { RunState } from "../background/run";
import type { Profile } from "../../../lib/setup-agent/types";
import { send, sendEvent } from "./App";

const WHO = { agent: Bot, you: UserRound, provider: Landmark } as const;

/** The plan checklist, what the agent is doing now, and anything waiting for the person. */
export function Work({ run }: { run: RunState }) {
  return (
    <>
      <ol className="plan">
        {run.plan.map((s, i) => {
          const Icon = WHO[s.who];
          const state = i < run.stepIndex ? "done" : i === run.stepIndex ? "now" : "next";
          return (
            <li key={`${s.id}-${i}`} className={`plan-step ${state}`}>
              {state === "done" ? <CircleCheck size={16} strokeWidth={1.75} aria-hidden="true" /> : <Icon size={16} strokeWidth={1.75} aria-hidden="true" />}
              <span>{s.title}</span>
            </li>
          );
        })}
      </ol>

      {run.message && run.phase === "working" && (
        <p className="busy">
          <span className="spin" aria-hidden="true" /> {run.message}
        </p>
      )}
      {run.phase === "working" && !run.message && (
        <p className="busy">
          <span className="spin" aria-hidden="true" /> Reading the page…
        </p>
      )}

      {run.pending.length > 0 && (
        <section className="card">
          <h2 className="h2">Approve these changes</h2>
          <ul className="pending">
            {run.pending.map((p, i) => (
              <li key={`${p.action.id}-${i}`} className={p.source === "model" ? "made-up" : ""}>
                <div>
                  <strong>{p.action.kind === "click" ? `Click "${p.label}"` : p.label}</strong>
                  {p.action.kind !== "click" && p.action.value !== undefined && <code>{p.action.value}</code>}
                  <small className="hint">
                    {p.source === "model" ? "Not from your answers: check it." : `From ${p.source === "profile" ? "your answers" : `the ${p.source}`}.`} {p.action.reason}
                  </small>
                </div>
                <span className="row-btns">
                  <button className="icon-btn" aria-label="Approve" onClick={() => sendEvent({ type: "approve", index: i })}>
                    <Check size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                  <button className="icon-btn" aria-label="Skip" onClick={() => sendEvent({ type: "reject", index: i })}>
                    <X size={16} strokeWidth={2} aria-hidden="true" />
                  </button>
                </span>
              </li>
            ))}
          </ul>
          {run.pending.some((p) => p.source !== "model") && (
            <button className="btn" onClick={() => sendEvent({ type: "approveAll" })}>
              Approve all
            </button>
          )}
        </section>
      )}

      {run.phase === "handover" && (
        <section className="card note-wait">
          <h2 className="h2">
            <Hand size={18} strokeWidth={1.75} aria-hidden="true" /> Your turn
          </h2>
          <p>{run.handover}</p>
          <p className="hint">I carry on by myself when the page changes.</p>
          <div className="btns">
            <button className="btn btn-primary" onClick={() => send({ type: "continue" })}>
              Continue
            </button>
            <button className="btn" onClick={() => sendEvent({ type: "stepSkipped" })}>
              <SkipForward size={16} strokeWidth={1.75} aria-hidden="true" /> This step is done
            </button>
          </div>
        </section>
      )}

      {run.phase === "asking" && <Ask run={run} />}

      <details className="log">
        <summary>What I&rsquo;ve done ({run.log.length})</summary>
        <ul>
          {run.log
            .slice(-25)
            .reverse()
            .map((e, i) => (
              <li key={i} className={`log-${e.kind}`}>
                <time>{e.at.slice(11, 19)}</time> {e.detail}
              </li>
            ))}
        </ul>
      </details>
    </>
  );
}

function Ask({ run }: { run: RunState }) {
  const [values, setValues] = useState<Record<string, string>>({});
  return (
    <section className="card">
      <h2 className="h2">
        <MessageCircleQuestion size={18} strokeWidth={1.75} aria-hidden="true" /> I need one more detail
      </h2>
      {run.asks.map((a) => (
        <label key={a.field} className="field">
          <span>{a.label}</span>
          <input value={values[a.field] ?? ""} onChange={(e) => setValues({ ...values, [a.field]: e.target.value })} />
          <small className="hint">{a.why}</small>
        </label>
      ))}
      <button
        className="btn btn-primary"
        disabled={run.asks.some((a) => !values[a.field]?.trim())}
        onClick={() => {
          const v: Profile = {};
          for (const a of run.asks) v[a.field] = values[a.field].trim();
          void sendEvent({ type: "askAnswered", values: v });
        }}
      >
        Save and continue
      </button>
    </section>
  );
}
