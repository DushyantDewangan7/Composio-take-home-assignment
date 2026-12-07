"use client";

import { useEffect, useRef, useState } from "react";
import { MousePointerClick, Play } from "lucide-react";

type Status = "" | "starting" | "opened" | "click-icon" | "error";

const installed = () => typeof document !== "undefined" && Boolean(document.documentElement.dataset.oauthSetupAgent);

/**
 * On every guide: the hand-off from reading the guide to letting the agent do the form-filling.
 * With the extension installed, its helper on this site handles the button's click (see extension/src/site);
 * this component only shows the right button and what happened.
 */
export function SetupAgentBox({ appName, guideId, useCaseId, consoleUrl }: { appName: string; guideId: string; useCaseId: string; consoleUrl: string | null }) {
  const [hasAgent, setHasAgent] = useState(false);
  const [status, setStatus] = useState<Status>("");
  const btn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setHasAgent(installed());
    const onReady = () => setHasAgent(installed());
    window.addEventListener("oauth-setup-agent-ready", onReady);
    return () => window.removeEventListener("oauth-setup-agent-ready", onReady);
  }, []);

  useEffect(() => {
    const b = btn.current;
    if (!b) return;
    const obs = new MutationObserver(() => setStatus((b.dataset.agentStatus ?? "") as Status));
    obs.observe(b, { attributes: true, attributeFilter: ["data-agent-status"] });
    return () => obs.disconnect();
  }, [hasAgent, consoleUrl]);

  const canStart = hasAgent && consoleUrl;
  return (
    <aside className="agent-box" aria-labelledby="agent-box-h">
      <MousePointerClick size={20} strokeWidth={1.75} aria-hidden="true" />
      <div>
        <h2 id="agent-box-h" className="agent-box-h">
          Let an agent fill this in
        </h2>
        <p>
          The OAuth Setup Agent opens next to {appName}&rsquo;s developer console, asks for your details once, fills in the forms from this guide and
          stops whenever you need to sign in, agree to terms or press the final button.
        </p>
        {status === "click-icon" && <p role="status">Click the OAuth Setup Agent icon in Chrome&apos;s toolbar to continue.</p>}
        {status === "opened" && <p role="status">The agent is open next to {appName}&rsquo;s console. Press Start there.</p>}
        {status === "error" && <p role="status">The agent didn&rsquo;t answer. Reload this page and try again.</p>}
      </div>
      {canStart ? (
        <button
          ref={btn}
          type="button"
          className="btn btn-sm"
          data-oauth-agent-start=""
          data-app={appName}
          data-guide-id={guideId}
          data-use-case-id={useCaseId}
          data-console-url={consoleUrl}
        >
          <Play size={14} strokeWidth={1.75} aria-hidden="true" /> Set this up with the agent
        </button>
      ) : (
        <a className="btn btn-sm" href={`/setup-agent?app=${encodeURIComponent(guideId)}`}>
          Get the agent
        </a>
      )}
    </aside>
  );
}
