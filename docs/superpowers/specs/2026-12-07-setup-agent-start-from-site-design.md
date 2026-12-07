# Setup Agent: start a run from the website, plus the LinkedIn-run fixes

Date: 7 Dec 2026 · Status: draft for the user's approval · Extends `2026-12-07-setup-agent-extension-design.md`

## Intent

The user wants the Setup Agent runnable from the website: someone reading a guide clicks one button and the agent sets that app up, instead of installing, finding the console and pressing Start themselves. The same change fixes what the first LinkedIn run (7 Dec) showed.

## Goals

- **One button on every guide page** ("Set this up with the agent"), library and agent-written guides alike.
- With the extension installed, the click opens the provider's console in a new tab, prepares the run with **the exact guide and path the reader was on** (no guessing the app from the address), and opens the side panel already started.
- Without the extension, the same button leads to the install steps and remembers which guide to start once it's installed.
- The LinkedIn fixes:
  1. Things a person must pick or upload (a company page from a list, a logo file) become **"your turn" steps**, not typed questions.
  2. The agent **carries on when the page changes** even while it waits on a question.
  3. When the agent types into a search-and-pick box, the panel says "pick it from the list" instead of reporting it as done.

## Non-goals

- The website showing the run itself (approach B, not picked).
- A fixed extension ID or Chrome's site-to-extension messaging by ID (approach C, not picked).
- Chrome Web Store listing.

## Anti-goals

- A website being able to start runs or read run state on its own: only our own site may ask the extension to prepare a run, and only on a click.
- Any site other than ours getting a hook into the extension.

## Approaches (picked: A, 7 Dec)

| | What | Trade-off |
|---|---|---|
| **A. Button on the guide page + a small extension helper on our own site** | The helper tells the page the extension is installed and passes the click to the extension | Small; no fixed extension ID; Chrome may still want one click on the agent's icon |
| B. Website is the control panel | Steps and approvals on the guide page; extension only acts in the console tab | Most "from the website", but two tabs to juggle and the panel rebuilt on the site |
| C. Like A, by extension ID | Chrome's standard site-to-extension messaging | Needs a signing key in the manifest for a fixed ID; more to go wrong |

## Design

**On the site.** The guide page's "Let an agent fill this in" box gets a primary button. The page checks for a marker the extension's helper sets (for example a `data-` attribute on `<html>`). Installed: "Set this up with the agent". Not installed: "Get the agent" (as today), which carries the guide id to the install page.

**The helper.** A small content script declared in the manifest for our site only (`composiotakehomeassignment.vercel.app` and `localhost:3000`). It sets the marker and, on the button's click, sends the service worker `{ guideId, useCaseId, consoleUrl }`. It does nothing else.

**The service worker** on that message:
1. Saves a prepared run (guide id, path), so the plan comes from that guide, not from `POST /api/jobs` with a guessed name.
2. Opens `consoleUrl` in a new tab.
3. Tries to open the side panel first, before anything else, so the click still counts. If Chrome refuses, the agent's icon gets a badge and the guide page says "Click the OAuth Setup Agent icon in Chrome's toolbar to continue"; the panel then opens on the prepared run. (Planning call, 7 Dec: a banner on the console tab itself would need host access the person hasn't granted yet, so the badge and the guide page carry the message instead.)

**The panel** opens on the prepared run's Start screen with the app and path filled in, then asks for host access to the console's site in the Start click, as today.

**Where `consoleUrl` comes from.** The guide's own `app.developerPortal` (every library guide has one). Agent-written guides don't (LinkedIn's has none), so then a short list of known consoles by app name (starting with LinkedIn), then the guide's `docsHome`, then `homepage`; the agent works from whatever page opens. (Planning call, 7 Dec: `developerPortal` replaces scanning step links.)

**LinkedIn fixes.**
- The prompt and the parser turn an `ask` about a file, logo or "pick from list" field into a hand-over with that reason; typed asks stay for real values (URLs, emails, names).
- On a page change during `asking`, the run returns to working and re-reads the page; asks still unanswered come back from that read. (Planning call, 7 Dec: re-asking replaces keeping the old asks on screen.)
- Fills into a combobox or search-and-pick field log "typed; pick it from the list" and hand over.

## Testing

- Unit tests: the console-URL picker on the 11 library guides and the LinkedIn guide; the new ask-to-hand-over rule; the asking-to-working change on a page change.
- The Playwright check: the site button prepares the run, the console tab opens, and the panel starts on the right guide; whether Chrome opens the side panel from the site's click is recorded either way.
- Re-run LinkedIn end to end after the fixes.

## Left to the builder

The marker's exact form, the banner's look, the short list of console URLs, and message names.
