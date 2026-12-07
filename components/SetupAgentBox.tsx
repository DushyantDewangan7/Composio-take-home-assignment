import Link from "next/link";
import { MousePointerClick } from "lucide-react";

/** On every guide: the hand-off from reading the guide to letting an agent do the form-filling. */
export function SetupAgentBox({ appName, guideId }: { appName: string; guideId: string }) {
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
      </div>
      <Link className="btn btn-sm" href={`/setup-agent?app=${encodeURIComponent(guideId)}`}>
        Get the agent
      </Link>
    </aside>
  );
}
