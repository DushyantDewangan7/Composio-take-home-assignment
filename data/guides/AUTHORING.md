# How library guides are written

Each file in this folder is one hand-checked guide: `data/guides/<id>.ts`, a default export that `satisfies GuideInput` (see `lib/guide-schema.ts`, which documents every field). The site renders it; `lib/headline.ts` computes the four tiles and the "Can I launch this week?" answer from the steps, so **never write those numbers anywhere except in step `wait` / `effortMinutes` fields**.

## Sources and quotes
- Only official sources: the provider's own developer docs, help center, changelog, terms, and Composio's docs (`docs.composio.dev`). Never third-party blogs, tutorials or other people's guide sites.
- Every `official` claim carries at least one source with a **verbatim quote** (contiguous text, at most ~300 characters) copied from the page text produced by the same reader the app uses:
  `curl -s "https://r.jina.ai/<url>"` (fallback: `curl -sL "<url>"`). Never take quotes from a summarising tool: they are paraphrased and will fail the check.
- Run `npm run verify:library -- <id>` before finishing. Every quote must match. A claim you cannot quote becomes `could-not-verify` (and goes in `couldNotVerify`), or is dropped.
- `docs-disagree` claims need two quoted sources (two official pages that say different things). When two waits disagree, the step uses the larger bound.
- `estimate` claims need an `estimateReason`. All effort minutes are estimates unless timed by hand. Review waits are never estimates: if no official page gives a number, set `wait.known = false`.
- `tested` is only for things the site owner did themselves, with an evidence file. Do not create tested claims; leave `handsOn` at `{ status: "not-run" }`.
- Every page an official claim cites should also be listed in `docs` (title, publisher, one-sentence summary). The guide page shows each doc with the claims that cite it as its bullet points, and links to the original.

## Shape
- 2–4 `useCases`. Each lists its scopes (each scope names the agent action that needs it), `managedCovers` (Composio's managed app: yes / no / unknown, with claim ids; default `unknown` unless a source settles it), its ordered `stepIds`, and `keywords` a developer might type when describing their agent's task.
- Steps: concrete. `substeps` use the exact menu names from the current docs; `links` go to the exact page. Set `actor` honestly: login, 2FA, secrets, legal terms, business documents, payment, recording screencasts and pressing Submit are `you`; drafting text an agent can do is `agent-drafts-you-submit` (give an `agentPrompt`); waiting on the provider is `provider`.
- Every step whose `gate` is not `none` needs `ifBlocked` entries (symptom, cause, fix), each backed by claim ids or an `estimateReason`.
- `composio`: from `https://docs.composio.dev/toolkits/<slug>.md` and `https://docs.composio.dev/toolkits/managed-auth.md`: auth schemes, whether a managed app exists, the redirect URI exactly as that page prints it, the fields you paste.
- Always tell the reader to copy the redirect URI from their own Composio auth config and to set `oauth_redirect_uri` to the same value: Composio's docs show both `/api/v1/auth-apps/add` and `/api/v3/toolkits/auth/callback`.
- `gotchas`: places where the docs are wrong, out of date or disagree. These are some of the most useful lines in a guide.
- `videos`: up to 2 YouTube walkthroughs, found by web search and confirmed with
  `curl -s "https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<id>&format=json"` (must return JSON; copy `title` and `author_name` exactly). Prefer the provider's own channel; `official: true` only for the provider's or Composio's channel. Say in `note` what it shows and what has changed since. Never invent an id. An empty list is fine.
- Plain words, short sentences, written for a developer who has never done this before. No marketing.

## The provider's own OAuth flow (`oauth` block)
Guides are provider-first: the page shows the raw OAuth 2.0 authorization-code flow in TypeScript, Python and cURL, built from the guide's `oauth` block, before the Composio option. Every library guide needs one:
- `authorizeUrl` and `tokenUrl` exactly as the provider documents them. Back both with a claim that quotes them, listed in `oauth.claimIds`.
- `scopeParam` (`scope` unless the docs say otherwise; Slack user scopes use `user_scope`) and `scopeSeparator` (`space` or `comma`, as documented).
- `extraAuthorizeParams`: only documented parameters a developer needs, for example offline access for refresh tokens or choosing the account.
- `clientAuth` (`body` or `basic`), `tokenRequest` (`form`, `json` or `query`), `refresh` (`yes`, `no`, `optional`), `pkce` (`required`, `supported`, `no`): only what the docs say; `unknown` when they are silent.
- `firstCall`: a cheap read-only "who am I" or account endpoint from the provider's API docs, with what it returns.
- `notes`: short facts a developer gets wrong in the raw flow (token lifetimes, rotating refresh tokens, tenant or instance in the URL), each backed by a claim.
- Scope names in `useCases[].scopes` go straight into the generated code, so they must be the provider's exact scope strings.
Read the result at http://localhost:3100/g/<id>#code (the dev server is usually running).

## Check before you finish
```
npm run check:guide -- <id>      # schema, dangling ids, missing help, and the headline each use case produces
npm run verify:library -- <id>   # every quote fetched and matched
```
Both must pass, and each use case's difficulty must be the expected one for the right reason (the gate that drives it).
