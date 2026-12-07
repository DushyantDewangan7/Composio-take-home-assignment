# OAuth Setup Agent run: GitHub

Real run on the developer's own GitHub account, 7 Dec 2026. The extension was the zip downloaded from the live site; the plan came from the checked guide `github`; model calls went through the live `/api/assist`. The person signed in and pressed **Register application**; the agent filled four fields after approval, read the client ID and ran Check my app. The client secret was never read.

Client ID: `Ov23liKYgxVpoXNNtfob` · Check my app: **pass**

| Time (UTC) | Page | What | Result |
|---|---|---|---|
| 08:43:51 |  | observe: Plan ready: 4 steps from guide github. |  |
| 08:44:19 | https://github.com/settings/applications/new | observe: I am filling in the GitHub OAuth application registration form using your app details. |  (gemini-3.5-flash-lite) |
| 08:44:20 | https://github.com/settings/applications/new | action: You approved 4 changes. |  |
| 08:44:20 | https://github.com/settings/applications/new | action: e7 → OAuth Launch Check (test): filled | ok |
| 08:44:20 | https://github.com/settings/applications/new | action: e8 → https://composiotakehomeassignment.vercel.app: filled | ok |
| 08:44:20 | https://github.com/settings/applications/new | action: e9 → Test app created by the OAuth Setup Agent to check GitHub OAuth app setup.: filled | ok |
| 08:44:20 | https://github.com/settings/applications/new | action: e11 → https://backend.composio.dev/api/v3/toolkits/auth/callback: filled | ok |
| 08:45:14 | https://github.com/settings/applications/4090983 | observe: I see the GitHub OAuth app settings page and have extracted the Client ID. All necessary fields are already filled. Please click 'Update application' or generate a client secret if needed, then continue with the plan. |  (gemini-3.5-flash-lite) |
| 08:45:14 | https://github.com/settings/applications/4090983 | observe: Found the client ID: Ov23liKYgxVpoXNNtfob |  |
| 08:45:14 | https://github.com/settings/applications/4090983 | observe: Step done: Start a GitHub auth config in Composio and copy its redirect URI |  |
| 08:45:17 | https://github.com/settings/applications/4090983 | verify: The provider showed its sign-in screen for your app, so the client ID and redirect URI were accepted. | pass |
