# Setup Agent: a browser-extension agent that fills in OAuth app setup

Date: 7 Dec 2026 · Status: approved by the user 7 Dec 2026 ("start building"), with the changes in "Added 7 Dec" below

## Intent

OAuth Launch Check already tells a developer *what* to do to get a provider OAuth app ready (guides for 11 apps, plus a live agent that writes a guide for any app). The take-home brief asks for more: "use agents to investigate and attempt as much of the setup process as practical", and be clear about what was tested.

The Setup Agent does the setup work. It is a Chrome extension with a side panel, like other AI browser assistants. The developer opens the provider's developer console, tells the agent which app to set up, and the agent:

1. gets a plan: the checked guide for that app, or a guide the live agent writes on the spot for an app nobody has seen before;
2. reads the page in front of it and fills in the developer's details (app name, website, redirect URIs, scopes, support email, policy URLs, description, logo URL);
3. stops and hands over whenever a person must act: sign-in, 2FA, CAPTCHA, accepting terms, paying, and the final "create / submit for review / publish" clicks;
4. ends with the client ID captured, the redirect URI checked against the live provider, and a dated log of what it did.

It runs on free model tiers: Gemini first, then Groq, then OpenRouter's free models when a quota runs out.

## Goals

- **Any app**, not only the 11 in the library. Unfamiliar apps get a plan from the live guide agent, and the setup agent can work from the page alone when the plan does not cover what it sees.
- **Fills, does not just advise.** Text fields, selects, checkboxes, radio buttons, multi-value lists (redirect URIs, scopes) and navigation clicks inside the provider's console.
- **Hands over clearly.** Every stop says why it stopped, what the person should do, and continues on its own when the page changes (or on "Continue").
- **Ends with proof.** Client ID captured; redirect URI and client checked by opening the provider's authorize URL; a run log the developer can export.
- **Visible from the website.** Each guide gets a "Set this up with the agent" entry point and an install page.

## Non-goals

- Typing passwords, one-time codes or payment details; solving CAPTCHAs.
- Ticking terms/policy agreements or pressing final create, submit-for-review, publish, delete or pay buttons. The agent fills the form and points at the button; the person clicks.
- Running on our server or in a headless browser. It only runs in the developer's own Chrome, with their own sessions.
- Firefox/Safari, Chrome Web Store listing (load-unpacked from a zip in the repo is enough for the take-home).
- Completing the consent screen or the token exchange during verification.

## Anti-goals (would be a failure even if it "works")

- Sending a client secret, password, token or one-time code to the model or to our server.
- Guessing when unsure: clicking something it can't explain, or filling a field with invented data. It asks instead.
- A risky click that happens because the model said so. Safety decisions are made by code, not by the model.

## Constraints

- **Model:** Gemini free tier, the developer's own key (BYOK), stored in `chrome.storage.local`. Free-tier limits are low (single-digit to ~15 requests a minute depending on model), so the agent must batch several field fills into one model call per page and back off on 429s. Free-tier prompts may be used by Google to improve its products: say so in the panel before the first run.
- **Chrome Manifest V3:** service worker (no long-lived background page), side panel API, content scripts. Host access is requested per provider domain at run time (`optional_host_permissions`), not `<all_urls>` up front.
- **Provider consoles** are single-page React/Angular apps with changing markup, some iframes and shadow DOM. Filling must fire the events those frameworks listen to, and every fill is re-read to confirm it stuck.
- **Existing code to reuse:** the guide format (`lib/guide-schema.ts`: steps with actor, gate, substeps, links, scopes, and the `oauth` block with endpoints), `POST /api/jobs` (returns a library guide id, or starts a live run), and the live agent's job/advance routes.
- **Budget:** this is the last piece of a 6–8 hour take-home. Build a working slice, not a product.

## Approaches considered

| | What it is | Trade-off |
|---|---|---|
| A. Local CLI with Playwright | `npx … setup notion` opens a controlled browser | Strong automation, but feels like a script, not an assistant; awkward sign-in in a fresh profile |
| **B. Chrome extension with a side panel (picked)** | Agent lives next to the console the developer is already signed in to | Works in the developer's real sessions, reads naturally as "an AI agent in the browser"; must handle MV3 limits and fragile DOMs |
| C. Prompt pack for someone else's agent | Instructions for Claude in Chrome etc. | Cheapest, but it is not our agent |

The user picked B on 7 Dec 2026: "work like any other AI agent, like a guide in the browser extension". Provider shortcuts that skip form-filling (GitHub's app-manifest flow, Slack's create-from-manifest) are used inside B where they exist, as an optional faster path.

## Design

### Pieces

