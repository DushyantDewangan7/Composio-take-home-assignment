import type { Metadata } from "next";
import { Calculator, ChartNoAxesColumnIncreasing, Hourglass, Quote, Bot } from "lucide-react";
import { EVIDENCE_LABELS } from "@/lib/guide-schema";
import { DIFFICULTIES, DIFFICULTY_RULE, LAUNCH_RULE } from "@/lib/headline";
import { STEP_LABELS, STEP_NAMES } from "@/lib/agent/types";
import { EvidenceTag, LABEL, Ladder } from "@/components/ui";

export const metadata: Metadata = { title: "How answers are worked out" };

const ic = { size: 20, strokeWidth: 1.75, "aria-hidden": true } as const;

export default function Method() {
  return (
    <article className="prose">
      <h1 className="title">How answers are worked out</h1>
      <p className="lede" style={{ marginTop: 10 }}>
        The rules behind every guide on this site, written down so you can disagree with them.
      </p>

      <h2>
        <Calculator {...ic} />
        Can I launch this week?
      </h2>
      <p>{LAUNCH_RULE}</p>

      <h2>
        <ChartNoAxesColumnIncreasing {...ic} />
        The difficulty ladder
      </h2>
      <p>The hardest checkpoint on the path you pick sets the difficulty.</p>
      <table className="table">
        <tbody>
          {DIFFICULTY_RULE.map((r, i) => (
            <tr key={r}>
              <td style={{ width: 140 }}>
                <Ladder level={DIFFICULTIES[i]} />
              </td>
              <td>{r.replace(/^[^:]+:\s*/, "")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p style={{ marginTop: 12 }}>
        A cap counts only when it limits who in your audience can connect, or makes the agent&rsquo;s main task impractical.
        Google&rsquo;s 100-user Testing mode is a cap for a public launch; HubSpot&rsquo;s install cap is not a cap for one
        company connecting its own account.
      </p>

      <h2>
        <Hourglass {...ic} />
        Waits
      </h2>
      <ul>
        <li>Numbers are kept exactly as the source wrote them; code converts them.</li>
        <li>Business days count as 1.4 calendar days each, rounded up. Weeks count as 7 days.</li>
        <li>&ldquo;Several weeks&rdquo; or any wording without a number counts as unknown, and the tile says so.</li>
        <li>When two official pages disagree, a guide uses the larger wait and labels the claim &ldquo;Docs disagree&rdquo; with both quotes.</li>
        <li>For guides the agent writes, a wait counts as known only when a quote that states it was found on the page it cites.</li>
        <li>The approval wait shows at least the longest single wait and at most all waits added up, because no source says whether reviews overlap.</li>
      </ul>

      <h2>
        <Quote {...ic} />
        Evidence labels
      </h2>
      <p>Every fact carries one label. A tile shows the weakest label among the facts it was computed from.</p>
      <table className="table">
        <tbody>
          {EVIDENCE_LABELS.map((l) => (
            <tr key={l}>
              <td style={{ width: 160 }}>
                <EvidenceTag label={l} />
              </td>
              <td>{LABEL[l].meaning}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <h2>
        <Bot {...ic} />
        What the live agent does
      </h2>
      <p>
        For apps outside the library, an agent writes a guide in eight steps. Each step is its own short request and its
        progress is saved, so a slow model call cannot take the whole run down.
      </p>
      <ol style={{ marginTop: 10 }}>
        {STEP_NAMES.map((s) => (
          <li key={s}>{STEP_LABELS[s]}</li>
        ))}
      </ol>
      <p>
        Only one step uses a model. Code chooses the official domain from the address you typed, the links on Composio&rsquo;s
        toolkit page, or a search result whose domain carries the app&rsquo;s name; it is never guessed. A typed address is used
        as given and not checked, so a guide built from one is never offered to other visitors as the cached guide for that app. After the model writes,
        code looks for every quote on the page it cites. A quote that is not there turns its claim into &ldquo;Could not
        verify&rdquo;. If the model fails three times, you still get a partial guide with Composio&rsquo;s facts and the official
        pages found.
      </p>
    </article>
  );
}
