import { ShieldCheck } from "lucide-react";

/** First-run notice. The copy is fixed by the design: what is read, where it goes, what never happens. */
export const NOTICE =
  "While a run is active, this agent reads the developer-console pages you open and sends a cleaned copy to an AI model (Google Gemini, Groq or OpenRouter free tiers, which may use prompts to improve their products). It never sends passwords, secrets, tokens or codes, and it never signs in, accepts terms, presses final create/submit/publish buttons or pays: those stay with you.";

export function Notice({ onAccept }: { onAccept: () => void }) {
  return (
    <main className="panel">
      <section className="card">
        <h1 className="h1">
          <ShieldCheck size={20} strokeWidth={1.75} aria-hidden="true" /> Before you start
        </h1>
        <p>{NOTICE}</p>
        <button className="btn btn-primary" onClick={onAccept}>
          I understand
        </button>
      </section>
    </main>
  );
}
