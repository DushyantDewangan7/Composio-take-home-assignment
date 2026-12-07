# Setup Agent (Chrome extension) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A Chrome side-panel agent that asks the developer for the details an OAuth app needs, then fills them into any provider's developer console, stops for every human-only action, and ends with a captured client ID, a live redirect-URI check and an exportable log.

**Architecture:** Pure, tested logic lives in `lib/setup-agent/` (types, guard, intake, plan, prompt, verify) and is shared by the Next.js site and the extension. The site gains three CORS-enabled routes: guide JSON, the existing jobs routes, and `POST /api/assist`, which builds the decide-prompt server-side and runs it down a Gemini → Groq → OpenRouter chain. The extension (`extension/`, MV3, esbuild, React panel) observes the page in a content script, asks `/api/assist` what to do, passes every proposed action through the code guard, acts, and re-reads.

**Tech Stack:** TypeScript, Next.js 16 route handlers, zod 4, React 19, esbuild, Chrome MV3 (side panel, service worker, content scripts, `chrome.storage`), Vitest (+ happy-dom for DOM tests).

**Spec:** `docs/superpowers/specs/2026-12-07-setup-agent-extension-design.md`

## Global Constraints

- Never send passwords, client secrets, tokens, API keys or one-time codes to a model or to our server: redaction happens in the browser before any request.
- The agent never types passwords/codes, never solves CAPTCHAs, never ticks terms/policy agreements, never clicks final create / submit-for-review / publish / delete / pay / upgrade / verify. Code enforces this (guard), not the prompt.
- Never invent a value: every filled value comes from the intake profile, the plan, or the page; anything else is shown to the person for approval, and a field nobody answered becomes an `ask`.
- Snapshot cap: 12 000 characters.
- Model chain default: `gemini-3.5-flash`, `gemini-3.5-flash-lite`, then Groq, then OpenRouter free models (only providers whose key is set). Env: `GEMINI_MODELS`, `GROQ_API_KEY` + `GROQ_MODELS`, `OPENROUTER_API_KEY` + `OPENROUTER_MODELS`.
- Default site URL in the extension: `https://composiotakehomeassignment.vercel.app`, editable in settings (e.g. `http://localhost:3000`).
- Chrome only, Manifest V3, distributed as a load-unpacked zip at `public/oauth-setup-agent.zip`.
- Host access is requested per provider origin at run time (`optional_host_permissions: ["https://*/*"]`), never granted up front.
- First-run notice copy (exact): "While a run is active, this agent reads the developer-console pages you open and sends a cleaned copy to an AI model (Google Gemini, Groq or OpenRouter free tiers, which may use prompts to improve their products). It never sends passwords, secrets, tokens or codes, and it never signs in, accepts terms, presses final create/submit/publish buttons or pays: those stay with you."
- UI copy is plain English, matches the site's look (ink/paper palette, go/wait/stop colours only for meaning, lucide icons).

## Review Focus

- A React/Angular-controlled field that ignores a plain `value =` assignment: the agent must re-read, report "didn't stick", retry once with the native setter + events, then hand over. (Test in Task 4.)
- A page that navigates or re-renders mid-run (SPA route change or full reload): the run must resume from `chrome.storage.session` on the new page, not restart. (Test in Task 8.)
- A model answer naming an element id that isn't in the snapshot, or a value from nowhere: drop the action / mark it `model`-sourced and require confirmation. (Tests in Tasks 3 and 6.)
- Every model provider out of quota at once: `/api/assist` answers 503 with a readable message and a retry time, and the panel shows it instead of spinning. (Test in Task 6.)
- A final-action button whose label isn't on the blocked list (another language, "Save & continue", an icon-only button): any click that isn't proven harmless must be `confirm`, never `auto`. (Test in Task 3.)

---

## File Structure

