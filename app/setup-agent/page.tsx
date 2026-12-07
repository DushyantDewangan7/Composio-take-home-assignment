import type { Metadata } from "next";
import { Ban, Bot, Download, PlayCircle, ShieldCheck } from "lucide-react";

export const metadata: Metadata = { title: "OAuth Setup Agent" };

const ic = { size: 20, strokeWidth: 1.75, "aria-hidden": true } as const;

export default async function SetupAgent({ searchParams }: { searchParams: Promise<{ app?: string }> }) {
  const { app } = await searchParams;
  return (
    <article className="prose">
      <h1 className="title">OAuth Setup Agent</h1>
      <p className="lede" style={{ marginTop: 10 }}>
        A Chrome side-panel agent that sets up a provider&rsquo;s OAuth app with you: it asks for your details once, fills them into the developer
        console, and stops whenever a person has to act.
        {app ? <> Install it, then go back to the guide and press Set this up with the agent.</> : null}
      </p>

      <h2>
        <Bot {...ic} />
        What it does
      </h2>
      <ol>
        <li>Gets a plan: the checked guide for that app, or a guide the live agent writes on the spot for an app nobody has covered.</li>
        <li>Asks for what it doesn&rsquo;t know: app name, website, privacy policy and terms URLs, redirect URIs, support email, scopes.</li>
        <li>Reads each console page and fills the fields from your answers. Every value says where it came from; anything not from your answers waits for your OK.</li>
        <li>Finds the client ID, opens the provider&rsquo;s authorize URL to check the client and redirect URI are accepted, and keeps a log you can export.</li>
      </ol>

      <h2>
        <Ban {...ic} />
        What it never does
      </h2>
      <ul>
        <li>Type passwords or one-time codes, or solve CAPTCHAs.</li>
        <li>Tick terms or policy agreements, or press final create, register, submit, publish, delete or pay buttons. It fills the form and tells you which button to press.</li>
        <li>Read or send a client secret, token or password. Secret fields are blanked out in your browser before anything is sent.</li>
        <li>Work on any site you haven&rsquo;t granted, or outside the provider&rsquo;s console.</li>
      </ul>
      <p>These rules are enforced in the extension&rsquo;s code, not left to the AI model.</p>

      <h2>
        <Download {...ic} />
        Install (two minutes)
      </h2>
      <ol>
        <li>
          <a href="/oauth-setup-agent.zip" download>
            Download oauth-setup-agent.zip
          </a>{" "}
          and unzip it.
        </li>
        <li>
          Open <code>chrome://extensions</code>, turn on <strong>Developer mode</strong> (top right), click <strong>Load unpacked</strong> and pick the
          unzipped <code>oauth-setup-agent</code> folder.
        </li>
        <li>
          Pin the extension. Then come back to the guide and press <strong>Set this up with the agent</strong>, or open the console yourself and click
          the icon.
        </li>
      </ol>

      <h2>
        <ShieldCheck {...ic} />
        Privacy
      </h2>
      <p>
        While a run is active, the agent reads the developer-console pages you open and sends a cleaned copy to an AI model (Google Gemini, Groq or
        OpenRouter free tiers, which may use prompts to improve their products), through this site. Nothing is stored on this site. Your answers are
        saved only in your browser.
      </p>

      <h2>
        <PlayCircle {...ic} />
        See it run
      </h2>
      <p>A two-minute recording of the agent setting up a GitHub OAuth app: [video link to be added].</p>
    </article>
  );
}
