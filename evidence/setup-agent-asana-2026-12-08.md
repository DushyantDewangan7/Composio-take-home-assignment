# OAuth Setup Agent run: Asana

Real run on the developer's own Asana account, 8 Dec 2026, recorded as a narrated screen video (kept outside the repo). The guide was written by the live agent for `asana.com` (customers connect, read and write); the extension was 0.2.8 from this branch. The person ticked Asana's API terms, pressed Create, added the redirect URL and corrected the scopes; the agent filled the app name after approval and found the client ID. The client secret was never read.

Client ID: `1221254981890011` · App: **OAuth Launch Check (Asana test)** · Redirect URI: `https://backend.composio.dev/api/v3/toolkits/auth/callback` · Scopes: `projects:read`, `tasks:write`

Check: Asana's authorize URL with that client ID, redirect URI and scopes showed the consent screen ("OAuth Launch Check (Asana test) wants access to Asana: Access projects and tasks"), so all three were accepted. The app was not authorized.

## What went right

- Guide written in about 3 minutes on the live site; 8 of 10 quotes matched (a second, local run matched 9 of 9).
- "Set this up with the agent" opened the panel next to Asana; every change waited for approval.
- "Edit my details" (new in 0.2.7) replaced an app name and scopes left over from an earlier GitHub run, mid-run.
- The agent handed terms and Create to the person, then named the App name field correctly (fixed in 0.2.7: it used to show `e6`).

## What went wrong, and what to fix next

| Problem | Effect | Status |
|---|---|---|
| A run could hang on "Reading the page…" forever | No error, no way on | 0.2.8: site calls time out at 75 s, page calls at 20 s, and a working run resumes when the service worker restarts |
| Asana's scope boxes are all labelled just "Read" / "Write" / "Delete" | The agent ticked `attachments:write` and `custom_types:read` instead of `tasks:write` and `projects:read`; the person caught it | To fix: name a checkbox by its row too (e.g. "Tasks · Write") in the page snapshot |
| Asana is a single-page app | Moving from Create to the settings page didn't wake the agent; a page refresh did | To fix: treat `chrome.tabs.onUpdated` URL changes as page changes |
| Guide said Composio's v1 callback (`/api/v1/auth-apps/add`), the person's details said v3 | The agent proposed the guide's v1 URL over the person's v3 one | To fix: the person's details should win over the plan |
| "Add redirect URL" fill went to the button, not the input that appears after it | Needed a Continue to re-read | Worked on the second read |
| Hidden "required" text is glued to labels ("App namerequired") | Cosmetic | To fix in `clean()` |
| The guide's console link pointed at the OAuth scopes docs page, not `app.asana.com/0/my-apps` | Person had to open the console | To fix in the guide writer |
| The agent-written guide has no authorize URL | "Check my app" was disabled; the check above was done by hand | To fix: add Asana's authorize URL to the guide's `oauth` block |
| All free model quotas (Gemini, Groq, OpenRouter) ran out mid-run on the live site | The rest of the run used a local server with the GLM backup | Production needs a redeploy for the GLM env vars to take effect |