1. **`extension/`** in the repo: TypeScript, bundled to a loadable MV3 folder, zipped into `public/` for download.
   - **Side panel** (the UI).
   - **Service worker**: holds run state (persisted to `chrome.storage.session` so it survives the worker sleeping), calls Gemini and our site, routes messages.
   - **Content script**: observes and acts on the provider page; injected only into domains the user granted.
2. **Site additions** (Next.js app):
   - `GET /api/guides/[id]` returns a guide as JSON (library or generated), with CORS for the extension.
   - The extension reuses `POST /api/jobs` + the advance route to get a guide for an unknown app, showing the same 8-step progress.
   - A `/setup-agent` page: what it does, what it never does, install steps, privacy note, a short video.
   - On each guide page, a "Set this up with the agent" box linking there and showing the guide id to paste/auto-open.

### The side panel, step by step

```
┌ Setup Agent ─────────────────────────┐
│ App: Notion            [change]      │
│ Plan: checked guide · path: customers│
│ ✓ 1 Start the Composio config        │
│ ▶ 2 Create the public connection     │
│     On this page I'll fill:          │
│       Name ........ Acme Agent        │
│       Website ..... https://acme.dev  │
│       Redirect URI  https://…/callback│
│     [Fill these]  [Skip]  [Explain]   │
│   3 Set capabilities                  │
│   4 Copy client ID ← stops for secret │
│ ───────────────────────────────────  │
│ ⏸ Needs you: sign in to Notion, then │
│   I'll carry on.        [Continue]    │
└──────────────────────────────────────┘
```

