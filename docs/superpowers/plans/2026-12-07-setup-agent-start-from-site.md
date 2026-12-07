# Setup Agent: start from the website, plus LinkedIn fixes — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A "Set this up with the agent" button on every guide page that opens the provider's console and starts the extension on that exact guide, plus the three fixes the LinkedIn run showed.

**Architecture:** A new content script (`site.js`) runs only on our own site: it marks the page as "extension installed" and turns clicks on `[data-oauth-agent-start]` buttons into a `siteStart` message. The service worker opens the side panel first (to keep the click's user activation), saves a prepared run, and opens the console. The panel's Start screen picks up the prepared run, and `plan()` fetches that guide directly instead of `POST /api/jobs`.

**Tech Stack:** Next.js 16 (site), Chrome MV3 + esbuild + React (extension), Vitest + happy-dom, Playwright (scratchpad e2e only).

**Spec:** `docs/superpowers/specs/2026-12-07-setup-agent-start-from-site-design.md`

## Global Constraints

- Only our own site may prepare a run: `https://composiotakehomeassignment.vercel.app/*` and `http://localhost:3000/*`, and only from a click.
- No fixed extension ID, no `externally_connectable`.
- `chrome.sidePanel.open` is called before any `await` in the `siteStart` handler.
- Secrets rules unchanged: nothing new is read from or sent about secret fields.
- Read `node_modules/next/dist/docs/` for anything Next-specific (AGENTS.md); `"use client"` components follow the existing ones in `components/`.
- Every commit ends with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- The person clicks the site button twice quickly → one console tab and one prepared run (the second click replaces the first; no duplicate tabs within 2 s).
- A run is already in progress when the site button is clicked → the panel goes back to the Start screen for the new app, keeping the saved answers (the click is an explicit new setup).
- A guide has none of `developerPortal`, a known console, `docsHome`, `homepage` → `consoleUrlFor` returns `null` and the box shows no start button, only the install link (tests in Tasks 2 and 4).
- The site page renders before the content script runs → the button starts as "Get the agent" and switches when the marker appears (re-check on a `oauth-setup-agent-ready` event).
- A page other than ours posts a fake `siteStart` → ignored because `sender.url` origin isn't one of the two allowed origins (test in Task 3's pure helper).

---

### Task 1: LinkedIn fixes — non-typeable asks become hand-overs, page changes end "asking", combobox fills hand over

**Files:**
- Create: `lib/setup-agent/asks.ts`
- Modify: `extension/src/background/run.ts` (the `decision` case; new `pageChanged` event)
- Modify: `extension/src/content/snapshot.ts` (role for autocomplete inputs)
- Modify: `extension/src/background/index.ts` (the `tabs.onUpdated` listener)
- Test: `tests/setup-asks.test.ts`, `tests/setup-run.test.ts`, `tests/setup-snapshot.test.ts`

**Interfaces:**
- Produces: `splitAsks(asks: Ask[], snap: Snapshot): { typed: Ask[]; handover: string[] }`; `RunEvent` gains `{ type: "pageChanged" }`.

- [ ] **Step 1: Write the failing tests**