```
lib/llm.ts                         model providers + chain (replaces direct Gemini use; lib/gemini.ts keeps GeminiResult type)
lib/cors.ts                        CORS headers + OPTIONS helper for extension calls
lib/setup-agent/types.ts           ElementInfo, Snapshot, Action, Decision, Profile, IntakeField, PlanStep, RunLogEntry
lib/setup-agent/guard.ts           classifyAction, detectHandover
lib/setup-agent/intake.ts          intakeFields, missingFields
lib/setup-agent/plan.ts            planFromGuide, fallbackPlan
lib/setup-agent/prompt.ts          DECIDE_SYSTEM, buildDecidePrompt, parseDecision, valueSource
lib/setup-agent/verify.ts          buildAuthorizeUrl, classifyAuthorizeResult
lib/setup-agent/log.ts             logToMarkdown
app/api/guides/[id]/route.ts       GET guide JSON (library or generated)
app/api/assist/route.ts            POST decide → Decision
app/api/jobs/route.ts, [id]/route.ts, [id]/advance/route.ts   add CORS
app/setup-agent/page.tsx           install + what it does / never does
components/SetupAgentBox.tsx       "Set this up with the agent" box on guide pages
extension/manifest.json
extension/build.mjs                esbuild → extension/dist, zip → public/oauth-setup-agent.zip
extension/src/content/snapshot.ts  takeSnapshot(document)
extension/src/content/act.ts       applyAction(document, action)
extension/src/content/index.ts     message bridge
extension/src/background/run.ts    pure run-state reducer
extension/src/background/index.ts  service worker: storage, site API, loop driver
extension/src/background/api.ts    site client
extension/src/panel/*.tsx          Start, Intake, Plan, StepCard, Handover, Finish, Settings, Notice
tests/...                          one test file per lib/extension module
```

---

### Task 1: Model chain with Groq and OpenRouter fallback

**Files:**
- Create: `lib/llm.ts`
- Modify: `lib/agent/runner.ts` (the `write` step: replace the `GEMINI_API_KEY` check and `generateJson` import), `app/api/health/route.ts` (report providers), `.env.example` (document `GROQ_API_KEY`, `GROQ_MODELS`, `OPENROUTER_API_KEY`, `OPENROUTER_MODELS`)
- Test: `tests/llm.test.ts`

**Interfaces:**
- Produces: `type ModelRef = string` written `provider:model` (`gemini:gemini-3.5-flash`, `groq:<id>`, `openrouter:<id>`; a bare name means gemini). `modelChain(): ModelRef[]` — `GEMINI_MODELS` entries, then `GROQ_MODELS` (default `llama-3.3-70b-versatile`) if `GROQ_API_KEY`, then `OPENROUTER_MODELS` (default `meta-llama/llama-3.3-70b-instruct:free`) if `OPENROUTER_API_KEY`; skip gemini entries when `GEMINI_API_KEY` is unset. `hasAnyModelKey(): boolean`. `generateJson(args: { model: ModelRef; system: string; prompt: string; timeoutMs: number }): Promise<GeminiResult>` — same result type as today. Before relying on the two defaults, check them against `https://api.groq.com/openai/v1/models` and `https://openrouter.ai/api/v1/models` and pick current free JSON-capable models.

- [ ] **Step 1: Write the failing tests** (mock `global.fetch`)
  - `modelChain` with only `GEMINI_API_KEY` + `GEMINI_MODELS="a,b"` → `["gemini:a","gemini:b"]`; with all three keys and no model env → gemini defaults, then `groq:llama-3.3-70b-versatile`, then `openrouter:meta-llama/llama-3.3-70b-instruct:free`.
  - `generateJson({model:"groq:x"})` POSTs to `https://api.groq.com/openai/v1/chat/completions` with `Authorization: Bearer <key>`, `response_format: {type:"json_object"}`, system+user messages; a 200 with `choices[0].message.content` → `{ok:true,text}`; 429 → `{ok:false,kind:"rate"}`; 503 → `"overloaded"`; abort → `"timeout"`.
  - `generateJson({model:"openrouter:y"})` POSTs to `https://openrouter.ai/api/v1/chat/completions` with the same body shape plus headers `HTTP-Referer` (site URL) and `X-Title: OAuth Launch Check`.
  - `generateJson({model:"gemini-3.5-flash"})` still hits the Gemini endpoint (existing behaviour).
