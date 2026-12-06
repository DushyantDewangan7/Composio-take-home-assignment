# OAuth Launch Check

A developer building an agent on Composio asks one question before choosing between Composio's managed OAuth app and their own: **can I launch this week, and if not, what do I start today?** This site answers it per app, per audience, per task, with the official page behind every claim.

- **Library:** six guides checked against the official docs (Meta Ads, Gmail, GitHub, Notion, Slack, HubSpot). They were picked to cover the main ways a launch gets held up: business verification and app review (Meta), scope tiers and a security assessment (Gmail), a rate cap and a marketplace gate (Slack), an install cap (HubSpot), and no gate at all (GitHub, Notion).
- **Live agent:** type any other app or its website and an agent writes a guide in the same format, with every quote checked by code.

Live site: `[fill in after deploy]` · Two-minute walkthrough: `[fill in]`

## Try it in two minutes

1. Open the site and type **Meta Ads**, pick **My customers**, and type a task such as "read my clients' ad spend". You land on the client path: business verification with no official timeline, then App Review.
2. Switch the path to **Report on ad accounts I own**. Difficulty drops from Very hard to Medium, and the reason changes from business verification to the Limited tier's rate cap. Nothing at the top is hand-written: it is computed from the steps below it.
3. Scroll to **What the official docs say**: every fact is grouped under the page it came from, with the exact words and a link that opens the original at the quoted passage.
4. Go back and type an app outside the library (for example **Miro** or **Zoom**) to watch the agent work step by step.

## How it works

**Headline from code, not from a model.** Each guide is a list of steps; each step says who does it (you, an agent, an agent drafts and you submit, or the provider) and what can hold you up (none, install cap, rate cap, review, terms, marketplace gate, security assessment, business verification). `lib/headline.ts` turns the steps of the chosen path into the four tiles (difficulty, your work, approval wait, blockers) and the launch answer. A guide cannot say "no approval" at the top and "ten weeks of review" further down, and unit tests hold that.

**Evidence labels.** Every claim is Tested, Official (quoted, quote matched by code), Checked (read from an API), Docs disagree (two quotes), Estimate (with a reason) or Could not verify. A tile shows the weakest label among the claims it was computed from.

**The live agent** runs eight steps, each its own HTTP request, with progress saved in Redis:

| Step | What it does | Model? |
|---|---|---|
| resolve | Match the input against Composio's public toolkit table (auth schemes, managed app) | no |
| composio | Read the toolkit's docs page (redirect URI, setup FAQ) and, with a key, Composio's toolkit API | no |
| search | Three Tavily searches, plus one for YouTube walkthroughs | no |
| pick | Choose the official docs domain: the site you typed, a link on Composio's page, or a result whose domain carries the app's name. Never guessed | no |
| read | Read up to six official pages with Jina Reader, keep the OAuth-related passages; confirm videos with YouTube oEmbed | no |
| write | One Gemini call returns structured JSON: two paths (team, customers), steps, scopes, claims with verbatim quotes | **yes** |
| check | Find every quote on the page it cites; a miss becomes Could not verify, and a wait backed by a missed quote becomes unknown | no |
| compose | Validate, apply actor overrides (login, payment, submit are always yours), compute the headline, save | no |

A slow or rate-limited model call costs one request, not the run: on a 429, a 503 or a timeout the step records why, waits, and moves down the model chain. After three failed attempts you still get a partial guide built without AI from Composio's facts and the official pages found. Every error message names the step, the real cause and what to do next.

## Key decisions

- **Six apps, chosen by failure mode, not by popularity.** Breadth is the live agent's job; the library is the reference it is audited against (the HubSpot library guide was written by hand so the agent's HubSpot output can be scored claim by claim).
- **Difficulty depends on who connects and what the agent does.** Gmail is Easy for an internal app, Medium in Testing mode, Hard with `gmail.send` and Very hard with `gmail.readonly`. One rating per app would be wrong for most readers.
- **Only one model call per guide.** Search, domain choice, reading and checking are code, so the model cannot pick an unofficial source or pass off an unquoted claim.
- **Honest about Composio's own docs.** Composio's pages print two different redirect URIs (`/api/v1/auth-apps/add` and `/api/v3/toolkits/auth/callback`); every guide tells the reader to copy the one their own auth config shows.

## What was tested by hand and what is cited

| App | Set up by hand | From the docs |
|---|---|---|
| Meta Ads | `[fill in: your Advanced Access history, and the Development-mode test app connected through Composio]` | Business verification, review times, rate tiers, token lifetimes |
| Gmail | `[fill in]` | Verification times, the security assessment, the 100-user cap |
| GitHub | `[fill in]` | GitHub Apps, Marketplace |
| Notion | `[fill in]` | Marketplace listing |
| Slack | Not tested | Everything |
| HubSpot | Not tested | Everything |

Guides start as "Checked against the official docs". A guide becomes "Set up by hand" only with dated evidence in `evidence/`.

## Run it locally

Requires Node 20.9 or newer.

```bash
npm install
cp .env.example .env.local   # fill in the keys you have
npm run dev                  # http://localhost:3000
```

The library works with no keys. Live generation needs at least `GEMINI_API_KEY` and `TAVILY_API_KEY`; on Vercel it also needs Upstash Redis, because each step runs in its own request.

| Variable | Needed for | Where to get it |
|---|---|---|
| `GEMINI_API_KEY` | Writing live guides | Google AI Studio (free tier) |
| `TAVILY_API_KEY` | Finding the provider's docs and videos | tavily.com (1,000 free credits a month) |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` (or `KV_REST_API_URL`, `KV_REST_API_TOKEN`) | Saving runs and generated guides on Vercel | Upstash, or the Vercel Marketplace integration |
| `JINA_API_KEY` | Reading pages beyond ~20 a minute | jina.ai/reader (free) |
| `COMPOSIO_API_KEY` | Composio's toolkit API (managed schemes, auth-config fields) | Composio dashboard |
| `GEMINI_MODELS`, `GEN_DAILY_BUDGET`, `GEN_IP_LIMIT` | Tuning: model fallback order, model calls per Pacific day, live runs per network per 10 minutes | Optional |

Checks:

```bash
npm test                         # headline rules, quote matcher, agent steps, every library guide
npm run typecheck
npm run check:guide -- gmail     # what a library guide computes to, path by path
npm run verify:library           # re-fetch every official quote and match it (writes evidence/library-quote-check.csv)
npm run agent -- "Miro"          # run the live agent from the terminal
```

## Limitations

- The live agent reads at most six pages; providers that spread OAuth rules over many pages get thinner guides, and the banner says how many quotes matched.
- Gemini's free tier is shared by every visitor: when the daily budget is used up, live runs stop and the library still works.
- Review times are what the providers publish, not measurements, except where a guide shows dated hands-on evidence.
- Whether Composio's managed app covers a path's scopes is rarely documented, so most paths say "Maybe, on Composio's managed app: test it" instead of guessing.
- No accounts, no saved history per user.

Time spent: `[fill in]`