`tests/setup-asks.test.ts`:
```ts
it("hands over asks for uploads and pick-from-list fields, keeps typed ones", () => {
  const s = snap([el("e1", { type: "file", label: "Upload a logo" }), el("e2", { role: "combobox", label: "LinkedIn Page" })]);
  const r = splitAsks([
    { field: "logo", label: "Upload a logo", why: "needs a file" },
    { field: "companyPage", label: "LinkedIn Page", why: "pick your company page" },
    { field: "dataDeletionUrl", label: "Data deletion URL", why: "Meta asks" },
  ], s);
  expect(r.typed.map((a) => a.field)).toEqual(["dataDeletionUrl"]);
  expect(r.handover).toHaveLength(2);
  expect(r.handover[0]).toMatch(/Upload a logo/);
});
```
`tests/setup-run.test.ts` (reuse its `el`, `snap`, `decision`, `working` helpers):
```ts
it("turns an upload ask into a hand-over, not a question", () => {
  const s = reduce(working(), { type: "decision", snap: snap([el("e1", { type: "file", label: "App logo" })]), model: "m",
    decision: decision({ ask: [{ field: "logo", label: "App logo", why: "upload" }] }) });
  expect(s.phase).toBe("handover");
  expect(s.handover).toMatch(/App logo/);
});
it("leaves asking when the page changes", () => {
  let s = reduce(working(), { type: "decision", snap: snap([]), model: "m", decision: decision({ ask: [{ field: "x", label: "X", why: "y" }] }) });
  s = reduce(s, { type: "pageChanged" });
  expect(s.phase).toBe("working");
  expect(s.asks).toEqual([]);
});
it("hands over after typing into a pick-from-list field", () => {
  const s = reduce(working(), { type: "decision", snap: snap([el("e1", { role: "combobox", label: "LinkedIn Page" })]), model: "m",
    decision: decision({ actions: [{ kind: "fill", id: "e1", value: "Acme", reason: "" }] }) });
  expect(s.handover).toMatch(/pick it from the list/);
});
```
`tests/setup-snapshot.test.ts`:
```ts
it("marks autocomplete inputs as comboboxes", () => {
  document.body.innerHTML = `<label for="p">LinkedIn Page</label><input id="p" aria-autocomplete="list">`;
  expect(takeSnapshot(document).elements[0].role).toBe("combobox");
});
```

- [ ] **Step 2: Run** `npx vitest run tests/setup-asks.test.ts tests/setup-run.test.ts tests/setup-snapshot.test.ts` — expected: the new tests FAIL (module not found / wrong phase / role "").

- [ ] **Step 3: Implement**
  - `splitAsks`: an ask is a hand-over when its label matches a snapshot element with `type === "file"` or `role === "combobox"` (case-insensitive label match either way), or its `label + why` matches `/\b(upload|logo|image|icon|file|pick|choose|select)\b/i`. Hand-over text: `` `${label}: ${why} Do this on the page yourself.` ``
  - `run.ts` `decision` case: call `splitAsks(d.ask, snap)`; only `typed` asks lead to `"asking"`; `handover` strings join the hand-over reasons (before `d.handoff`). For each queued or pending `fill` whose element has `role === "combobox"`, add hand-over `` `I typed "${value}" into ${label}: pick it from the list yourself.` ``
  - `pageChanged`: from `asking` or `handover` → `{ phase: "working", asks: [], handover: undefined, decisionsOnPage: 0 }`; other phases unchanged.
  - `snapshot.ts`: role = the `role` attribute, else `"combobox"` when `aria-autocomplete` is `list` or `both` or the input has a `list` attribute.
  - `index.ts` `onUpdated`: dispatch `pageChanged` (instead of `handoverCleared`) when the phase is `asking` or `handover`, then `work()`.

- [ ] **Step 4: Run** `npx vitest run` — expected: all pass.

- [ ] **Step 5: Commit** `fix: setup agent hands over uploads and pick-from-list fields, and resumes on page change`

---

### Task 2: Which console the button opens

**Files:**
- Create: `lib/setup-agent/console.ts`
- Test: `tests/setup-console.test.ts`

**Interfaces:**
- Produces: `consoleUrlFor(guide: Guide): string | null`; `KNOWN_CONSOLES: Record<string, string>` (lower-cased app name → URL), containing at least `linkedin: "https://www.linkedin.com/developers/apps/new"`.

- [ ] **Step 1: Write the failing test** — for each of the 11 library guides (import from `data/guides`), `consoleUrlFor(g)` equals `g.app.developerPortal`; a guide object with `app: { name: "LinkedIn", provider: "LinkedIn", homepage: "https://linkedin.com", docsHome: "https://developer.linkedin.com/" }` returns `"https://www.linkedin.com/developers/apps/new"`; `{ name: "Acme", docsHome: "https://docs.acme.dev" }` returns `"https://docs.acme.dev"`; `{ name: "Acme" }` with no URLs returns `null`.
- [ ] **Step 2: Run** `npx vitest run tests/setup-console.test.ts` — FAIL (module not found).
- [ ] **Step 3: Implement** in the order: `developerPortal` → `KNOWN_CONSOLES[name.toLowerCase()]` → `docsHome` → `homepage` → `null`.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: pick the console URL a guide's setup run starts on`