- [ ] **Step 2: Run** `npx vitest run tests/llm.test.ts` — expect FAIL (module missing).
- [ ] **Step 3: Implement `lib/llm.ts`**: move the Gemini call from `lib/gemini.ts` into a `gemini` branch (keep `lib/gemini.ts` re-exporting for old imports), add one OpenAI-compatible function for groq/openrouter. In `runner.ts` `write`, replace `process.env.GEMINI_API_KEY` with `hasAnyModelKey()`; the existing thin-answer / next-model logic stays and now walks into Groq/OpenRouter.
- [ ] **Step 4: Run** `npx vitest run` — all tests pass (existing agent tests included), `npx tsc --noEmit` clean.
- [ ] **Step 5: Commit** `feat: fall back to Groq and OpenRouter when Gemini quota runs out`

---

### Task 2: Guide JSON route and CORS for the extension

**Files:**
- Create: `lib/cors.ts`, `app/api/guides/[id]/route.ts`
- Modify: `app/api/jobs/route.ts`, `app/api/jobs/[id]/route.ts`, `app/api/jobs/[id]/advance/route.ts` (wrap responses, add `OPTIONS`)
- Test: `tests/guides-route.test.ts`

**Interfaces:**
- Produces: `corsHeaders(origin: string | null): Record<string,string>` — allows `chrome-extension://*` origins and the site's own origin, methods `GET,POST,OPTIONS`, header `Content-Type`. `withCors(res: Response, req: Request): Response`. `preflight(req: Request): Response` (204).
- `GET /api/guides/[id]` → `200 { guide: Guide }` (library via `getLibraryGuide`, else `loadGeneratedGuide`), `404 { error }`.

- [ ] **Step 1: Failing tests:** calling the route handler with `id="github"` returns 200 and `guide.app.name === "GitHub"`; `id="nope"` → 404; a request with `Origin: chrome-extension://abc` gets `Access-Control-Allow-Origin: chrome-extension://abc`; `Origin: https://evil.example` gets no allow-origin header; `OPTIONS` → 204.
- [ ] **Step 2: Run** `npx vitest run tests/guides-route.test.ts` — FAIL.
- [ ] **Step 3: Implement** the helpers and route; wrap the three jobs routes.
- [ ] **Step 4: Run** full suite + typecheck — PASS.
- [ ] **Step 5: Commit** `feat: guide JSON route and CORS for the setup extension`

---

### Task 3: Core types, the guard and the hand-over detector

**Files:**
- Create: `lib/setup-agent/types.ts`, `lib/setup-agent/guard.ts`
- Test: `tests/setup-guard.test.ts`

**Interfaces:**
- Produces (types.ts, zod schemas + inferred types):
  - `ElementInfo { id: string; tag: string; type: string; role: string; label: string; nearText: string; required: boolean; value: string; options: string[]; secret: boolean; disabled: boolean }`
  - `Snapshot { url: string; origin: string; title: string; headings: string[]; text: string; elements: ElementInfo[]; frames: string[]; signals: { password: boolean; captcha: boolean; otp: boolean; payment: boolean; signIn: boolean } }`
  - `Action = { kind: "fill"|"select"|"check"|"addListItem"|"click"; id: string; value?: string; reason: string }`
  - `Decision { message: string; actions: Action[]; ask: { field: string; label: string; why: string }[]; handoff: { reason: string } | null; stepDone: boolean; clientId: string | null }` (`clientId` = the client ID if it is visible on the page; it is not a secret)
  - `Risk = "auto" | "confirm" | "blocked"`
- `classifyAction(a: Action, snap: Snapshot, opts: { providerOrigin: string; autoFill: boolean }): { risk: Risk; reason: string }`
- `detectHandover(snap: Snapshot): { reason: string } | null`

