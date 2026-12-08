# OAuth Launch Check

A developer building an AI agent wants their users to connect an app. Before launch they may need their own OAuth app with the provider, and that app may need review. This site answers the questions they actually have, per app, per audience and per task:

- **Can I launch this week?** If not, what do I start today?
- **How hard is it, how much of my time, how long is the wait, what can block me?**
- **What can an agent do, and where do I take over?**
- **What does the code look like?** The provider's own OAuth flow first, and the same connection through Composio's managed or bring-your-own app.

Live site: https://composiotakehomeassignment.vercel.app · Demo video (6 min): [the setup agent creating a real Asana OAuth app](https://drive.google.com/file/d/1CTXi6NtW5OAptDVkzA2yKn6KXrT6BG5g/view?usp=sharing)

## Try it (about 15 minutes)

### 1. Read a guide (no setup)

Open the [GitHub guide](https://composiotakehomeassignment.vercel.app/g/github), then the [Gmail guide](https://composiotakehomeassignment.vercel.app/g/gmail). Under **Who connects, and what will your agent do?**, pick a different path. The headline (launch answer, difficulty, your time, approval wait) is recomputed for each choice, and every claim shows its evidence label.

### 2. Have the live agent write a guide (about 3 minutes)

On the [home page](https://composiotakehomeassignment.vercel.app), type an app that isn't in the library, for example `miro.com`, into **App name or website** and press **Check it**. Each of the eight steps shows as it runs. The finished guide says how many of its quotes were found on the official pages. The agent runs on free-tier models, so if the day's quota is used up it says so, and the library still works.

### 3. Install the Setup Agent (Chrome, 2 minutes)

The extension isn't on the Chrome Web Store, so it's loaded in Developer mode:

1. Download [oauth-setup-agent.zip](https://composiotakehomeassignment.vercel.app/oauth-setup-agent.zip) and unzip it (on Windows: right-click → **Extract All**).
2. In Chrome, open `chrome://extensions` and turn on **Developer mode** (top right).
3. Click **Load unpacked** and choose the unzipped `oauth-setup-agent` folder, the one with `manifest.json` directly inside it.
4. Click the puzzle-piece icon in Chrome's toolbar and pin **OAuth Setup Agent**.

To remove it later, press **Remove** on its card in `chrome://extensions`.

### 4. Set up a real GitHub OAuth app with it (5 minutes)

GitHub is the quickest real test: any free account can create an OAuth app, with no review. You can delete the app afterwards.

1. Sign in to GitHub in the same Chrome window.
2. Open the [GitHub guide](https://composiotakehomeassignment.vercel.app/g/github) and press **Set this up with the agent** in the "Let an agent fill this in" box. (Before the extension is installed, that button reads **Get the agent**.) GitHub's *New OAuth App* page opens with the agent's side panel next to it. (If the panel doesn't open, click the extension's icon.)
3. The first time only: **Before you start** → **I understand**. This screen explains what the agent reads and which AI model it sends it to.
4. **Set up an OAuth app**: the app is already filled in from the guide. Pick who will connect and what your agent needs, then press **Start**. Chrome asks to let the extension read github.com: allow it.
5. **Your details**: enter an app name, a homepage URL and a callback URL. You can use Composio's: `https://backend.composio.dev/api/v3/toolkits/auth/callback`. Press **Start filling**.
6. **Approve these changes**: each value shows where it came from. Approve them one by one or press **Approve all**, and watch the form fill in.
7. **Your turn**: the agent never presses the final Create, Register, Submit or Pay button. Press **Register application** yourself; the agent carries on when the page changes. If it hands you a step you don't want to do here, such as making the Composio auth config, press **This step is done** to move past it.
8. **Finish and check**: the agent has read the client ID. Press **Check my app**, and GitHub's authorize screen should open for your app, which shows the client ID and callback URL were accepted. **Copy .env lines** gives you the client ID; copy the client secret from GitHub yourself, because the agent never reads it. **Run log** exports what it did.
9. To clean up, delete the test app in GitHub → Settings → Developer settings → OAuth Apps.

The agent works the same way on the other guides. Apps with a review (Meta, Slack, Gmail with restricted scopes) stop at the steps only a person can do. The [demo video](https://drive.google.com/file/d/1CTXi6NtW5OAptDVkzA2yKn6KXrT6BG5g/view?usp=sharing) shows a full run on Asana, from a guide the live agent wrote.

## What is in it

**A library of 11 hand-checked guides**, chosen because each fails in a different way:

| App | Why it is in the library |
|---|---|
| GitHub, Notion | No review at all: the easy baseline, plus GitHub's new expiring tokens and Notion's moved developer portal |
| Gmail | Difficulty follows the scope: sensitive scopes need review, restricted ones a yearly security assessment |
| Meta Ads | Business verification with no published timeline, App Review, rate tiers, Facebook Login for Business |
| Slack | A rate cap for unlisted apps, then a marketplace gate before review |
| HubSpot | An install cap before listing, then marketplace review |
| Outlook (Microsoft Graph) | Multitenant apps, admin consent and publisher verification |
| Salesforce | Connected apps vs external client apps, AppExchange security review |
| Zoom | Marketplace publishing review, beta links for pilots |
| Dropbox | Development status capped at a number of users, then production approval |
| X (Twitter) | No Composio managed app (your own app from day one) and paid API access |

**What a guide answers.** A guide doesn't give one rating per app. You pick a path (who connects, and what your agent does), and the guide answers the brief's four questions for that path:

| Developer's question | Where the guide answers it |
|---|---|
| How easy or hard is it to get the OAuth app ready? | **Difficulty** tile (Easy → Very hard). The hardest checkpoint on the path sets it, using the rules on [/method](https://composiotakehomeassignment.vercel.app/method). |
| How much time and effort, including the approval wait? | **Your work** (minutes of hands-on time) and **Approval wait** (the provider's published wait, or "unknown" when no source gives a number), plus **Can I launch this week?** |
| Which requirements and nuances could affect setup? | **Blockers**, and the **Path to launch** steps with each gate marked: review, install or rate cap, terms, marketplace, security assessment, business verification. Traps get their own notes, such as GitHub's 8-hour tokens or Composio's two callback URLs. |
| What can an agent do, and where must I take over? | Every step is marked as yours or the agent's. Signing in, paying, agreeing to terms and pressing submit are always yours. The **Setup Agent** then does the agent's part in the real console. |

**A live agent** that writes a guide for any other app in eight steps. Each step is its own HTTP request, with progress saved in Redis, so a slow model call cannot take the run down:

| Step | What it does | Model? |
|---|---|---|
| resolve | Match the input against Composio's public toolkit list (auth schemes, managed app) | no |
| composio | Read the toolkit's docs page and, with a key, Composio's toolkit API | no |
| search | Tavily searches for the provider's docs and YouTube walkthroughs | no |
| pick | Choose the official domain: the site you typed, a link on Composio's page, or a result whose domain carries the app's name. Never guessed | no |
| read | Read up to six official pages (navigation stripped, OAuth passages kept); confirm videos with YouTube oEmbed | no |
| write | One Gemini call returns steps, scopes, claims with verbatim quotes, and the provider's OAuth endpoints | yes |
| check | Find every quote on the page it cites; keep an endpoint only if code finds the URL on an official page | no |
| compose | Validate, override actors (login, payment, submit are always yours), compute the headline, save | no |

## The OAuth Setup Agent (Chrome extension)

Reading a guide is half the job; the other half is clicking through the provider's console. The setup agent does that part with you. It is a Chrome side panel that:

1. gets a plan: the checked guide for the app, or a guide the live agent writes on the spot for an app outside the library;
2. asks once for what it can't know (app name, website, privacy policy and terms URLs, redirect URIs, support email, scopes, plus provider extras such as Meta's data-deletion URL);
3. reads each console page and fills it from your answers, one model call per page (`POST /api/assist`, Gemini → Groq → OpenRouter free tiers);
4. stops whenever a person has to act, and finishes with the client ID, a live check of the authorize URL and an exportable log.

Safety is enforced in code (`lib/setup-agent/guard.ts`), not by the prompt: no passwords, codes, CAPTCHAs, terms checkboxes, payment, or final create / register / submit / publish / delete buttons; secret fields are blanked in the browser before anything is sent; a value that isn't from your answers, the plan or the page waits for your OK.

Install: `npm run ext:build` (or download `/oauth-setup-agent.zip` from the site), then `chrome://extensions` → Developer mode → Load unpacked → the `oauth-setup-agent` folder. Code: `extension/` (panel, service worker, content script) and `lib/setup-agent/` (shared, tested logic).

## How the answers are kept honest

- **The headline is computed, not written.** Each guide is a list of steps with an actor and a gate (install cap, rate cap, review, terms, marketplace, security assessment, business verification). `lib/headline.ts` turns the steps of the chosen path into the difficulty, your work, the approval wait, the blockers and the launch answer. A guide cannot say "no approval" at the top and "ten weeks of review" below.
- **Every claim has a label:** Tested, Official (verbatim quote, matched by code), Checked (read from an API), Docs disagree (two quotes), Estimate (with a reason), Could not verify. A tile shows the weakest label behind it.
- **Library quotes are re-fetched and matched by a script** (`npm run verify:library`, results in `evidence/library-quote-check.csv`).
- **The agent's quotes are matched against the exact text it read.** A quote that is not there becomes "Could not verify", and a wait backed by such a quote becomes unknown.
- **Independent review.** A 135-agent review of the code and the guides confirmed 94 problems, which were fixed and re-checked. They included a server-side request forgery hole, a job-state race, cache poisoning through a typed domain, and wording that overstated the sources.

## What was tested and what is cited

| | Done |
|---|---|
| Library guides | Built from official pages; every official quote machine-matched. |
| Real setups | Two OAuth apps made with the setup agent on the developer's own accounts. **GitHub** (7 Dec 2026), from the library guide: the agent filled four fields, read the client ID, and the authorize-URL check passed (`evidence/setup-agent-github-2026-12-07.md`). **Asana** (8 Dec 2026), from a guide the live agent wrote on the site: the client ID, Composio redirect URI and scopes were accepted on Asana's consent screen (the demo video). No app has been taken through a provider's review. |
| Code examples | Composio calls checked against Composio's docs and type-checked against `@composio/core` 0.33.0 and `composio` 0.35.1. Provider OAuth code generated from each guide's quoted endpoints. Not run against live accounts. |
| Library labels | 275 Official claims (verbatim quotes), 34 Estimates (each with a reason), 31 Docs disagree (both quotes kept), 6 Could not verify. |
| Live agent | Run end to end with real keys (for example Miro: 5 steps, 12 claims, 10 quotes matched, about 3 minutes). Library: 565 official quotes re-fetched and matched. It survived a 503 and a timeout from Gemini by moving down the model chain. |

### What we learned, corrected, or could not verify

**Learned from the sources**
- **Composio documents two different callback URLs.** Each toolkit page says to register `…/api/v1/auth-apps/add`, while the white-labeling guide says `…/api/v3/toolkits/auth/callback`. Every affected guide shows both quotes and tells you to copy whatever your Composio dashboard shows.
- **Providers contradict themselves.** Google gives sensitive-scope review as "up to 10 days" on one page and "10 business days" on another. HubSpot's quickstart says only a Super Admin can install an app, while its OAuth page also allows Marketplace Access users. Meta's rate-tier page says you reach the Full tier by clicking +Upgrade, and on the same page that your tier depends on App Review. Where pages disagree, the guide uses the larger wait.
- **New GitHub OAuth apps get 8-hour expiring tokens by default.** Composio's GitHub steps don't mention it.

**Learned from real setups**
- **GitHub and Asana both accepted Composio's v3 callback as a registered redirect.** We checked this on each provider's authorize screen. We never completed a Composio connection, so whether Composio's flow works end to end with that URL is still untested.
- **The Asana run caught the agent's mistakes, and the person corrected them.** It ticked the wrong scope checkboxes, because Asana labels every box just "Read" or "Write". It also proposed the guide's v1 callback over the person's v3 one. Both are on the fix list.
- **Runs could hang on a silent page.** We fixed this in 0.2.8, which adds time limits and lets a run resume after a restart.

**Corrected along the way:** an independent multi-agent review found 94 problems in the code and the guides, all fixed and re-checked. They included a server-side request forgery hole, a job-state race, cache poisoning through a typed domain, and wording that overstated what a source said.

**Could not verify** (labelled as such in the guides)
- Production review time for Dropbox. No official page gives one.
- Whether Composio refreshes GitHub's 8-hour tokens.
- Which permissions Composio's managed Meta app has, including whether it has Advanced Access to `ads_read`.
- Whether Composio's managed Dropbox app has production status.

## Run it locally

Requires Node 20.9 or newer (the Composio TypeScript SDK in the examples needs 22.22.3 or newer, the site itself does not).

```bash
npm install
cp .env.example .env.local   # fill in what you have
npm run dev                  # http://localhost:3000
```

The library works with no keys. Live generation needs `GEMINI_API_KEY` and `TAVILY_API_KEY`; on Vercel it also needs a Redis store because each step runs in its own request.

| Variable | Needed for |
|---|---|
| `GEMINI_API_KEY` | Writing live guides and the setup agent's page decisions (Google AI Studio, free tier) |
| `GROQ_API_KEY`, `OPENROUTER_API_KEY` | Fallbacks when Gemini's free quota is used up (optional; `GROQ_MODELS` / `OPENROUTER_MODELS` override the models) |
| `TAVILY_API_KEY` | Finding the provider's docs and videos |
| `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`, or `KV_REST_API_URL` + `KV_REST_API_TOKEN`, or `REDIS_URL` | Saving runs and generated guides on Vercel (Upstash, Vercel's Redis integration, or any Redis server) |
| `JINA_API_KEY` | Reading pages beyond about 20 a minute |
| `COMPOSIO_API_KEY` | Composio's toolkit API (managed schemes, auth-config fields) |
| `GEMINI_MODELS`, `GEN_DAILY_BUDGET`, `GEN_IP_LIMIT` | Model fallback order, model calls per Pacific day, live runs per network per 10 minutes |

Checks:

```bash
npm test                          # headline rules, quote matcher, agent steps, code generators, every library guide
npm run typecheck
npm run check:guide -- outlook    # what a library guide computes to, path by path
npm run verify:library            # re-fetch every official quote and match it
npm run agent -- "Miro"           # run the live agent from the terminal
npm run ext:build                 # build the setup extension into extension/dist and public/oauth-setup-agent.zip
```

## Key decisions

- **Few apps, chosen by failure mode.** Breadth is the agent's job; the library is the reference it can be audited against.
- **Difficulty depends on who connects and what the agent does.** Gmail is Easy for an internal app and Very hard for reading customers' mail. One rating per app would be wrong for most readers.
- **Provider first.** The guide and the code stand on the provider's own OAuth app; a managed app (Composio's) is presented as the way to launch while yours is in review, with what switching costs.
- **One model call per guide.** Search, domain choice, reading and checking are code, so the model cannot pick an unofficial source, invent an endpoint or pass off an unquoted claim.

## Limitations

- Only GitHub and Asana have been set up for real, and no app has been through a provider's review, so review times are what providers publish, not measurements.
- The Asana run showed where the setup agent still slips: checkboxes labelled only "Read" / "Write" (it ticked the wrong scopes; the person caught it), single-page apps that change page without waking it, and a guide's redirect URI winning over the person's own.
- The live agent reads at most six pages; providers that spread OAuth rules widely get thinner guides, and the banner says how many quotes matched.
- Gemini's free tier is shared by every visitor; when the daily budget is used, live runs stop and the library still works.
- Whether Composio's managed app covers a path's scopes is rarely documented, so most paths say "Maybe, on Composio's managed app: test it".
- Guides written for a specific task are kept at their own link and not offered to other visitors.

Time spent: about 8 hours.