---

### Task 3: The extension takes a run from the site

**Files:**
- Create: `extension/src/site/index.ts`, `extension/src/background/site.ts`
- Modify: `extension/manifest.json`, `extension/build.mjs`, `extension/src/background/index.ts`, `extension/src/panel/Start.tsx`
- Test: `tests/setup-site.test.ts`

**Interfaces:**
- Consumes: nothing from Tasks 1–2 at runtime.
- Produces:
  - `SITE_ORIGINS = ["https://composiotakehomeassignment.vercel.app", "http://localhost:3000"]` and `parseSiteStart(msg: unknown, senderUrl: string | undefined): Prepared | null` in `extension/src/background/site.ts`, where `interface Prepared { app: string; guideId: string; useCaseId?: string; consoleUrl: string }`.
  - Page marker: `document.documentElement.dataset.oauthSetupAgent = chrome.runtime.getManifest().version` and a `window` event `"oauth-setup-agent-ready"`.
  - Button contract (used by Task 4): a `button[data-oauth-agent-start]` with `data-app`, `data-guide-id`, `data-use-case-id` (optional), `data-console-url`. After the click the content script sets `data-agent-status` on the button to `"opened"` or `"click-icon"`.
  - Messages: content → worker `{ type: "siteStart", app, guideId, useCaseId?, consoleUrl }`, reply `{ ok: boolean; panelOpened: boolean }`. Storage key `prepared` in `chrome.storage.session`. Panel → worker `start` message gains optional `guideId?: string; useCaseId?: string`.

- [ ] **Step 1: Write the failing test** `tests/setup-site.test.ts`:
```ts
const ok = { type: "siteStart", app: "LinkedIn", guideId: "gen_1", consoleUrl: "https://www.linkedin.com/developers/apps/new" };
it("accepts a start from our site", () => {
  expect(parseSiteStart(ok, "https://composiotakehomeassignment.vercel.app/g/gen_1")).toEqual({ app: "LinkedIn", guideId: "gen_1", consoleUrl: ok.consoleUrl });
});
it("ignores other sites, bad console URLs and missing fields", () => {
  expect(parseSiteStart(ok, "https://evil.example/")).toBeNull();
  expect(parseSiteStart({ ...ok, consoleUrl: "javascript:alert(1)" }, "http://localhost:3000/")).toBeNull();
  expect(parseSiteStart({ ...ok, consoleUrl: "http://linkedin.com" }, "http://localhost:3000/")).toBeNull();
  expect(parseSiteStart({ type: "siteStart", app: "X" }, "http://localhost:3000/")).toBeNull();
});
```
- [ ] **Step 2: Run** `npx vitest run tests/setup-site.test.ts` — FAIL.
- [ ] **Step 3: Implement**
  - `parseSiteStart`: sender origin must be in `SITE_ORIGINS`; `consoleUrl` must be `https:`; `app` and `guideId` non-empty strings (≤120 chars).
  - `extension/src/site/index.ts`: set the marker and dispatch the ready event; one capturing `click` listener on `document` for `[data-oauth-agent-start]`: `preventDefault`, ignore repeat clicks for 2 s, `chrome.runtime.sendMessage({ type: "siteStart", ... })`, then set `data-agent-status` from the reply.
  - `manifest.json`: `content_scripts: [{ matches: ["https://composiotakehomeassignment.vercel.app/*", "http://localhost:3000/*"], js: ["site.js"], run_at: "document_start" }]`. `build.mjs`: bundle `src/site/index.ts` → `dist/site.js` (iife).
  - Worker `onMessage` for `siteStart`: first line `const opening = sender.tab?.windowId != null ? chrome.sidePanel.open({ windowId: sender.tab.windowId }).then(() => true, () => false) : Promise.resolve(false);` — no `await` before it. Then `parseSiteStart`; reset the run to `{ ...initialState(), profile }` (as `newRun` does); save `prepared`; `chrome.tabs.create({ url: consoleUrl, active: true })`; if `opening` resolved `false`, `chrome.action.setBadgeText({ text: "1" })`; reply `{ ok: true, panelOpened }`. Clear the badge when the panel sends `start`.
  - Worker `plan(input)`: when `input.guideId` is set, skip `startPlan` and use it (with `input.useCaseId`) directly; clear `prepared` after `planReady`.
  - `Start.tsx`: on mount, read `prepared` from `chrome.storage.session`; when present, show `app` from it with the line "From the guide you were reading on OAuth Launch Check", and send `guideId`/`useCaseId` with `start`. The host-permission request stays inside the Start click.