- [ ] **Step 1: Failing tests** (build snapshots inline):
  - fill on a normal text field, `autoFill:true` → `auto`; `autoFill:false` → `confirm`.
  - any action on an element with `secret:true` or `type:"password"` → `blocked`.
  - click on a button labelled "Create", "Submit for review", "Publish", "Delete app", "I agree", "Accept", "Pay", "Upgrade", "Verify" (case-insensitive, also in `nearText`) → `blocked`.
  - `check` on a checkbox whose label/nearText mentions "terms", "policy", "agree" → `blocked`.
  - click on "Next" or a tab → `confirm` (never `auto`, even with `autoFill:true`).
  - click on an icon-only button (empty label) or a label in another language ("Erstellen") → `confirm`.
  - action whose `id` isn't in `snap.elements` → `blocked` with reason "element not on the page".
  - `snap.origin !== providerOrigin` → `blocked`.
  - `detectHandover`: each of `signals.password/captcha/otp/payment/signIn` true → reason naming it ("Sign in to continue", "Solve the CAPTCHA", "Enter the one-time code", "Enter payment details"); none → null.
- [ ] **Step 2: Run** — FAIL.
- [ ] **Step 3: Implement.** Blocked-word list lives in one exported `BLOCKED_CLICK_WORDS` array; matching is on whole words.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: setup agent guard and hand-over rules`

---

### Task 4: Page snapshot, redaction and filling (content-script modules)

**Files:**
- Create: `extension/src/content/snapshot.ts`, `extension/src/content/act.ts`
- Modify: `package.json` (devDeps `happy-dom`, `@types/chrome`, `esbuild`)
- Test: `tests/setup-snapshot.test.ts`, `tests/setup-act.test.ts` (both start with `// @vitest-environment happy-dom`); `vitest.config.mts` unchanged (per-file environment).

**Interfaces:**
- Consumes: `Snapshot`, `ElementInfo`, `Action` (Task 3).
- Produces: `takeSnapshot(doc: Document, maxChars = 12000): Snapshot` — assigns `data-sa-id` (`e1`, `e2`, …) to visible inputs, textareas, selects, buttons, links-as-buttons, `[role=button|checkbox|radio|combobox|tab]`; label from `<label for>`, `aria-label`, `aria-labelledby`, placeholder, or nearest preceding text; `secret` true for `type=password` or label/name/id matching `/secret|token|api[-_ ]?key|password|passcode|otp|one[- ]time/i`; secret values → `"[redacted]"`; `signals` set from DOM (password input visible; iframe src matching `recaptcha|hcaptcha|turnstile|captcha`; otp wording; card-number fields; URL/headings matching sign-in). Text excerpt trimmed so the JSON fits `maxChars`.
- `applyAction(doc: Document, a: Action): { ok: boolean; detail: string }` — finds `[data-sa-id=…]`; fill uses the native value setter from the element prototype then dispatches `input`, `change`, `blur`; re-reads and returns `ok:false, detail:"didn't stick"` if the value differs; `addListItem` fills the last empty input in the same list container, else clicks a sibling "Add" button then fills; `select` matches option text or value; `check` sets checked + click event; `click` calls `.click()`.

- [ ] **Step 1: Failing tests** (`setup-snapshot`): a form with `<input name="client_secret" value="abc">` → element `secret:true`, `value:"[redacted]"`, and the string `abc` appears nowhere in `JSON.stringify(snapshot)`; `<input type=password>` → `signals.password` true; an `<iframe src="https://www.google.com/recaptcha/api2/anchor">` → `signals.captcha`; labels resolved from `for=`, `aria-label` and placeholder; a page with 20 000 characters of text → `JSON.stringify(snap).length <= 12000`.
- [ ] **Step 2: Failing tests** (`setup-act`): fill sets value and an `input` listener fires; an input whose `value` setter is overridden to ignore writes returns `{ok:false, detail:"didn't stick"}`; select by option text; unknown id → `{ok:false}`.
- [ ] **Step 3: Run** both — FAIL.
- [ ] **Step 4: Implement** both modules.
- [ ] **Step 5: Run** — PASS; full suite + typecheck clean.
- [ ] **Step 6: Commit** `feat: page snapshot with redaction, and form filling`

