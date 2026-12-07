# OAuth Launch Check

A developer building an AI agent wants their users to connect an app. Before launch they may need their own OAuth app with the provider, and that app may need review. This site answers the questions they actually have, per app, per audience and per task:

- **Can I launch this week?** If not, what do I start today?
- **How hard is it, how much of my time, how long is the wait, what can block me?**
- **What can an agent do, and where do I take over?**
- **What does the code look like?** The provider's own OAuth flow first, and the same connection through Composio's managed or bring-your-own app.

Live site: `[fill in after deploy]` · Two-minute walkthrough: `[fill in]`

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
| Library guides | Built from official pages; every official quote machine-matched. Not set up by hand yet: `[fill in your hands-on results, e.g. the Meta Ads Advanced Access history]` |
| Code examples | Composio calls checked against Composio's docs and type-checked against `@composio/core` 0.33.0 and `composio` 0.35.1. Provider OAuth code generated from each guide's quoted endpoints. Not run against live accounts. |
| Live agent | Run end to end with real keys (for example Miro: 5 steps, 12 claims, 10 quotes matched, about 3 minutes). Library: 565 official quotes re-fetched and matched. It survived a 503 and a timeout from Gemini by moving down the model chain. |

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

- Library guides have not been set up by hand yet; review times are what providers publish, not measurements.
- The live agent reads at most six pages; providers that spread OAuth rules widely get thinner guides, and the banner says how many quotes matched.
- Gemini's free tier is shared by every visitor; when the daily budget is used, live runs stop and the library still works.
- Whether Composio's managed app covers a path's scopes is rarely documented, so most paths say "Maybe, on Composio's managed app: test it".
- Guides written for a specific task are kept at their own link and not offered to other visitors.

Time spent: `[fill in]`