1. **Start.** The panel suggests the app from the current tab's domain ("You're on developers.notion.com: set up Notion?") or takes a typed name/URL. The developer picks who connects (team / customers) and what the agent will do, as on the site.
2. **Intake: ask first, then fill.** Before touching the console, the agent asks the developer for every detail it does not know, in one form: app name, company, website, description, privacy policy URL, terms URL, OAuth callback / redirect URI(s), support/contact email, logo URL, and the scopes (pre-filled from the guide's chosen path, editable). The list is the generic set plus anything this provider's plan says its console asks for (for example Google's authorized domains, Meta's data-deletion URL, Slack's bot vs user scopes). Answers are saved locally and reused across apps. If a page later asks for something not in the intake, the agent pauses and asks for that one value; it never invents one. Everything that does not need a person is then filled by the agent.
3. **Plan.** Library app → fetch its guide. Unknown app → start a live run and show its progress; the result becomes the plan. The plan is the chosen path's steps, shown as a checklist. Steps whose actor is "provider" (reviews, waits) are shown as waits with the guide's numbers, not as work.
4. **Work loop** for the current page (below).
5. **Finish.** Client ID shown with "Copy"; a `.env` snippet with the client ID filled and the secret left for the developer to paste; verification result; "Export log".

### The work loop (per page)

1. **Observe** (content script): a compact page snapshot: URL, title, headings, a short visible-text excerpt near the main content, and every interactive element with a run-local id, role/type, label/placeholder/nearby text, required flag, current value, options for selects. Values of password fields, and of fields whose label or name looks like a secret/token/key, are replaced by `[redacted]`. Capped (~12k characters); iframes are listed by origin.
2. **Hand-over check** (code, before any model call): sign-in or SSO page, password field, CAPTCHA iframe, 2FA/one-time-code wording, payment fields. If found, pause with the reason and wait for the URL or DOM to change.
3. **Decide** (one Gemini call, JSON output against a fixed schema): given the plan step, the profile, the snapshot and what was already done, return a short message, a list of proposed actions (`fill`, `select`, `check`, `addListItem`, `click`) each with the element id, value and a one-line reason, plus `handoff` (with reason) and `stepDone`. If no plan step matches the page, the model works from the page with a general goal: "create an OAuth / OpenID client for these redirect URIs and scopes, and find its client ID".
4. **Guard** (code, not the model): every action gets a risk class.
   - *Fill/select* in the provider's own console: allowed (auto in "auto-fill" mode, else confirmed).
   - *Navigation clicks* (tabs, "Next", menu items) inside the provider's domain: confirmed by default.
   - *Blocked, hand over:* clicks whose text or nearby text means create/submit/publish/save-and-deploy/delete/agree/accept/pay/verify/upgrade; ticking any checkbox near terms/policy text; anything in a password or secret field; anything off the provider's domain.
   - Values must come from the profile, the guide, or the page itself; a value the model made up is shown to the person to approve.
5. **Act** (content script): set values the way the page's framework expects (native setter + input/change/blur events), click by element id, then **re-observe and confirm** each value stuck. Failures are reported, not retried blindly (one retry with a different strategy, then hand over).
6. **Repeat** until the model says the step is done, then move the plan forward.

Modes: "Ask before each change" (default) and "Fill fields on their own, ask before clicks". Blocked actions are never automatic in any mode.

### Capturing credentials

- The **client ID** is not a secret: when it appears on the page the agent reads it into the run.
- The **client secret** never goes to the model or our server. The panel tells the developer where it is and offers a "Copy .env" snippet with a placeholder; optionally, on an explicit click, the content script copies the secret straight to the clipboard without it passing through the model.

### Verification ("Check my app")

From the guide's `oauth` block (or the endpoints the live agent extracted), the agent builds the authorize URL with the captured client ID, the redirect URI and the path's scopes, opens it in a new tab, and reads the result without consenting:
- consent/sign-in screen for the app → **pass** (client exists, redirect URI accepted);
- "invalid client", "redirect_uri mismatch", "invalid scope" style errors → **fail**, with the matching fix from the guide's "If you are blocked".
For apps with no known authorize URL the check is skipped and says so.

### Run log and evidence

Each run records time-stamped entries: page URL (path only), action, element label, value (redacted where secret), result, hand-overs and their reasons, verification outcome, model used. "Export log" saves JSON + a readable Markdown summary. These logs are what can turn a guide's "Checked against the docs" into "Set up by hand" with dated evidence in `evidence/`.

### Model use

- Model calls go through a small stateless route on our site, `POST /api/assist`, which uses the site's keys with a fallback chain: Gemini (`gemini-3.5-flash`, then lite) → Groq → OpenRouter free models, moving down on 429/503/timeouts. It stores nothing and is rate-limited per network. The snapshot is redacted in the browser before it is sent, so secrets never reach the server or a model.
- Optional: the developer can paste their own Gemini/Groq/OpenRouter key in the extension's settings; then the service worker calls the provider directly and nothing passes through our site.
- JSON output against a fixed schema (Gemini response schema; JSON mode on Groq/OpenRouter, validated with zod either way), a visible "waiting for the model" state.
- The live guide writer gets the same Groq → OpenRouter fallback, so unknown apps still get a plan when Gemini's free quota is used up.
- One call per page state, not per field. Snapshot capped. Prompt states the safety rules too, but the guard does not trust them.

### Safety and privacy, stated to the user

On first run the panel says, in plain words: what it reads (the provider console pages you open while a run is active), where it sends it (Google's Gemini API with your key; free-tier prompts may be used by Google), what it never sends (passwords, secrets, tokens, codes), and what it never does (sign in, accept terms, press final submit/create/publish, pay).

## Testing

- Unit tests (Vitest, in the existing suite where possible): redaction of the snapshot, the hand-over detector, the guard's risk classes, the action schema parser, value-provenance check.
- Fixture pages: two or three saved/hand-written mock console forms (an OAuth-client form, a sign-in page, a terms-and-create page) to run the loop with a stubbed model and check fills stick and blocks hold.
- Real runs for the demo: **GitHub** OAuth app (in the library, free) and **Miro** (outside the library; the live agent already writes a good Miro guide) to the point where the client ID exists and "Check my app" passes. The developer signs in to both and records the video; these are the user's tasks in the plan. Export both logs into `evidence/`; turning them into "Set up by hand" updates (`handsOn`/`status`, README's tested table) is the last, optional step.

## Added 7 Dec (user)

- Groq and OpenRouter keys are available as fallbacks when a quota is used up (`GROQ_API_KEY`, `OPENROUTER_API_KEY` in `.env.local`; they must also be added in Vercel).
- The agent asks the user for details it doesn't know (privacy policy, terms, OAuth callback URL and anything else needed) before it starts, then fills everything that doesn't need a person.

## Decided by the user

- Browser-extension, side-panel agent that fills details and stops for human intervention (7 Dec 2026).
- Uses the user's free Gemini API key.
- Must work for apps it has no guide for.

## My calls (correct any)

- Chrome only, MV3, load-unpacked zip; no store listing.
- (Changed 7 Dec, see Model use) Model calls go through `/api/assist` on the site's keys by default, so reviewers need no keys; own keys are optional.
- Default mode asks before each change; final create/submit/publish/terms/pay are always the person's.
- Plan comes from our guides (library or live-generated); page-only fallback for anything the plan misses.
- Client secret handled by the developer (or a local clipboard copy), never by the model.
- **Two keys, two jobs.** Plans for unknown apps come from the deployed site's live agent (`POST /api/jobs` + advance) on the site's own Gemini/Tavily keys, counting against its daily budget and per-network limit; this works now that production has Redis. The developer's own Gemini key only drives page reading and filling inside the extension, and is never sent to our server. If the site can't write a plan (budget used, 503), the extension says so and works from the page alone.
- The extension talks to the deployed site (https://composiotakehomeassignment.vercel.app) by default, with a settings field to point it at localhost for development.
- Bundler for the extension (e.g. esbuild or Vite), panel UI framework (React to match the site, or plain TS), exact snapshot format, prompt wording, selector strategy and styling are left to the builder; styling should match the site's look.