---

### Task 5: Intake fields and the plan

**Files:**
- Create: `lib/setup-agent/intake.ts`, `lib/setup-agent/plan.ts`
- Test: `tests/setup-intake-plan.test.ts`

**Interfaces:**
- Produces: `IntakeField { key: string; label: string; hint: string; kind: "text"|"url"|"email"|"list"; required: boolean }`; `Profile = Record<string, string | string[]>`.
- `intakeFields(guide: Guide | null, ucId?: string): IntakeField[]` — always: `appName`, `company`, `website` (url), `description`, `privacyPolicyUrl` (url), `termsUrl` (url), `redirectUris` (list; hint names the Composio callback `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the default if they use Composio), `supportEmail` (email), `logoUrl` (url, optional), `scopes` (list, pre-filled from the path). Plus extras when the guide's step text mentions them: "data deletion" → `dataDeletionUrl`; "authorized domain" → `authorizedDomains` (list); "homepage" → reuse `website`; "bot" and "user" scopes (Slack) → `botScopes` + `userScopes`.
- `missingFields(fields: IntakeField[], p: Profile): IntakeField[]` (required and empty).
- `PlanStep { id: string; title: string; who: "agent"|"you"|"provider"; detail: string; substeps: string[]; links: string[]; gate: string }`
- `planFromGuide(guide: Guide, ucId?: string): { useCaseId: string; steps: PlanStep[]; scopes: string[] }` — the path's steps in order; `agent`/`agent-drafts-you-submit`→`agent`, `you`→`you`, `provider`→`provider`.
- `fallbackPlan(appName: string): PlanStep[]` — three generic steps: open the developer console and create an app / OAuth client; fill name, URLs, redirect URIs and scopes; find and copy the client ID.

- [ ] **Step 1: Failing tests:** `intakeFields(getLibraryGuide("meta-ads"))` includes `dataDeletionUrl`; `intakeFields(getLibraryGuide("slack"))` includes `botScopes`; `intakeFields(null)` has exactly the 10 base keys; scopes field pre-filled hint lists the path's scope names for `gmail` `read-for-customers`; `missingFields` ignores optional `logoUrl`; `planFromGuide(github)` returns the default use case's step titles in order with `who` mapped; `fallbackPlan("Miro")` has 3 steps mentioning "Miro".
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: setup agent intake fields and plan from guides`

---

### Task 6: The decide prompt and `POST /api/assist`

**Files:**
- Create: `lib/setup-agent/prompt.ts`, `app/api/assist/route.ts`
- Test: `tests/setup-assist.test.ts`

**Interfaces:**
- Consumes: Task 1 `generateJson`, `modelChain`; Task 2 `withCors`, `preflight`; Task 3 types; Task 5 `Profile`, `PlanStep`; `checkIpLimit` from `lib/budget.ts`.
- Produces: `DECIDE_SYSTEM: string` (role, the never-do list, "only use values from PROFILE, PLAN or PAGE; if a field needs a value you don't have, put it in `ask`", "return JSON matching the schema", "prefer filling every field on this page in one answer"). `buildDecidePrompt(input: DecideInput): string` where `DecideInput { app: string; step: PlanStep | null; profile: Profile; snapshot: Snapshot; done: string[] }`. `parseDecision(text: string, snap: Snapshot): Decision` — zod-validates, drops actions whose id isn't in `snap.elements`, sets `clientId` to null unless that exact string appears in the snapshot, never throws (bad JSON → `{message:"…", actions:[], ask:[], handoff:{reason:"The model's answer couldn't be read; try again."}, stepDone:false, clientId:null}`). `valueSource(value: string, profile: Profile, step: PlanStep | null, snap: Snapshot): "profile"|"plan"|"page"|"model"`.
- `POST /api/assist` body `{ kind: "decide", input: DecideInput }` (zod, snapshot ≤ 12 000 chars when stringified, profile values ≤ 2 000 chars) → `200 { decision: Decision; model: string }`; per-network limit 60 calls / 10 min → 429 `{ error }`; every provider failing → `503 { error: "All free model quotas are used up right now. Try again in about N minutes.", retryInSec }`. Walks `modelChain()` within the request (timeout 25 s per model, at most 3 models). Stores nothing.

- [ ] **Step 1: Failing tests** (stub `generateJson` via `vi.mock("@/lib/llm")`): valid model JSON → 200 with decision; model returns an action for id `e99` not in the snapshot → dropped; a `clientId` not present in the page text → null; first model 429 then second ok → 200 with `model` = second; all three fail → 503 with `retryInSec`; body with a 20 000-char snapshot → 400; `buildDecidePrompt` output contains the profile's `privacyPolicyUrl` and never contains `"[redacted]"` values replaced back; `valueSource("https://acme.dev/privacy", {privacyPolicyUrl:"https://acme.dev/privacy"}, …)` → `profile`; an unknown string → `model`.
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement.** **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: assist route that decides what to fill on a console page`

---

### Task 7: Verification and the run log

**Files:**
- Create: `lib/setup-agent/verify.ts`, `lib/setup-agent/log.ts`
- Test: `tests/setup-verify.test.ts`

**Interfaces:**
- Produces: `buildAuthorizeUrl(o: OAuthInfo, clientId: string, redirectUri: string, scopes: string[]): string` — `response_type=code`, `client_id`, `redirect_uri`, scopes joined per `scopeParam`/`scopeSeparator`, `extraAuthorizeParams`, `state=setup-agent-check`.
- `classifyAuthorizeResult(snap: Snapshot): { result: "pass"|"fail"|"unclear"; reason: string }` — fail on text matching `invalid_client|invalid client|client.*not found|redirect_uri|redirect uri.*(mismatch|not (registered|allowed|match))|invalid_scope|invalid scope`; pass when no error text and the page shows a sign-in or consent form (signals.signIn or buttons like Allow/Authorize/Continue); else unclear.
- `RunLogEntry { at: string; url: string; kind: "observe"|"action"|"handover"|"ask"|"verify"|"error"; detail: string; result?: string; model?: string }`; `logToMarkdown(app: string, entries: RunLogEntry[]): string` — URLs reduced to origin + path (no query).

- [ ] **Step 1: Failing tests:** GitHub guide's `oauth` + id `abc` + `http://localhost/cb` + `["repo","read:user"]` → URL starts `https://github.com/login/oauth/authorize?` with `scope=repo%20read%3Auser`; Slack guide uses its separator/param; a snapshot whose text is "The redirect_uri MUST match the registered callback URL" → `fail`; a sign-in page with no error → `pass`; `logToMarkdown` strips `?code=xyz` from URLs.
- [ ] **Step 2–4:** run (FAIL), implement, run (PASS).
- [ ] **Step 5: Commit** `feat: authorize-URL check and run log export`

---

### Task 8: Extension scaffold, run state and the service worker

**Files:**
- Create: `extension/manifest.json`, `extension/build.mjs`, `extension/src/background/run.ts`, `extension/src/background/api.ts`, `extension/src/background/index.ts`, `extension/src/content/index.ts`
- Modify: `package.json` scripts: `"ext:build": "node extension/build.mjs"`; `.gitignore`: `extension/dist/`
- Test: `tests/setup-run.test.ts`

**Interfaces:**
- Consumes: Tasks 3–7.
- Manifest: MV3, name "OAuth Setup Agent", `side_panel.default_path: "panel.html"`, `background.service_worker: "background.js"` (type module), permissions `["sidePanel","storage","activeTab","scripting","tabs"]`, `optional_host_permissions: ["https://*/*"]`, `host_permissions` for the default site origin and `http://localhost:3000/*`, action opens the side panel.
- `RunState { phase: "start"|"planning"|"intake"|"working"|"handover"|"asking"|"verify"|"done"|"error"; app: string; providerOrigin: string; guideId?: string; useCaseId?: string; jobId?: string; plan: PlanStep[]; stepIndex: number; profile: Profile; pending: { action: Action; risk: Risk; source: string }[]; asks: Decision["ask"]; handover?: string; clientId?: string; verify?: { result: string; reason: string }; log: RunLogEntry[]; error?: string; autoFill: boolean }`
- `reduce(state: RunState, ev: RunEvent): RunState` (pure) with `RunEvent` = `planReady | planFailed | intakeSaved | snapshot | decision | actionResult | approve | reject | handoverCleared | askAnswered | stepSkipped | clientIdFound | verifyResult | fail | reset`.
- `api.ts`: `startPlan(site, {input, whoConnects, access, task})` (POST /api/jobs; library → `{guideId, useCaseId}`, job → `{jobId}`), `pollJob(site, jobId)` (GET + POST advance until done; returns guideId), `getGuide(site, id)`, `assist(site, input)`.
- `index.ts`: persists `RunState` to `chrome.storage.session` after every event; on panel open or tab `onUpdated(complete)` for the run's tab, re-injects the content script (if permission granted) and resumes; drives the loop: snapshot → `detectHandover` → `assist` → `parseDecision` → `classifyAction` per action → auto actions applied, others queued in `pending` for the panel.
- `content/index.ts`: answers `{type:"snapshot"}` with `takeSnapshot(document)` and `{type:"act", action}` with `applyAction`.
- `build.mjs`: esbuild bundles `background`, `content`, `panel` (React, `panel.html` copied) into `extension/dist`, copies `manifest.json`, then zips `dist` into `public/oauth-setup-agent.zip`.

- [ ] **Step 1: Failing tests** for `reduce`: `planFailed` (site budget used, 503, network) → plan = `fallbackPlan(app)`, a log entry saying the site couldn't write a plan, phase `intake`; a `decision` with `clientId` sets `state.clientId` and logs it; `planReady` → phase `intake` when `missingFields` is non-empty, else `working`; `decision` with a `blocked` action puts the run in `handover` with the guard's reason; a `confirm` action lands in `pending`; `approve` removes it from `pending` and logs it; a `decision` with `ask` → phase `asking`; `askAnswered` merges into `profile` and returns to `working`; `decision.stepDone` advances `stepIndex`, and after the last step → `verify`; serialising the state with `JSON.stringify` and back then reducing the next event gives the same result as without the round trip (resume after reload).
- [ ] **Step 2: Run** — FAIL. **Step 3: Implement** run.ts, then api.ts, content/index.ts, background/index.ts, manifest, build.mjs.
- [ ] **Step 4: Run** `npx vitest run` and `npm run ext:build` — tests PASS; `extension/dist/manifest.json` and `public/oauth-setup-agent.zip` exist.
- [ ] **Step 5: Commit** `feat: setup agent extension scaffold and run loop`

---

### Task 9: The side panel

**Files:**
- Create: `extension/src/panel/main.tsx`, `App.tsx`, `Notice.tsx`, `Start.tsx`, `Intake.tsx`, `Plan.tsx`, `StepCard.tsx`, `Handover.tsx`, `Finish.tsx`, `Settings.tsx`, `panel.css`, `extension/panel.html`

**Interfaces:**
- Consumes: `RunState`, `RunEvent` via `chrome.runtime.sendMessage({type:"event", ev})` and `chrome.storage.session.onChanged`.
- Screens:
  - **Notice** (first run only): the exact copy from Global Constraints + "I understand".
  - **Start**: app suggested from the active tab's hostname ("You're on developers.notion.com — set up Notion?"), or typed name/URL; who connects (team/customers), access, optional task; "Start". Requests host permission for the tab's origin here.
  - **Planning**: the live run's step list when a job runs (reuse the site's 8 step labels from the job response).
  - **Intake**: one form from `intakeFields`; saved profile pre-fills; "Start filling".
  - **Plan + StepCard**: checklist of plan steps (agent/you/provider icons); current step shows the model's message, the pending actions as "Field → value (source)" rows with Approve/Skip each and "Approve all fills"; model-sourced values are highlighted and need individual approval.
  - **Handover**: reason + what to do + "Continue" (also auto-continues on page change).
  - **Asking**: the one or two missing values, saved into the profile.
  - **Finish**: client ID with Copy; `.env` snippet `<APP>_CLIENT_ID=<id>` and `<APP>_CLIENT_SECRET=` (empty, "paste yours"); "Check my app" (opens the authorize URL in a new tab and shows the result); "Export log" (JSON + Markdown downloads).
  - **Settings**: site URL, auto-fill toggle (default off), clear saved profile.

