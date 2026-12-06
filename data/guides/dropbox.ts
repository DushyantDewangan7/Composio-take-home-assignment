import type { GuideInput } from "../../lib/guide-schema";

/**
 * Dropbox: easy to start, slow to open up. A new app works at once for your own account and,
 * after one click, for up to 500 users, but 50 linked users start a two-week clock to get
 * production status, and Dropbox reviews nothing before 50 users and publishes no review time.
 * Built from official pages read on 2026-12-06. Not tested by hand yet.
 */

const READ = "2026-12-06";

const DBX_OAUTH = "https://docs.dropboxapi.com/dropbox-api/docs/oauth";
const DBX_AUTHZ = "https://docs.dropboxapi.com/dropbox-api/docs/get-started/authorization";
const DBX_DEV_GUIDE = "https://docs.dropboxapi.com/dropbox-api/docs/developer-resources/developer-guide";
const DBX_CONSOLE_DOC = "https://docs.dropboxapi.com/dropbox-api/docs/get-started/tutorial/app-console";
const DBX_BRANDING = "https://docs.dropboxapi.com/dropbox-api/docs/developer-resources/branding-guide";
const DBX_GET_ACCOUNT =
  "https://docs.dropboxapi.com/dropbox-api/api-reference/user-endpoints/users/get-current-account";
const DBX_LIST_FOLDER = "https://docs.dropboxapi.com/dropbox-api/api-reference/user-endpoints/files/list-folder";
const DBX_APP_CONSOLE = "https://www.dropbox.com/developers/apps";
const COMPOSIO_DROPBOX = "https://docs.composio.dev/toolkits/dropbox.md";
const COMPOSIO_MANAGED_VS_CUSTOM = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const COMPOSIO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";

const SCOPES = {
  account: {
    name: "account_info.read",
    purpose: "Read the connected user's name, email and account ID (users/get_current_account), to show who is connected.",
    claimIds: ["c-dbx-scope-strings", "c-dbx-scope-endpoints"],
  },
  metadata: {
    name: "files.metadata.read",
    purpose: "List folders and look up files by path (files/list_folder).",
    claimIds: ["c-dbx-scope-strings", "c-dbx-scope-endpoints"],
  },
  contentRead: {
    name: "files.content.read",
    purpose: "Download a file's contents so the agent can read or summarise it.",
    claimIds: ["c-dbx-scope-strings"],
  },
  contentWrite: {
    name: "files.content.write",
    purpose: "Upload new files or overwrite existing ones, for example to save a report the agent wrote.",
    claimIds: ["c-dbx-scope-strings"],
  },
};

