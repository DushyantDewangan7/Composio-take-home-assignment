import { useState } from "react";
import { CircleCheck, CircleHelp, CircleX, Copy, Download, ShieldCheck } from "lucide-react";
import type { RunState } from "../background/run";
import { logToMarkdown, sanitizeLog } from "../../../lib/setup-agent/log";
import { send, sendEvent } from "./App";

const envName = (app: string) => app.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");

function download(name: string, text: string, type: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Client ID, the live check, the .env snippet and the log. */
export function Finish({ run }: { run: RunState }) {
  const [id, setId] = useState(run.clientId ?? "");
  const [copied, setCopied] = useState(false);
  const env = `${envName(run.app)}_CLIENT_ID=${run.clientId ?? ""}\n${envName(run.app)}_CLIENT_SECRET=   # paste yours from ${run.app}'s console\n`;
  const v = run.verify;

  async function check() {
    if (id && id !== run.clientId) await sendEvent({ type: "clientIdFound", clientId: id.trim() });
    if (run.oauth) {
      const origin = new URL(run.oauth.authorizeUrl).origin;
      const ok = await chrome.permissions.request({ origins: [`${origin}/*`] });
      if (!ok) return;
    }
    await send({ type: "verify" });
  }

  const slug = run.app.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return (
    <>
      <section className="card">
        <h1 className="h1">
          <ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" /> Finish and check
        </h1>
        <label className="field">
          <span>Client ID</span>
          <input value={id} onChange={(e) => setId(e.target.value)} placeholder="Paste it if I didn't find it" />
        </label>
        <p className="hint">Copy the client secret yourself from the console: I never read or send it.</p>
        <pre className="env">{env}</pre>
        <button
          className="btn"
          onClick={async () => {
            await navigator.clipboard.writeText(env);
            setCopied(true);
          }}
        >
          <Copy size={16} strokeWidth={1.75} aria-hidden="true" /> {copied ? "Copied" : "Copy .env lines"}
        </button>
      </section>

      <section className="card">
        <h2 className="h2">Check my app</h2>
        <p className="hint">
          {run.oauth
            ? "Opens the provider's authorize URL with your client ID and redirect URI, reads the answer and closes the tab. It never approves anything, and you don't need to either."
            : "This app's guide has no authorize URL, so I can't check it automatically."}
        </p>
        {v ? (
          <p className={`result result-${v.result}`}>
            {v.result === "pass" ? <CircleCheck size={18} aria-hidden="true" /> : v.result === "fail" ? <CircleX size={18} aria-hidden="true" /> : <CircleHelp size={18} aria-hidden="true" />}
            <span>{v.reason}</span>
          </p>
        ) : null}
        <button className="btn btn-primary" disabled={!run.oauth || !id.trim()} onClick={check}>
          {v ? "Check again" : "Check my app"}
        </button>
      </section>

      <section className="card">
        <h2 className="h2">Run log</h2>
        <p className="hint">Keep it as evidence of what was set up and when. Query strings are stripped; secrets were never read.</p>
        <div className="btns">
          <button className="btn" onClick={() => download(`setup-agent-${slug}.md`, logToMarkdown(run.app, run.log), "text/markdown")}>
            <Download size={16} strokeWidth={1.75} aria-hidden="true" /> Markdown
          </button>
          <button
            className="btn"
            onClick={() =>
              download(
                `setup-agent-${slug}.json`,
                JSON.stringify({ app: run.app, guideId: run.guideId, useCaseId: run.useCaseId, clientId: run.clientId, verify: run.verify, log: sanitizeLog(run.log) }, null, 2),
                "application/json",
              )
            }
          >
            <Download size={16} strokeWidth={1.75} aria-hidden="true" /> JSON
          </button>
        </div>
      </section>
    </>
  );
}