- [ ] **Step 1:** `npm run ext:build`; load `extension/dist` unpacked in Chrome; open the panel on `https://github.com/settings/applications/new` with a test profile. Expected: Start suggests GitHub; Intake shows the 10 base fields; after "Start filling", the StepCard lists fills for Application name, Homepage URL, Authorization callback URL with sources `profile`, and "Register application" is reported as a hand-over, not a pending click.
- [ ] **Step 2:** Implement the screens until Step 1's expectations hold; keep styling to the site's palette.
- [ ] **Step 3: Run** `npx tsc --noEmit` and `npx vitest run` — clean.
- [ ] **Step 4: Commit** `feat: setup agent side panel`

---

### Task 10: Site entry points, docs and deploy

**Files:**
- Create: `app/setup-agent/page.tsx`, `components/SetupAgentBox.tsx`
- Modify: `components/GuideView.tsx` (render `SetupAgentBox` after the verdict, with the guide id and default use case), side panel nav (add "Setup agent" link), `README.md` (section "Setup agent": what it does, never does, install, privacy; add Groq/OpenRouter to the env table)

- [ ] **Step 1:** `/setup-agent` page: what it does (four lines), what it never does (the Global Constraints list in plain words), install steps (download `/oauth-setup-agent.zip`, unzip, `chrome://extensions` → Developer mode → Load unpacked), privacy (the notice copy), video slot.
- [ ] **Step 2:** `SetupAgentBox`: "Let an agent fill this in" + one line + link to `/setup-agent?app=<id>`.
- [ ] **Step 3: Run** `npx next build` — succeeds; `curl -s localhost:3000/setup-agent` returns 200 after `npm start`; `/oauth-setup-agent.zip` downloads.
- [ ] **Step 4: Commit** `feat: setup agent page and guide entry point`, then push (switch gh to DushyantDewangan7, push, switch back to dushyantd-rgb).
- [ ] **Step 5 (user):** add `GROQ_API_KEY` and `OPENROUTER_API_KEY` in Vercel → Environment Variables, then redeploy. Verify `/api/health` lists groq/openrouter models.