const guide = {
  id: "dropbox",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Dropbox",
    provider: "Dropbox",
    homepage: "https://www.dropbox.com",
    developerPortal: DBX_APP_CONSOLE,
    docsHome: "https://docs.dropboxapi.com/dropbox-api/docs/get-started/welcome",
  },
  oneLiner:
    "Easy to start: a new app works at once for your own account and, after one click, for up to 500 users. Opening it to everyone is hard: 50 linked users start a two-week clock to win production status, Dropbox reviews nothing before 50 users, and it publishes no review time.",
  lastChecked: READ,

  useCases: [
    {
      id: "own-account",
      label: "Let the agent read and write files in my own Dropbox",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "An internal agent that works in your own Dropbox. A new app is in development status and can link your own account straight away, with no review. Ask for offline access so the agent keeps working after the short-lived access token expires.",
      scopes: [SCOPES.account, SCOPES.metadata, SCOPES.contentRead, SCOPES.contentWrite],
      managedCovers: {
        value: "unknown",
        note:
          "Composio has a managed Dropbox app whose default scopes include account info, file metadata and file content. You don't need it here: your own app needs no approval to link your own account.",
        test: "Connect once with managed auth, check that the consent screen lists account info and file read and write, then list a folder and upload a small file.",
        claimIds: ["c-composio-dropbox", "c-dbx-dev-status"],
      },
      stepIds: ["create-app", "set-permissions", "set-redirect", "build-oauth-flow", "connect-test-account"],
      keywords: [
        "my own dropbox",
        "internal tool",
        "personal agent",
        "read my files",
        "save to my dropbox",
        "summarise documents",
        "backup",
        "sync folder",
        "generate access token",
      ],
    },
    {
      id: "customers-beta",
      label: "Let my first customers connect their Dropbox (development status)",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Other people can link a development-status app once you click Enable additional users, with no review, up to 500 users in total. But once 50 users have linked, you have two weeks to apply for and win production status, or the app stops accepting new users. Fine for a pilot, a demo or a staging app.",
      scopes: [SCOPES.account, SCOPES.metadata, SCOPES.contentRead, SCOPES.contentWrite],
      managedCovers: {
        value: "unknown",
        note:
          "Composio has a managed Dropbox app with these scopes, but no source says whether it has Dropbox production status, and Dropbox says products that wrap its platform for other developers must have each developer register their own app.",
        test: "Connect two test accounts through managed auth, check the consent screen lists account info and file read and write, then list a folder and upload a small file on each.",
        claimIds: ["c-composio-dropbox", "c-dbx-wrapper-keys", "c-cnv-managed-status"],
      },
      stepIds: [
        "create-app",
        "set-permissions",
        "set-redirect",
        "build-oauth-flow",
        "enable-dev-users",
        "connect-test-account",
      ],
      keywords: [
        "customers connect dropbox",
        "beta",
        "pilot",
        "first users",
        "demo",
        "staging",
        "import files from dropbox",
        "export to dropbox",
        "save reports to customer dropbox",
      ],
    },
    {
      id: "customers-production",
      label: "Open Dropbox connections to every customer (production status)",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Any number of users can link a production-status app. You can apply at any time, but Dropbox only reviews the request after 50 users have linked, then checks branding, terms, privacy policy and whether you ask for more access than your features need. No official page says how long the review takes.",
      scopes: [SCOPES.account, SCOPES.metadata, SCOPES.contentRead, SCOPES.contentWrite],
      managedCovers: {
        value: "no",
        note:
          "Not a launch path. Dropbox's developer guide says software that wraps the Dropbox platform for other developers must have those developers register their own app, and no source says Composio's shared Dropbox app has production status. Use it only to try tools.",
        claimIds: ["c-dbx-wrapper-keys", "c-cnv-managed-status"],
      },
      stepIds: [
        "create-app",
        "set-permissions",
        "set-redirect",
        "build-oauth-flow",
        "enable-dev-users",
        "connect-test-account",
        "prepare-production",
        "apply-production",
        "production-review",
      ],
      keywords: [
        "production",
        "public launch",
        "all customers",
        "more than 50 users",
        "app review",
        "production approval",
        "frozen app",
        "scale",
        "saas integration",
      ],
    },
  ],
  defaultUseCase: "customers-production",

  steps: [
    {
      id: "create-app",
      title: "Create a scoped app in the Dropbox App Console",
      actor: "you",
      gate: "none",
      detail:
        "Create the app your users will see on Dropbox's consent page. Pick App folder if the agent only needs files it creates, or Full Dropbox if it must read what users already have. You cannot change this later without deleting the app, and Dropbox's production review checks that you did not pick more than you need.",
      substeps: [
        "Sign in to Dropbox and open the App Console (Developer Console). Click Create app.",
        "Choose Scoped access.",
        "Choose the type of access: App folder (one folder named after your app, inside the user's Apps folder) or Full Dropbox (every file and folder).",
        "Name the app. The name must not include the word Dropbox, must not begin with drop, and must not use DBX, DB or DfB. It is locked once the app reaches production status, so pick your product's real name now.",
        "Click Create app. You land on the app's Settings tab.",
      ],
      links: [
        { label: "Dropbox App Console", url: DBX_APP_CONSOLE },
        { label: "Dropbox: Developer Console tutorial", url: DBX_CONSOLE_DOC },
        { label: "Dropbox: Developer branding guide (naming)", url: DBX_BRANDING },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-console" },
      agentCan: "Suggest App folder or Full Dropbox from the features you describe, and check the name against Dropbox's naming rules.",
      youMust: "Sign in to Dropbox and create the app.",
      claimIds: ["c-dbx-access-types", "c-dbx-naming", "c-dbx-least-privilege", "c-composio-dropbox"],
    },
    {
      id: "set-permissions",
      title: "Tick only the scopes the agent uses on the Permissions tab",
      actor: "you",
      gate: "none",
      detail:
        "Scopes set what the token can do; the access type sets which files it can touch. Each API endpoint's reference page names the scope it needs. Ticking a scope later does not upgrade tokens you already issued: users must connect again.",
      substeps: [
        "Open the Permissions tab.",
        "Tick account_info.read, files.metadata.read, and files.content.read and/or files.content.write, depending on whether the agent reads files, writes them, or both. Add sharing or file request scopes only if a tool needs them.",
        "Click Save changes at the top right of the page.",
        "Your authorize URL can ask for a subset of these scopes with the scope parameter; if it leaves scope out, Dropbox asks for every scope ticked here.",
      ],
      links: [
        { label: "Dropbox: OAuth guide (scopes)", url: DBX_OAUTH },
        { label: "Dropbox API reference: get_current_account", url: DBX_GET_ACCOUNT },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-console" },
      agentCan: "List the endpoints your agent calls and read the Required scope line on each endpoint's reference page.",
      youMust: "Tick the boxes and click Save changes.",
      claimIds: ["c-dbx-scopes-saved", "c-dbx-scope-endpoints", "c-dbx-scope-param"],
    },
    {
      id: "set-redirect",
      title: "Add your redirect URI and copy the app key and secret",
      actor: "you",
      gate: "none",
      detail:
        "Dropbox only sends users back to a redirect URI listed on the Settings tab, matched exactly. The app key is the client_id and the app secret is the client_secret.",
      substeps: [
        "On the Settings tab, under OAuth 2 > Redirect URIs, add your callback URL exactly as your code sends it, for example https://your-app.com/oauth/callback. It must be HTTPS; only localhost URIs may be plain http, and localhost must be listed too if you test with it.",
        "Under OAuth 2 > Allow public clients: this toggle also covers PKCE, and the code on this page sends PKCE (code_challenge and code_verifier). Either leave the toggle on and keep the PKCE lines, or turn it off and remove the PKCE lines from the code; a server that keeps the secret can do either. The change saves at once.",
        "Copy the App key. Click Reveal app secret and store the secret in your server's secret store, never in client code.",
        "If you connect through Composio instead of your own callback: open a Dropbox auth config with your own credentials, copy the redirect URI it shows, add exactly that value here, and set oauth_redirect_uri in the auth config to the same value. Composio's pages print both /api/v1/auth-apps/add and /api/v3/toolkits/auth/callback.",
      ],
      links: [
        { label: "Dropbox App Console", url: DBX_APP_CONSOLE },
        { label: "Dropbox: Authorization reference", url: DBX_AUTHZ },
        { label: "Composio: Dropbox toolkit page", url: COMPOSIO_DROPBOX },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-est-console" },
      youMust: "Reveal and store the app secret yourself. Never paste it into chat or a coding agent.",
      claimIds: ["c-dbx-redirect", "c-dbx-pkce", "c-dbx-app-secret", "c-callback-disagree"],
    },
    {
      id: "build-oauth-flow",
      title: "Build the code flow with offline access and token refresh",
      actor: "agent",
      gate: "none",
      detail:
        "Dropbox access tokens are short-lived. An agent that works while the user is away needs token_access_type=offline on the authorize URL, which adds a long-lived refresh token to the token response. See the code on this page.",
      substeps: [
        "Send the user to https://www.dropbox.com/oauth2/authorize with response_type=code, client_id, redirect_uri, scope (space-separated), state and token_access_type=offline. Open it in the system browser, not a web view.",
        "In the callback, check state, then POST the code to https://api.dropboxapi.com/oauth2/token as a form with grant_type=authorization_code and the app key and secret (form fields or HTTP Basic).",
        "Store access_token, refresh_token, expires_in and account_id, encrypted. Allow tokens longer than 1 KB.",
        "Before expires_in runs out, POST grant_type=refresh_token. Keep the original refresh token: the refresh response does not include a new one.",
        "Prove the token works with POST https://api.dropboxapi.com/2/users/get_current_account (no body).",
      ],
      links: [
        { label: "Dropbox: OAuth guide", url: DBX_OAUTH },
        { label: "Dropbox: Authorization reference (/oauth2/authorize, /oauth2/token)", url: DBX_AUTHZ },
      ],
      agentCan: "Write the authorize redirect, callback, token storage and refresh logic, and the first API call.",
      agentPrompt:
        "Add Dropbox OAuth to our server. Authorize URL: https://www.dropbox.com/oauth2/authorize with response_type=code, client_id from env DROPBOX_CLIENT_ID, our registered redirect_uri, scope='account_info.read files.metadata.read files.content.read files.content.write', a random state stored in the session, and token_access_type=offline. In the callback, verify state, then POST application/x-www-form-urlencoded to https://api.dropboxapi.com/oauth2/token with grant_type=authorization_code, code, redirect_uri, client_id and client_secret (env DROPBOX_CLIENT_SECRET). Store access_token, refresh_token, account_id and an expiry time computed from expires_in, encrypted, against our user ID; do not limit token column length. Before each call, if the access token expires within 5 minutes, POST grant_type=refresh_token with refresh_token, client_id and client_secret to the same endpoint and save the new access_token, keeping the existing refresh_token. On a 401, refresh once and retry. Verify with POST https://api.dropboxapi.com/2/users/get_current_account and no body. Keep the secret on the server only.",
      claimIds: ["c-dbx-endpoints", "c-dbx-offline", "c-dbx-short-lived", "c-dbx-scope-param"],
    },
    {
      id: "enable-dev-users",
      title: "Turn on Enable additional users (up to 500; the clock starts at 50)",
      actor: "you",
      gate: "install-cap",
      detail:
        "A development-status app links only your own account until you enable additional users. After that it works like a production app for up to 500 users in total, but the 50th linked user starts a two-week window to apply for and win production status before new links are frozen.",
      substeps: [
        "On the Settings tab, find Development users in the App configuration section and click Enable additional users.",
        "Watch the linked-user count. Plan to submit the production application before you reach 50 linked users, so the review can start as soon as you cross it.",
      ],
      links: [
        { label: "Dropbox App Console", url: DBX_APP_CONSOLE },
        { label: "Dropbox developer guide: Production approval", url: DBX_DEV_GUIDE },
      ],
      effortMinutes: { min: 1, max: 2, claimId: "c-est-console" },
      youMust: "Click Enable additional users.",
      ifBlocked: [
        {
          symptom: "Anyone other than you gets an error when they try to connect.",
          cause: "The app is still limited to your own account.",
          fix: "On the Settings tab, under App configuration > Development users, click Enable additional users.",
          claimIds: ["c-dbx-dev-status"],
        },
        {
          symptom: "New users can no longer link the app, a little over two weeks after the 50th user linked.",
          cause: "The app reached 50 linked users and did not win production status within two weeks, so new links are frozen.",
          fix: "Apply for production status and get approved: it is the only way to unfreeze. Unlinking users does not help.",
          claimIds: ["c-dbx-dev-cap"],
        },
        {
          symptom: "New users cannot link once you have 500 linked users.",
          cause: "500 users is the ceiling for a development-status app.",
          fix: "Apply for production status; a production app has no user limit.",
          claimIds: ["c-dbx-dev-cap", "c-dbx-apply"],
        },
      ],
      claimIds: ["c-dbx-dev-status", "c-dbx-dev-cap"],
    },
    {
      id: "connect-test-account",
      title: "Connect a test account and prove the refresh works",
      actor: "you",
      gate: "none",
      detail:
        "Run the flow end to end with a real Dropbox account, then call the API again after the first access token has expired. A refresh that works is what keeps a background agent running.",
      substeps: [
        "Open your connect link, sign in to Dropbox and allow access on the consent page. Check it lists the access you expect.",
        "Call users/get_current_account, then files/list_folder with path \"\" (the root of the app folder, or of the whole Dropbox).",
        "Note expires_in from the token response. After that time has passed, call again and confirm your code refreshed the token instead of failing with 401.",
        "For a quick test on your own account only, Generate access token on the Settings tab gives a short-lived token without the OAuth flow; it cannot connect anyone else.",
      ],
      links: [
        { label: "Dropbox API reference: get_current_account", url: DBX_GET_ACCOUNT },
        { label: "Dropbox API reference: list_folder", url: DBX_LIST_FOLDER },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-console" },
      agentCan: "Write and run the test script: connect, list a folder, wait out expires_in, call again.",
      youMust: "Sign in to Dropbox and approve access.",
      claimIds: ["c-dbx-short-lived", "c-dbx-generated-token", "c-dbx-scope-endpoints"],
    },
    {
      id: "prepare-production",
      title: "Fill in the Branding tab and write the production request",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Dropbox rejects apps that break its branding guide or terms. Add icons, publisher, description, website and a privacy policy specific to your app, and draft a detailed description of how the app uses the API and why it needs its access type.",
      substeps: [
        "Branding tab: upload a small (64x64) and a large (256x256) icon. The logo must not look like a Dropbox logo or include the word Dropbox.",
        "Branding tab: fill in Publisher, Description, App website and Privacy policy URL, then click Save changes.",
        "Publish a privacy policy specific to this app that says what it will and won't do with users' Dropbox data.",
        "Check your product and marketing pages: saying you use Dropbox is fine, but never suggest a partnership or endorsement.",
        "Draft the answers for the application: what the app does, which endpoints it calls, why it needs App folder or Full Dropbox and each scope, and any planned feature that needs broader access.",
      ],
      links: [
        { label: "Dropbox: Developer branding guide", url: DBX_BRANDING },
        { label: "Dropbox: Developer Console tutorial (Branding tab)", url: DBX_CONSOLE_DOC },
        { label: "Dropbox developer guide", url: DBX_DEV_GUIDE },
      ],
      effortMinutes: { min: 60, max: 180, claimId: "c-est-production-prep" },
      agentCan: "Draft the description, the privacy policy section and the production request from your code and feature list.",
      agentPrompt:
        "Draft our Dropbox production-status application. From our codebase, list every Dropbox API endpoint we call, the scope each one needs, and whether we need App folder or Full Dropbox access and why. Write: (1) a one-paragraph app description for the Branding tab that names our product, not Dropbox; (2) a privacy-policy section saying exactly what we read, store and write in users' Dropbox and how they disconnect; (3) a detailed answer to 'how does your app use the API', including any planned feature that needs broader access. Do not suggest that Dropbox endorses or partners with us.",
      youMust: "Upload the icons, publish the privacy policy and approve the final text.",
      claimIds: ["c-dbx-branding-tab", "c-dbx-naming", "c-dbx-least-privilege", "c-dbx-apply"],
    },
    {
      id: "apply-production",
      title: "Apply for production status",
      actor: "you",
      gate: "none",
      detail:
        "Submit the application from the Settings tab. You can submit at any time, but Dropbox only reviews it once 50 users have linked, unless you make a case for an early review.",
      substeps: [
        "Make sure the app name is final: after approval only Dropbox's developer contact page can change it.",
        "On the Settings tab, in App configuration, click Apply for production.",
        "Paste the answers you drafted, including how the app uses the API. Be descriptive: Dropbox says more detail may mean a faster approval.",
        "If you need production before 50 users (for example a launch date or a large customer), explain why with evidence in the Request early review field.",
        "Submit, and note the date.",
      ],
      links: [
        { label: "Dropbox App Console", url: DBX_APP_CONSOLE },
        { label: "Dropbox developer guide: Applying for production status", url: DBX_DEV_GUIDE },
      ],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-production-prep" },
      youMust: "Press Submit.",
      claimIds: ["c-dbx-apply", "c-dbx-review-threshold", "c-dbx-naming"],
    },
    {
      id: "production-review",
      title: "Wait for Dropbox's production review",
      actor: "provider",
      gate: "review",
      detail:
        "Dropbox checks the app against its branding guide and terms, including whether the access you ask for matches your features, then approves or denies it with feedback. No official page gives a review time, and the review does not start until 50 users have linked.",
      wait: { min: null, max: null, known: false, claimIds: ["c-dbx-review-threshold", "c-cnv-review-time"] },
      ifBlocked: [
        {
          symptom: "Nothing happens after you apply.",
          cause: "Dropbox does not review a request until the app has linked at least 50 users.",
          fix: "Keep onboarding users on the development app, or explain with evidence in the Request early review field why you need an earlier review.",
          claimIds: ["c-dbx-review-threshold"],
        },
        {
          symptom: "The app is denied.",
          cause: "Dropbox found an issue, for example with branding, the terms, or access broader than the features need.",
          fix: "Read the feedback, fix the issues, and resubmit for production review.",
          claimIds: ["c-dbx-apply"],
        },
        {
          symptom: "Feedback says the permission is too broad.",
          cause: "Dropbox checks that you do not ask for more access than the app's features use.",
          fix: "Untick unused scopes. If you picked Full Dropbox but only use files the app creates, create a new App folder app (the access type cannot be changed). If a planned feature needs the access, say so in the request.",
          claimIds: ["c-dbx-least-privilege", "c-dbx-access-types"],
        },
        {
          symptom: "Feedback is about the app name or logo.",
          cause: "Names and logos must not include Dropbox, begin with drop, or look like Dropbox's branding.",
          fix: "Rename the app (possible while it is in development) and upload new icons on the Branding tab, then resubmit.",
          claimIds: ["c-dbx-naming", "c-dbx-branding-tab"],
        },
      ],
      claimIds: ["c-dbx-apply", "c-dbx-least-privilege", "c-dbx-review-threshold"],
    },
  ],

  claims: [
    // Dropbox: status, cap, review
    {
      id: "c-dbx-dev-status",
      text: "A new Dropbox app has development status and links only your own account until you click Enable additional users; demo, staging and internal-tool apps can stay in development status.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "When you first create a Dropbox API app, it’s given development status and can only be connected to your own account. You can enable a limited number of other accounts to also be connected to your app while it’s still in development mode.",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote: "find Development users in the App configuration section and click Enable additional users",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote:
            "Many apps such as those for demos, hackathons, staging environments, and internal tools can stay in development status.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-dev-cap",
      text: "A development app can link up to 500 users in total, but once it links 50 users you have two weeks to apply for and receive production status before new links are frozen; only production status unfreezes it, and unlinking users does not.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "it can only be linked with up to 500 total Dropbox users ... once your app links 50 Dropbox users, you will have two weeks to apply for and receive production status approval before your app’s ability to link additional Dropbox users will be frozen",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote:
            "for apps that have been temporarily frozen, the only way to unfreeze your app is to apply for and receive production status ... Simply unlinking all of your users will not unfreeze your app.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-review-threshold",
      text: "You can apply for production at any time, but Dropbox does not review the request until the app has linked at least 50 users, unless you make a case in the Request early review field.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "While you may submit your request for production status anytime, it will not be reviewed until your app has linked with at least 50 Dropbox users",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote:
            "If you feel there’s a compelling reason for why your app should be reviewed ahead of time, please provide evidence and a detailed explanation under the Request early review field in the production status application form.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-apply",
      text: "Apps that break the branding guidelines or terms are rejected; you need an app icon and must describe how the app uses the API; a denied app gets feedback and can resubmit; a production app has no user limit.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "Before applying for production, make sure your app adheres to the developer branding guidelines and terms and conditions. It will be rejected if it doesn’t.",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote:
            "Before you apply, add an app icon on your app’s Branding tab. When you apply for production status, you’ll be prompted to supply additional information such as how your app uses the API.",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote:
            "When submitting an application, please be descriptive! The more info you provide when applying, the faster we may be able to approve your app once it reaches 50 linked Dropbox users.",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote: "Once your app is approved for production status, any number of Dropbox users can link to your app.",
          fetchedAt: READ,
        },
        {
          url: DBX_CONSOLE_DOC,
          quote:
            "Your app will undergo a production readiness review by Dropbox and will either be approved or denied. If your app is denied, feedback will be provided so that you can correct any issues and resubmit for production review.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-least-privilege",
      text: "Dropbox's production review checks that the app does not ask for broader access than its features need; planned features that need more access should be mentioned in the request.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "When applying for production, we’ll review that your app doesn’t request an unnecessarily broad permission based on the functionality provided by the app. If your app will require a broader permission based on functionality that is planned but not yet implemented, be sure to mention this in your production request.",
          fetchedAt: READ,
        },
        {
          url: DBX_OAUTH,
          quote:
            "Requesting more scope and content access than required may result in end users not accepting your OAuth request and could impact your app review process.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-wrapper-keys",
      text: "Dropbox says that if you provide software that wraps the Dropbox platform for other developers, those developers must still register their own Dropbox app key.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "if you provide software or services that wrap the DBX Platform for other developers to use, those developers must still sign up for their own Dropbox app key.",
          fetchedAt: READ,
        },
      ],
    },

    // Dropbox: app setup
    {
      id: "c-dbx-access-types",
      text: "A scoped app picks App folder (read and write in one dedicated folder) or Full Dropbox (every file); changing it later means deleting the app and creating a new one.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "A dedicated folder named after your app is created within the Apps folder of a user’s Dropbox. Your app gets read and write access to this folder only",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote: "You get full access to all the files and folders in a user’s Dropbox.",
          fetchedAt: READ,
        },
        {
          url: DBX_CONSOLE_DOC,
          quote:
            "If you need to change the access type of your app (e.g., moving from App folder to Full Dropbox), you’ll need to delete the existing app and create a new one with the desired access type.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-naming",
      text: "An app name must not include Dropbox, begin with drop or use DBX, DB or DfB, and once the app has production status the name can only be changed by request through Dropbox's developer contact page.",
      label: "official",
      sources: [
        {
          url: DBX_BRANDING,
          quote:
            "It can’t begin with “drop”, be similar to Dropbox in sound or spelling, or otherwise refer to Dropbox (for example, don’t use “DBX” or “DB” or “DfB”).",
          fetchedAt: READ,
        },
        {
          url: DBX_BRANDING,
          quote: "the name shouldn’t include the word “Dropbox” or any Dropbox product names.",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote: "Keep in mind that once your app has production status, you can’t change its name.",
          fetchedAt: READ,
        },
        {
          url: DBX_CONSOLE_DOC,
          quote:
            "If your app has been approved for production status and you need to make a name change, you’ll need to request it through the developer contact page.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-branding-tab",
      text: "The Branding tab takes a 64x64 and a 256x256 icon and a privacy policy URL; the logo appears on the consent page and must not look like Dropbox's; Dropbox expects an app-specific privacy policy and no implied partnership.",
      label: "official",
      sources: [
        {
          url: DBX_CONSOLE_DOC,
          quote: "Use this to choose a small (64x64) and a large (256x256) icon for your app.",
          fetchedAt: READ,
        },
        { url: DBX_CONSOLE_DOC, quote: "The URL of your app’s privacy policy.", fetchedAt: READ },
        {
          url: DBX_BRANDING,
          quote: "It shouldn’t include or look similar to any Dropbox logo or other Dropbox-related imagery.",
          fetchedAt: READ,
        },
        {
          url: DBX_BRANDING,
          quote: "Your app’s logo is shown to users on the app authorization page",
          fetchedAt: READ,
        },
        {
          url: DBX_DEV_GUIDE,
          quote:
            "Be sure to include a clear privacy policy that’s specific to your app and describes what your app will and won’t do with user data.",
          fetchedAt: READ,
        },
        {
          url: DBX_BRANDING,
          quote: "Don’t suggest that there’s a partnership or that Dropbox endorses your app.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-scopes-saved",
      text: "Scopes are ticked on the Permissions tab and saved with Save changes; saved changes do not affect access tokens already issued.",
      label: "official",
      sources: [
        {
          url: DBX_DEV_GUIDE,
          quote:
            "Scopes are selected on your app’s Permissions tab in the Developer Console. Click Save changes in the page header when you are done. Saved permission changes do not affect existing access tokens.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-scope-strings",
      text: "Dropbox's scope strings include account_info.read, files.metadata.read, files.content.read and files.content.write, as shown in the token response sample.",
      label: "official",
      sources: [
        {
          url: DBX_AUTHZ,
          quote: '"scope": "account_info.read files.content.read files.content.write files.metadata.read"',
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-scope-endpoints",
      text: "users/get_current_account is a POST to api.dropboxapi.com that needs account_info.read and returns the current user's account; files/list_folder needs files.metadata.read.",
      label: "official",
      sources: [
        {
          url: DBX_GET_ACCOUNT,
          quote: "POST https://api.dropboxapi.com/2/users/get_current_account",
          fetchedAt: READ,
        },
        {
          url: DBX_GET_ACCOUNT,
          quote: "Get information about the current user’s account. Required scope: account_info.read",
          fetchedAt: READ,
        },
        { url: DBX_LIST_FOLDER, quote: "Required scope: files.metadata.read", fetchedAt: READ },
      ],
    },
    {
      id: "c-dbx-redirect",
      text: "The redirect_uri must exactly match one registered under OAuth 2 on the Settings tab, localhost included, and must be HTTPS except for localhost.",
      label: "official",
      sources: [
        {
          url: DBX_AUTHZ,
          quote:
            "This must be the exact URI registered under OAuth 2 on your app’s Settings tab in the Developer Console; even ‘localhost’ must be listed if it is used for testing. All redirect URIs must be HTTPS except for localhost URIs.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-app-secret",
      text: "The app key and app secret are on the Settings tab; the secret stays hidden until you click Reveal app secret.",
      label: "official",
      sources: [
        {
          url: DBX_CONSOLE_DOC,
          quote: "The app secret stays hidden until you click Reveal app secret.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-pkce",
      text: "Dropbox supports PKCE with S256 (recommended) or plain; the Allow public clients toggle controls PKCE and the implicit grant, and Dropbox says to turn it off if you use neither; the OAuth guide says to send code_verifier 'instead of the client_id'. Flipping the toggle saves at once, with no confirmation prompt.",
      label: "official",
      sources: [
        {
          url: DBX_OAUTH,
          quote: "The code challenge method may be `S256` or `plain`. Using `S256` is the recommended approach.",
          fetchedAt: READ,
        },
        {
          url: DBX_OAUTH,
          quote:
            "The implicit grant is controlled by the Allow public clients toggle in the OAuth 2 section of your app’s Settings tab. The same toggle covers PKCE. If your app uses neither, it is safer to turn the toggle off.",
          fetchedAt: READ,
        },
        {
          url: DBX_OAUTH,
          quote: "pass the `code_verifier` with your generated value _instead of_ the `client_id`.",
          fetchedAt: READ,
        },
        {
          url: DBX_CONSOLE_DOC,
          quote: "The change saves immediately and there is no confirmation prompt.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-generated-token",
      text: "Generate access token on the Settings tab gives a short-lived token for your own account only; other users need the OAuth flow.",
      label: "official",
      sources: [
        {
          url: DBX_OAUTH,
          quote:
            "Keep in mind that this is only for your own account - you’ll need to use the standard OAuth flow to obtain access tokens for other users.",
          fetchedAt: READ,
        },
        {
          url: DBX_GET_ACCOUNT,
          quote: "You can generate a short-lived access token in the Developer Console",
          fetchedAt: READ,
        },
      ],
    },

    // Dropbox: OAuth endpoints and tokens
    {
      id: "c-dbx-endpoints",
      text: "The authorize page is https://www.dropbox.com/oauth2/authorize (open it in the system browser, not a web view); the token endpoint is a POST to https://api.dropboxapi.com/oauth2/token that takes the app key and secret as form fields or HTTP Basic auth. The curl examples on the same page call api.dropbox.com instead.",
      label: "official",
      sources: [
        { url: DBX_AUTHZ, quote: "URL Structure https://www.dropbox.com/oauth2/authorize", fetchedAt: READ },
        { url: DBX_AUTHZ, quote: "This web page should not be displayed in a web-view.", fetchedAt: READ },
        { url: DBX_AUTHZ, quote: "URL Structure https://api.dropboxapi.com/oauth2/token Method: POST", fetchedAt: READ },
        {
          url: DBX_AUTHZ,
          quote:
            "These can either be passed as `application/x-www-form-urlencoded` POST parameters (see parameters below) or via HTTP basic authentication.",
          fetchedAt: READ,
        },
        { url: DBX_AUTHZ, quote: "Example: code flow access token request curl https://api.dropbox.com/oauth2/token", fetchedAt: READ },
      ],
    },
    {
      id: "c-dbx-scope-param",
      text: "The scope parameter on the authorize URL asks for a subset of the app's ticked scopes, separated by spaces; without it, Dropbox asks for every ticked scope.",
      label: "official",
      sources: [
        {
          url: DBX_AUTHZ,
          quote:
            "Multiple scopes are separated by a space. If this parameter is omitted, the authorization page will request all scopes selected on the Permissions tab.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-offline",
      text: "token_access_type=offline adds a long-lived refresh token that does not expire on its own; the default is online (access token only), and a refresh returns no new refresh token.",
      label: "official",
      sources: [
        {
          url: DBX_OAUTH,
          quote:
            "you’ll need to include `token_access_type=offline` as a parameter on your Authorization URL in order to return a `refresh_token` inside your access token payload.",
          fetchedAt: READ,
        },
        {
          url: DBX_AUTHZ,
          quote: "If set to `online` then only a short-lived `access_token` will be returned. If omitted, this parameter defaults to `online`.",
          fetchedAt: READ,
        },
        {
          url: DBX_AUTHZ,
          quote:
            "This refresh token is long-lived and won’t expire automatically. It can be stored and re-used multiple times.",
          fetchedAt: READ,
        },
        {
          url: DBX_AUTHZ,
          quote:
            "This request won’t return a new refresh token since refresh tokens don’t expire automatically and can be reused repeatedly.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-dbx-short-lived",
      text: "Dropbox access tokens are short-lived (expires_in gives the lifetime in seconds; the sample shows 14400), long-lived tokens are deprecated, and tokens are opaque and can exceed 1 KB.",
      label: "official",
      sources: [
        {
          url: DBX_OAUTH,
          quote:
            "Dropbox access tokens are short lived, and will expire after a short period of time. The exact expiry time of an access token is returned by the /oauth2/token endpoint",
          fetchedAt: READ,
        },
        {
          url: DBX_OAUTH,
          quote: "In the past, the Dropbox API used only long-lived access tokens. These are now deprecated.",
          fetchedAt: READ,
        },
        {
          url: DBX_AUTHZ,
          quote: "`expires_in`_Integer_ The length of time in seconds that the access token will be valid for.",
          fetchedAt: READ,
        },
        { url: DBX_AUTHZ, quote: '"expires_in": 14400', fetchedAt: READ },
        {
          url: DBX_AUTHZ,
          quote: "Applications must support variable token size with tokens capable of exceeding 1KB.",
          fetchedAt: READ,
        },
      ],
    },

    // Composio
    {
      id: "c-composio-dropbox",
      text: "Composio's Dropbox toolkit uses OAuth2 and has a Composio-managed app; to bring your own, create a scoped app, and the default auth config requests openid, email, profile and read/write scopes for account_info, files.metadata, files.content, file_requests, sharing and contacts.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_DROPBOX,
          quote: "Auth: OAUTH2 ... Composio-managed OAuth available? Yes",
          fetchedAt: READ,
        },
        { url: COMPOSIO_DROPBOX, quote: "Click Create app and choose Scoped access", fetchedAt: READ },
        {
          url: COMPOSIO_DROPBOX,
          quote:
            "The default auth config requests `openid`, `email`, `profile`, and the read and write scopes for `account_info`, `files.metadata`, `files.content`, `file_requests`, `sharing`, and `contacts`",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-callback-disagree",
      text: "Composio's Dropbox page says to register https://backend.composio.dev/api/v1/auth-apps/add, but its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback; the dashboard shows the value for your own auth config.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_DROPBOX,
          quote:
            "add `https://backend.composio.dev/api/v1/auth-apps/add`. It must exactly match the `oauth_redirect_uri` field in your Composio auth config, or Dropbox rejects the OAuth flow.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_WHITE_LABEL,
          quote:
            "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio. Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote: "For OAuth toolkits, the dashboard shows the redirect URI to add in the provider's developer portal.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-managed-shared",
      text: "Composio's managed app is shared with other Composio customers, and moving from it to your own app means each user reconnects once.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "A Composio-managed app works in production. Its OAuth app is shared with other Composio customers, so you may run into shared provider rate limits as your usage grows.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote: "Managed connections keep working until you move them, and users reconnect once when you do, so an earlier move means fewer people to reconnect.",
          fetchedAt: READ,
        },
      ],
    },

    // Estimates and gaps
    {
      id: "c-est-console",
      text: "Creating the app, ticking scopes, adding a redirect URI and enabling additional users each take a few minutes in the App Console, and one test connection takes a little longer; nothing waits on Dropbox.",
      label: "estimate",
      estimateReason:
        "Three short App Console forms (Create app, Permissions, Settings), one button, and one consent click plus two read-only calls; nothing waits on Dropbox. Not timed by hand.",
    },
    {
      id: "c-est-production-prep",
      text: "Preparing the Branding tab, an app-specific privacy policy and the production request takes one to three hours; submitting it takes a further quarter to half an hour.",
      label: "estimate",
      estimateReason:
        "Two icons, a few Branding fields, a privacy-policy section and a written description of API use and access type; an agent can draft the text, but a person must review and publish it. Not timed by hand.",
    },
    {
      id: "c-cnv-review-time",
      text: "No official Dropbox page gives a production review time; the review starts only after 50 linked users.",
      label: "could-not-verify",
    },
    {
      id: "c-cnv-managed-status",
      text: "No source says whether Composio's managed Dropbox app has production status, or how Dropbox's development-status limits would apply to it.",
      label: "could-not-verify",
    },
    {
      id: "c-cnv-pkce-secret",
      text: "No source says whether Dropbox accepts a token request that sends both code_verifier and client_secret.",
      label: "could-not-verify",
    },
  ],

  docs: [
    {
      url: DBX_OAUTH,
      title: "OAuth guide",
      publisher: "Dropbox",
      summary:
        "How Dropbox scopes, App folder and Full Dropbox access, the code flow, PKCE and refresh tokens fit together. Start here.",
    },
    {
      url: DBX_AUTHZ,
      title: "Authorization (/oauth2/authorize and /oauth2/token)",
      publisher: "Dropbox",
      summary:
        "The exact endpoints, every authorize parameter (scope, token_access_type, PKCE) and the token request and response. Open it while writing the code.",
    },
    {
      url: DBX_DEV_GUIDE,
      title: "DBX Platform developer guide",
      publisher: "Dropbox",
      summary:
        "Development status, the 50-user and 500-user limits, how to apply for production and what the review checks. Read it before you launch to customers.",
    },
    {
      url: DBX_CONSOLE_DOC,
      title: "Developer Console tutorial",
      publisher: "Dropbox",
      summary:
        "A tour of the App Console's Settings, Permissions, Branding and Analytics tabs, with the exact field names.",
    },
    {
      url: DBX_BRANDING,
      title: "Developer branding guide",
      publisher: "Dropbox",
      summary: "Rules for your app name, logo and how you mention Dropbox. Breaking them gets a production request rejected.",
    },
    {
      url: DBX_GET_ACCOUNT,
      title: "users/get_current_account",
      publisher: "Dropbox",
      summary: "The cheap who-am-I call to test a new token, and the scope it needs.",
    },
    {
      url: DBX_LIST_FOLDER,
      title: "files/list_folder",
      publisher: "Dropbox",
      summary: "Lists a folder's contents: the usual first file call for an agent, and the scope it needs.",
    },
    {
      url: COMPOSIO_DROPBOX,
      title: "Dropbox (toolkit page)",
      publisher: "Composio",
      summary:
        "Composio's Dropbox toolkit: managed app, bring-your-own app steps and default scopes. Open it only if you connect through Composio.",
    },
    {
      url: COMPOSIO_MANAGED_VS_CUSTOM,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary: "What Composio's shared managed app gives you and what switching to your own app costs.",
    },
    {
      url: COMPOSIO_WHITE_LABEL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary: "Explains Composio's v3 callback URL versus the legacy v1 one. Open it when unsure which redirect URI to register.",
    },
  ],

  videos: [
    {
      youtubeId: "sednuxar1RE",
      title: "How To Build With Dropbox Webinar October 2020 | Dropbox API | Dropbox",
      channel: "Dropbox",
      official: true,
      note:
        "Dropbox's own October 2020 webinar on building with the Dropbox API. It is old: the docs have moved to docs.dropboxapi.com, the App Console has changed, and long-lived tokens are now deprecated, so follow this guide for tokens and production approval.",
      checkedOn: READ,
    },
    {
      youtubeId: "YpmEkNJubHA",
      title: "OAuth 2.0 Authorization Flow using the Dropbox API and Postman",
      channel: "Valentin Despa",
      official: false,
      note:
        "A third-party walkthrough of Dropbox's authorization-code flow in Postman, useful to see the authorize URL and token exchange done by hand. Not from Dropbox and not watched end to end for this guide; don't expect it to cover token_access_type=offline or production status.",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://www.dropbox.com/oauth2/authorize",
    tokenUrl: "https://api.dropboxapi.com/oauth2/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: { token_access_type: "offline" },
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "optional",
    pkce: "supported",
    firstCall: {
      method: "POST",
      url: "https://api.dropboxapi.com/2/users/get_current_account",
      what: "the connected user's account_id, name, email and account type (a POST with no body; needs account_info.read)",
    },
    notes: [
      "You only get a refresh_token when the authorize URL has token_access_type=offline; the default is online, which returns an access token alone.",
      "Access tokens are short-lived: read expires_in from the token response (Dropbox's sample shows 14400 seconds) and refresh before it runs out.",
      "Refreshing returns a new access token but no new refresh token. Keep the original: it does not expire until the user or your app revokes it.",
      "The token endpoint accepts the app key and secret as form fields (as this code does) or HTTP Basic auth.",
      "PKCE is for public clients: Dropbox's PKCE token request sends code_verifier with client_id and no secret. This code sends both the verifier and the secret; no page confirms that combination. The Allow public clients toggle covers PKCE: keep it on while the code sends PKCE, or turn it off and drop the PKCE lines (a server app keeps the secret, so it can).",
      "The redirect_uri must exactly match one on the Settings tab, and must be HTTPS except for localhost.",
      "Use api.dropboxapi.com for the token endpoint: the reference's curl examples say api.dropbox.com, but its URL Structure says api.dropboxapi.com.",
      "Tokens are opaque and can be longer than 1 KB, so don't store them in a short database column.",
    ],
    claimIds: [
      "c-dbx-endpoints",
      "c-dbx-scope-param",
      "c-dbx-offline",
      "c-dbx-short-lived",
      "c-dbx-pkce",
      "c-cnv-pkce-secret",
      "c-dbx-redirect",
      "c-dbx-scope-endpoints",
    ],
  },

  composio: {
    toolkitSlug: "DROPBOX",
    toolkitDocsUrl: COMPOSIO_DROPBOX,
    authSchemes: ["OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: ["Client ID (App key)", "Client Secret (App secret)", "Scopes", "Redirect URI (oauth_redirect_uri)"],
    note:
      "Copy the redirect URI from your own Dropbox auth config, add exactly that value under Redirect URIs on the app's Settings tab, and set oauth_redirect_uri to the same value. Composio's Dropbox page prints /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback. Composio's default scope list includes openid, email, profile, sharing, file requests and contacts: tick the same boxes on the Permissions tab, or trim the auth config to what you ticked.",
    claimIds: ["c-composio-dropbox", "c-callback-disagree"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "Dropbox needs no approval to start, so use your own app from day one: it links your own account at once and, after Enable additional users, up to 500 users.",
      "If you tried tools on Composio's managed app, switch before real users connect: Dropbox expects each product that wraps its platform to have its own app key.",
    ],
    switchCost: ["Every user who connected through Composio's managed app has to reconnect once"],
    claimIds: ["c-dbx-dev-status", "c-dbx-dev-cap", "c-dbx-wrapper-keys", "c-composio-managed-shared"],
  },

  guidance: [
    {
      title: "App folder or Full Dropbox?",
      items: [
        "App folder: the app reads and writes one folder named after it, inside the user's Apps folder. Best when the agent saves its own output.",
        "Full Dropbox: every file and folder. Needed when the agent must find or read files users already have.",
        "You cannot switch later without deleting the app and creating a new one, so every user would connect again.",
        "The production review checks that the access you ask for matches your features, so don't pick Full Dropbox just in case.",
      ],
      claimIds: ["c-dbx-access-types", "c-dbx-least-privilege"],
    },
    {
      title: "Plan around the 50-user clock",
      items: [
        "Development status: your own account at once; up to 500 users once you click Enable additional users.",
        "The 50th linked user starts a two-week window. Without production status by then, new users cannot link, and only approval unfreezes the app.",
        "Dropbox does not review before 50 users, so submit early with a full description, and use Request early review if you have a real reason to go first.",
      ],
      claimIds: ["c-dbx-dev-status", "c-dbx-dev-cap", "c-dbx-review-threshold"],
    },
    {
      title: "What the production review looks at",
      items: [
        "Branding guide and developer terms: a name or logo that refers to Dropbox gets the app rejected.",
        "An app icon on the Branding tab, and a privacy policy URL.",
        "A clear privacy policy written for this app.",
        "Access no broader than your features need; mention planned features that need more.",
        "Your answer to how the app uses the API: Dropbox says more detail may speed up approval.",
        "Pick the final name before you apply: once in production, only Dropbox's developer contact page can change it.",
      ],
      claimIds: ["c-dbx-apply", "c-dbx-branding-tab", "c-dbx-least-privilege", "c-dbx-naming"],
    },
  ],

  gotchas: [
    {
      title: "Dropbox reviews nothing before 50 users, then gives you two weeks",
      detail:
        "You can apply for production at any time, but the request is not reviewed until 50 users have linked. From the 50th user you have two weeks to apply and be approved, or new links freeze, and no official page says how long the review takes. Submit before you reach 50, and ask for an early review if a launch depends on it.",
      claimIds: ["c-dbx-review-threshold", "c-dbx-dev-cap", "c-cnv-review-time"],
    },
    {
      title: "No refresh token unless you ask for offline access",
      detail:
        "token_access_type defaults to online, which returns only a short-lived access token, so a background agent stops working once it expires. Add token_access_type=offline to the authorize URL, and keep the refresh token: refreshing does not return a new one.",
      claimIds: ["c-dbx-offline", "c-dbx-short-lived"],
    },
    {
      title: "Dropbox's own docs give two hosts for the token endpoint",
      detail:
        "The authorization reference's URL Structure says https://api.dropboxapi.com/oauth2/token, but its curl examples call https://api.dropbox.com/oauth2/token. Use api.dropboxapi.com, as the URL Structure says.",
      claimIds: ["c-dbx-endpoints"],
    },
    {
      title: "The OAuth guide's PKCE line says client_id where it seems to mean the secret",
      detail:
        "The OAuth guide says to send code_verifier 'instead of the client_id', but the authorization reference's PKCE token request sends code_verifier with client_id and no client_secret. Read it as: send the verifier instead of the secret. Whether Dropbox also accepts the verifier and the secret together, as the generated code does, is not documented.",
      claimIds: ["c-dbx-pkce", "c-cnv-pkce-secret"],
    },
    {
      title: "Ticking a new scope does not upgrade existing connections",
      detail:
        "Saved permission changes do not affect tokens already issued. If you add a scope later, users must authorize again to get it.",
      claimIds: ["c-dbx-scopes-saved"],
    },
    {
      title: "Composio's default scopes are wider than most agents need, and its docs give two callback URLs",
      detail:
        "Composio's default Dropbox auth config asks for openid, email, profile and read and write on account info, file metadata, file content, file requests, sharing and contacts. Trim it to what the agent uses, since Dropbox's review checks breadth. Its Dropbox page says to register /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback: copy the value your own auth config shows.",
      claimIds: ["c-composio-dropbox", "c-callback-disagree", "c-dbx-least-privilege"],
    },
  ],

  couldNotVerify: [
    "How long Dropbox's production review takes. No official page gives a time, and the review does not start until 50 users have linked.",
    "Whether Composio's managed Dropbox app has production status, and so whether it can serve more than 500 users. Composio's toolkit page does not say.",
    "Whether Composio asks Dropbox for offline access (token_access_type=offline) when you bring your own app. Its Dropbox page does not mention it; check that a connection still works after the first access token expires.",
    "Whether Dropbox's token endpoint accepts both code_verifier and client_secret in one request, as the generated code sends. Dropbox's PKCE examples send only client_id with the verifier.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