- [ ] **Step 4: Run** `npx vitest run && npx tsc --noEmit && npm run ext:build` — all pass; `extension/dist/site.js` exists and the zip is rebuilt.
- [ ] **Step 5: Commit** `feat: start a setup agent run from a guide page on the site`

---

### Task 4: The button on the guide page

**Files:**
- Modify: `components/SetupAgentBox.tsx` (becomes a client component), `components/GuideView.tsx:450`, `app/setup-agent/page.tsx`
- Test: `tests/setup-agent-box.test.tsx` (happy-dom, `react-dom/client` render — follow any existing component test; if none, use `@testing-library`-free `createRoot` + `act`)

**Interfaces:**
- Consumes: `consoleUrlFor` (Task 2); the button contract and marker (Task 3).
- Produces: `SetupAgentBox({ appName, guideId, useCaseId, consoleUrl }: { appName: string; guideId: string; useCaseId: string; consoleUrl: string | null })`.

- [ ] **Step 1: Write the failing test** — without the marker the box shows a link "Get the agent" to `/setup-agent?app=<guideId>`; after setting `document.documentElement.dataset.oauthSetupAgent = "0.2.0"` and dispatching `oauth-setup-agent-ready`, it shows a `button[data-oauth-agent-start]` "Set this up with the agent" with the four data attributes; with `consoleUrl={null}` it never shows the button; when the button's `data-agent-status` becomes `"click-icon"`, the text "Click the OAuth Setup Agent icon in Chrome's toolbar to continue." appears (use a `MutationObserver` on the attribute).
- [ ] **Step 2: Run** `npx vitest run tests/setup-agent-box.test.tsx` — FAIL.
- [ ] **Step 3: Implement** — `GuideView` passes `useCaseId={h.useCase.id}` and `consoleUrl={consoleUrlFor(guide)}`. The install page's step 3 says: "Then come back to the guide and press Set this up with the agent, or open the console yourself and click the icon."
- [ ] **Step 4: Run** `npx vitest run && npx tsc --noEmit && npx next build` — pass.
- [ ] **Step 5: Commit** `feat: Set this up with the agent button on every guide`

---

### Task 5: Check it end to end, deploy, re-run LinkedIn

- [ ] **Step 1:** Bump `manifest.json` `version` to `0.2.0`, `npm run ext:build`, `npm run dev`.
- [ ] **Step 2:** Scratchpad Playwright check (`scratchpad/e2e/site-start.mjs`): load `extension/dist` (Settings site = `http://localhost:3000`), open `http://localhost:3000/g/github`, click "Set this up with the agent". Expected: a new tab at `https://github.com/settings/developers` (route it to the mock form), `prepared.guideId === "github"` in session storage, and the panel's Start screen shows "GitHub" with the guide line. Record whether `sidePanel.open` succeeded (`panelOpened`) — either outcome is acceptable; state it in the report.
- [ ] **Step 3:** Commit `chore: setup agent 0.2.0 build`, merge `setup-agent` into `main`, push as DushyantDewangan7 (switch `gh` back to dushyantd-rgb after), wait for `https://composiotakehomeassignment.vercel.app/g/github` to show the button markup and `/oauth-setup-agent.zip` to be the new build.
- [ ] **Step 4 (user + agent):** re-run LinkedIn with the downloaded zip (headed Chromium, user signs in, picks the company page, uploads the logo, ticks terms, presses Create app); expected: no typed question for logo/page, the run continues after the page changes, client ID captured, check tab closed without approving.