---

### Task 11: Real runs and evidence (user + agent)

- [ ] **Step 1 (user):** sign in to GitHub in Chrome; run the agent on "GitHub", path "Act as your users"; approve fills; press "Register application" yourself; let it capture the client ID; run "Check my app". Expected: `pass`.
- [ ] **Step 2 (user):** same for **Miro** (outside the library): sign in at developers.miro.com; let the live run write the plan; follow through to client ID + check.
- [ ] **Step 3:** save both exported logs to `evidence/setup-agent-github-2026-12-XX.md` and `evidence/setup-agent-miro-2026-12-XX.md` (Markdown export; no secrets by construction — confirm by `grep -i secret` showing only `[redacted]`).
- [ ] **Step 4 (optional):** update `data/guides/github.ts` `handsOn` with the dated run and evidence file; update README "What was tested".
- [ ] **Step 5 (user):** record the 2-minute video (site → guide → agent filling GitHub → hand-over → client ID → check).
- [ ] **Step 6: Commit** `docs: setup agent evidence runs` and push.

---

## Optional, only if time remains

- Own keys in extension settings (BYOK): the service worker calls the provider directly with `lib/llm.ts` logic and `buildDecidePrompt`, bypassing `/api/assist`.
- Copy the client secret straight to the clipboard on an explicit click (content script only; never through the model or server).
- One-click shortcuts: GitHub App manifest flow and Slack create-from-manifest as a "Faster path" button on those plans.
