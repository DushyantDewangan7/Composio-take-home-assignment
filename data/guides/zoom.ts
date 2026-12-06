import type { GuideInput } from "../../lib/guide-schema";

/**
 * Zoom: easy inside your own Zoom account, very hard for customers' accounts.
 * A General app works at once for users on the developer's own Zoom account, with
 * development credentials. Any other account needs either a published Marketplace app
 * (functional and security review, no official end-to-end timeline) or a beta
 * authorization URL (security documents, 3-4 business days, at most 100 user-level
 * installs for up to 90 days). Development and production credentials differ, and
 * Composio's steps do not say which one to paste.
 * Built from official pages read on 2026-12-06. Not tested by hand yet.
 */

const READ = "2026-12-06";

const COMPOSIO_ZOOM = "https://docs.composio.dev/toolkits/zoom.md";
const COMPOSIO_MANAGED_VS_CUSTOM = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const COMPOSIO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const ZOOM_CREATE = "https://developers.zoom.us/docs/integrations/create/";
const ZOOM_OAUTH = "https://developers.zoom.us/docs/integrations/oauth/";
const ZOOM_PKCE = "https://developers.zoom.us/docs/integrations/PKCE/";
const ZOOM_SCOPES = "https://developers.zoom.us/docs/integrations/oauth-scopes-overview/";
const ZOOM_SCOPES_GRANULAR = "https://developers.zoom.us/docs/integrations/oauth-scopes-granular/";
const ZOOM_ERRORS = "https://developers.zoom.us/docs/integrations/oauth-error-messages/";
const ZOOM_END_USER_AUTH = "https://developers.zoom.us/docs/integrations/end-user-auth/";
const ZOOM_BEFORE_BUILD = "https://developers.zoom.us/docs/build-flow/before-you-build/";
const ZOOM_DISTRIBUTE = "https://developers.zoom.us/docs/distribute/";
const ZOOM_SHARING = "https://developers.zoom.us/docs/distribute/sharing-private-and-beta-apps/";
const ZOOM_AUTH_URL_FAQ = "https://developers.zoom.us/docs/distribute/app-submission/authorization-url-faq/";
const ZOOM_REVIEW_PROCESS = "https://developers.zoom.us/docs/distribute/app-review-process/";
const ZOOM_PUBLISH = "https://developers.zoom.us/docs/build-flow/publish/";
const ZOOM_REJECTIONS = "https://developers.zoom.us/docs/distribute/app-submission/common-rejection-issues/";
const ZOOM_UPDATING = "https://developers.zoom.us/docs/distribute/published-apps/updating/";
const ZOOM_REVIEW_BLOG = "https://developers.zoom.us/blog/how-long-does-app-review-take/";

const guide = {
  id: "zoom",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Zoom",
    provider: "Zoom",
    homepage: "https://zoom.us",
    developerPortal: "https://marketplace.zoom.us/develop/create",
    docsHome: "https://developers.zoom.us/docs/integrations/",
  },
  oneLiner:
    "Easy on your own Zoom account: a General app works there at once with no review. Very hard for customers' accounts: an unpublished app only works inside your own account, so you need Marketplace review (functional plus security, no official end-to-end timeline) or a beta link capped at 100 users for up to 90 days.",
  lastChecked: READ,

  useCases: [
    {
      id: "own-meetings",
      label: "Schedule and manage meetings on my own (or my team's) Zoom account",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "A user-managed General app with development credentials. You and other users on your own Zoom account can connect it at once, with no Zoom review. Each person connects their own Zoom user, and the agent sees only that user's meetings.",
      scopes: [
        {
          name: "user:read:user",
          purpose: "Read the connected user's profile (GET /v2/users/me): the cheap first call that proves the token works.",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "meeting:read:list_meetings",
          purpose: "List the user's scheduled meetings.",
          claimIds: ["c-zoom-scope-strings"],
        },
        {
          name: "meeting:read:meeting",
          purpose: "Read one meeting's details (time, join link, settings).",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "meeting:write:meeting",
          purpose: "Create a meeting for the user.",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "meeting:update:meeting",
          purpose: "Reschedule or change an existing meeting.",
          claimIds: ["c-zoom-scope-strings"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio has a managed Zoom app, and its default scope set names meeting:read:meeting, meeting:write:meeting and user:read:user. No page lists the rest of its scopes, and you do not need it here: your own app works on your own account the same day.",
        test: "Connect once with managed auth, read the scopes on Zoom's consent screen, then run ZOOM_LIST_MEETINGS and ZOOM_CREATE_A_MEETING.",
        claimIds: ["c-composio-managed", "c-composio-scopes"],
      },
      stepIds: ["start-auth-config", "create-general-app", "finish-auth-config", "connect-test-user", "share-in-account"],
      keywords: [
        "schedule meetings",
        "create zoom meeting",
        "reschedule meeting",
        "list my meetings",
        "my calendar",
        "internal tool",
        "our zoom account",
        "meeting assistant",
        "book a call",
      ],
    },
    {
      id: "company-recordings",
      label: "Read recordings, transcripts and summaries across my company's Zoom account",
      whoConnects: "team",
      access: "read",
      summary:
        "An admin-managed General app with :admin scopes, added once by an admin of your own Zoom account so the agent can read every user's cloud recordings and transcripts. No Zoom review, because it never leaves your account. Composio's managed app does not request these admin scopes, so this path needs your own app.",
      scopes: [
        {
          name: "user:read:list_users:admin",
          tier: "admin",
          purpose: "List the users on the account, so the agent can walk each user's recordings.",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "cloud_recording:read:list_user_recordings:admin",
          tier: "admin",
          purpose: "List any user's cloud recordings.",
          claimIds: ["c-zoom-scope-strings"],
        },
        {
          name: "cloud_recording:read:meeting_transcript:admin",
          tier: "admin",
          purpose: "Read a meeting's transcript.",
          claimIds: ["c-zoom-scope-strings"],
        },
        {
          name: "meeting:read:summary:admin",
          tier: "admin",
          purpose: "Read a meeting's AI Companion summary (the host needs a paid plan with summaries turned on).",
          claimIds: ["c-zoom-scope-strings"],
        },
      ],
      managedCovers: {
        value: "no",
        note:
          "Composio's own tool docs say the admin user-listing scopes are not in its default Zoom scopes, and a managed config can only use scopes Composio's app already requests. Use your own admin-managed app.",
        claimIds: ["c-composio-scopes", "c-composio-managed-shared"],
      },
      stepIds: ["start-auth-config", "create-general-app", "finish-auth-config", "admin-connects"],
      keywords: [
        "recordings",
        "transcripts",
        "meeting summaries",
        "all users",
        "company-wide",
        "account admin",
        "meeting notes",
        "compliance archive",
        "sales call analysis",
      ],
    },
    {
      id: "customers-meetings",
      label: "Let customers connect their own Zoom accounts",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "A user-managed General app published on the Zoom App Marketplace (listed or unlisted). Until it is published, only users on your own Zoom account can add it. Publishing means a functional review and a security review with no official end-to-end timeline. After approval you switch Composio to the production credentials.",
      scopes: [
        {
          name: "user:read:user",
          purpose: "Read the connected user's profile (GET /v2/users/me).",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "meeting:read:list_meetings",
          purpose: "List the user's scheduled meetings.",
          claimIds: ["c-zoom-scope-strings"],
        },
        {
          name: "meeting:write:meeting",
          purpose: "Create a meeting for the user.",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "cloud_recording:read:list_user_recordings",
          purpose: "List the user's own cloud recordings (needs a paid plan with cloud recording).",
          claimIds: ["c-zoom-scope-strings"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio offers a managed Zoom app, but no page says whether it is published for accounts outside Composio's own or which scopes it holds beyond the examples on the toolkit page. If it works, users see Composio's name on Zoom's consent screen.",
        test: "Connect a Zoom account that is not on your company's Zoom account with managed auth, read the scopes on the consent screen, then run ZOOM_LIST_MEETINGS and ZOOM_CREATE_A_MEETING.",
        claimIds: ["c-composio-managed", "c-composio-scopes", "c-cnv-managed-app"],
      },
      stepIds: [
        "start-auth-config",
        "create-general-app",
        "finish-auth-config",
        "connect-test-user",
        "prepare-listing",
        "submit-for-review",
        "marketplace-review",
        "go-live-production",
      ],
      keywords: [
        "customers",
        "multi-tenant",
        "saas",
        "public app",
        "zoom marketplace",
        "publish",
        "any zoom user",
        "customer meetings",
        "meeting bot for customers",
      ],
    },
    {
      id: "beta-pilot",
      label: "Pilot with a few customer accounts before the Marketplace review (beta link)",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Share a beta authorization URL with up to 100 external users (10 for admin-managed apps) for 4 weeks, renewable twice (90 days in all). Zoom must approve the link first, and the request needs security documents: SSDLC, SAST and DAST results, your privacy policy and three more policies.",
      scopes: [
        {
          name: "user:read:user",
          purpose: "Read the connected user's profile (GET /v2/users/me).",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
        {
          name: "meeting:read:list_meetings",
          purpose: "List the user's scheduled meetings.",
          claimIds: ["c-zoom-scope-strings"],
        },
        {
          name: "meeting:write:meeting",
          purpose: "Create a meeting for the user.",
          claimIds: ["c-zoom-scope-strings", "c-composio-scopes"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio offers a managed Zoom app, but no page says whether it works for accounts outside Composio's own. Test it before you spend days on security documents for a beta link.",
        test: "Connect a Zoom account that is not on your company's Zoom account with managed auth, read the scopes on the consent screen, then run ZOOM_LIST_MEETINGS and ZOOM_CREATE_A_MEETING.",
        claimIds: ["c-composio-managed", "c-cnv-managed-app"],
      },
      stepIds: [
        "start-auth-config",
        "create-general-app",
        "finish-auth-config",
        "connect-test-user",
        "prepare-security-docs",
        "beta-url-review",
        "share-beta-url",
      ],
      keywords: [
        "pilot",
        "beta",
        "design partners",
        "early customers",
        "before publishing",
        "authorization url",
        "test with customers",
        "few external users",
      ],
    },
  ],
  defaultUseCase: "customers-meetings",

  steps: [
    {
      id: "start-auth-config",
      title: "Start a Zoom auth config in Composio and copy its redirect URI",
      actor: "you",
      gate: "none",
      detail:
        "Open a new Zoom auth config with your own credentials and copy the redirect URI the form shows. Composio's pages print two different callback URLs, so register the value your own form shows.",
      substeps: [
        "In the Composio dashboard, go to Auth Configs, click Create Auth Config, and select Zoom.",
        "Set the authentication type to OAuth2 and choose Use your own developer authentication.",
        "Copy the redirect URI the form shows. Keep the tab open: you paste the Client ID and Client Secret here in a later step.",
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio Zoom toolkit page", url: COMPOSIO_ZOOM },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-est-composio-setup" },
      youMust: "Sign in to Composio.",
      ifBlocked: [
        {
          symptom: "You are not sure which callback URL to register on Zoom.",
          cause: "Composio's Zoom page shows the v1 URL, while its white-labeling guide says to use the v3 URL.",
          fix: "Register exactly the value your auth config shows, in both the OAuth Redirect URL and the OAuth allow list, and set oauth_redirect_uri to the same value.",
          claimIds: ["c-callback-disagree", "c-zoom-redirect-allowlist"],
        },
      ],
      claimIds: ["c-callback-disagree", "c-composio-zoom-steps"],
    },
    {
      id: "create-general-app",
      title: "Create a General app on the Zoom App Marketplace",
      actor: "you",
      gate: "none",
      detail:
        "Create the app your users will see on Zoom's consent screen, choose who manages it, register the redirect URL and pick the scopes. There is no review to create it or to use it on your own account. Zoom enables no scopes by default.",
      substeps: [
        "Sign in to the Zoom App Marketplace as the account owner, an admin, or a user with the Zoom for developers role. In the lower-left navigation pane click Developer; on Created apps click Develop > Build an app; select General app and click Create.",
        "Basic Information: rename the app with the pencil icon (it starts with a generic name). Under Select how the app is managed, choose User-managed for paths where each person connects their own Zoom user, or Admin-managed for the company-wide recordings path (admin scopes).",
        "App Credentials: copy the Client ID and Client Secret shown on the Development tab. Production credentials are different; you use them only after publishing or for a beta link.",
        "OAuth Information: set OAuth Redirect URL to the redirect URI from your Composio auth config, and add the same URL under OAuth allow lists (required). Use Strict Mode URL is optional: it allows only exact matches.",
        "Scopes: click + Add Scopes, pick the granular scopes your path lists, then fill in Scope Description for each one: reviewers read these.",
        "Leave Features > Access > Event Subscription off unless your own backend will receive Zoom webhooks.",
      ],
      links: [
        { label: "Zoom App Marketplace: build an app", url: "https://marketplace.zoom.us/develop/create" },
        { label: "Zoom docs: Create an OAuth app", url: ZOOM_CREATE },
        { label: "Zoom docs: Granular scopes reference", url: ZOOM_SCOPES_GRANULAR },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-zoom-app" },
      agentCan: "Pick the smallest set of granular scopes for the tools your agent calls and draft a Scope Description for each.",
      youMust:
        "Sign in to the Zoom App Marketplace and paste the client secret into Composio yourself. Never paste it into chat or a coding agent.",
      ifBlocked: [
        {
          symptom: "There is no Developer link, or you cannot build an app.",
          cause: "Your Zoom user is not the owner or an admin and does not have the Zoom for developers role.",
          fix: "Ask an admin to open User Management > Roles > Role Settings > Advanced features in the Zoom web portal and tick View and Edit for Zoom for developers on your role.",
          claimIds: ["c-zoom-general-app"],
        },
        {
          symptom: "You cannot find an admin scope (one ending in :admin) in the scope picker.",
          cause: "The app is user-managed. The management type decides which scopes the app can use.",
          fix: "Switch Select how the app is managed to Admin-managed, then reconfirm the selected features and scopes.",
          claimIds: ["c-zoom-general-app", "c-zoom-scopes-granular"],
        },
      ],
      claimIds: [
        "c-zoom-general-app",
        "c-zoom-dev-prod-credentials",
        "c-zoom-redirect-allowlist",
        "c-zoom-scopes-granular",
        "c-composio-zoom-steps",
      ],
    },
    {
      id: "finish-auth-config",
      title: "Paste the development credentials into Composio and trim the scopes",
      actor: "you",
      gate: "none",
      detail:
        "Paste the Development Client ID and Client Secret into the auth config, check the redirect URI is exactly the one you registered on Zoom, and make the scope list match the scopes on your Zoom app.",
      substeps: [
        "Paste the Client ID and Client Secret from the Development tab.",
        "Check that oauth_redirect_uri is exactly the OAuth Redirect URL you registered on Zoom.",
        "Click Create Zoom Auth Config. On Manage Auth Config, edit the Scopes field so it lists the same granular scopes you added on Zoom, and nothing else.",
        'Copy the auth config\'s ac_ ID. In your code, pass it when you create each session: authConfigs: { zoom: "ac_..." } (auth_configs in Python). Toolkits you leave out keep using Composio\'s managed app.',
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio: Managed vs custom auth", url: COMPOSIO_MANAGED_VS_CUSTOM },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-composio-setup" },
      youMust: "Paste the client secret yourself.",
      ifBlocked: [
        {
          symptom: "Zoom shows an error page instead of the consent screen, or the token exchange fails with error 4709.",
          cause: "The redirect URI Composio sends differs from the OAuth Redirect URL or allow list on your Zoom app.",
          fix: "Make oauth_redirect_uri and Zoom's OAuth Redirect URL identical, character for character, and add the same URL to the OAuth allow list.",
          claimIds: ["c-callback-disagree", "c-zoom-redirect-allowlist", "c-zoom-oauth-errors"],
        },
      ],
      claimIds: ["c-composio-zoom-steps", "c-composio-scopes", "c-composio-managed-shared"],
    },
    {
      id: "connect-test-user",
      title: "Connect your own Zoom user and run one read-only tool",
      actor: "you",
      gate: "none",
      detail:
        "Connect a Zoom user on your own account through the new auth config and run one read-only tool. This works before any review, because users on the developer's own Zoom account can add an unpublished app.",
      substeps: [
        "In the auth config, click Connect Account, enter a user ID, click Allow on Zoom's authorization screen, and confirm the account shows as Active.",
        "Run one read-only tool, such as ZOOM_GET_USER with user_id me or ZOOM_LIST_MEETINGS.",
        "Zoom's own alternative: on the app's Local Test page, click Add App Now and then Allow. That adds the app for your user outside Composio, and counts as a second authorization (see If blocked).",
      ],
      links: [
        { label: "Composio Zoom toolkit page", url: COMPOSIO_ZOOM },
        { label: "Zoom docs: Test and preview your app", url: ZOOM_CREATE },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-composio-setup" },
      agentCan:
        "Write the script that creates a session with authConfigs set to your ac_ ID, starts the connection, waits for it, and runs one read-only tool.",
      youMust: "Click Allow on Zoom's authorization screen.",
      ifBlocked: [
        {
          symptom: "A colleague on another Zoom account cannot add the app.",
          cause: "An unpublished app can only be added by members of the developer's own Zoom account.",
          fix: "Test with users on your own Zoom account. For anyone else, follow the beta link path or publish the app.",
          claimIds: ["c-zoom-unpublished-access"],
        },
        {
          symptom: "The connection worked, then calls fail with error 4741 (token revoked).",
          cause: "The same Zoom user authorized the app again (for example a second Composio connection or a Local Test add), and Zoom keeps only the last token.",
          fix: "Keep one connection per Zoom user for each app. Delete the extra connected account and reconnect once.",
          claimIds: ["c-zoom-oauth-errors"],
        },
      ],
      claimIds: ["c-zoom-unpublished-access", "c-composio-zoom-steps", "c-composio-managed-shared"],
    },
    {
      id: "share-in-account",
      title: "Let others on your Zoom account connect",
      actor: "you",
      gate: "none",
      detail:
        "Teammates on the same Zoom account connect through your product's Composio connect flow, just as you did. If you want the app in your account's own Marketplace instead, publish it for Users within my Zoom account: that audience skips the standard Marketplace review.",
      substeps: [
        "Send teammates your product's connect flow; each one clicks Allow on Zoom's screen once.",
        "Zoom's alternative: on the Local Test page, under Authorization URL, click Generate and then Copy, and share that link inside your account.",
        "Optional: under Publish, choose the audience Users within my Zoom account to list the app only inside your account.",
      ],
      links: [
        { label: "Zoom docs: Sharing private and beta apps", url: ZOOM_SHARING },
        { label: "Zoom docs: Before you start (app types)", url: ZOOM_BEFORE_BUILD },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-composio-setup" },
      ifBlocked: [
        {
          symptom: "A teammate's user is on a different Zoom account (for example a subsidiary or a contractor).",
          cause: "Private apps can only be shared with members of your own Zoom account.",
          fix: "Use the beta link path for them, or add them to your Zoom account.",
          claimIds: ["c-zoom-unpublished-access"],
        },
      ],
      claimIds: ["c-zoom-unpublished-access"],
    },
    {
      id: "admin-connects",
      title: "Have a Zoom admin connect the admin-managed app",
      actor: "you",
      gate: "none",
      detail:
        "Admin scopes can only be granted by a user with the matching admin permissions. An owner or admin of your Zoom account connects once through Composio, and the agent then reads recordings across the account.",
      substeps: [
        "Ask a Zoom account owner or admin to open your product's connect flow (or the auth config's Connect Account) and click Allow.",
        "Confirm the account shows as Active, then run ZOOM_LIST_USERS and one recordings tool such as ZOOM_LIST_ALL_RECORDINGS.",
      ],
      links: [{ label: "Zoom docs: End user authorization", url: ZOOM_END_USER_AUTH }],
      effortMinutes: { min: 5, max: 15, claimId: "c-est-composio-setup" },
      youMust: "Get a Zoom account admin to click Allow.",
      ifBlocked: [
        {
          symptom: "ZOOM_LIST_USERS fails with a scope error.",
          cause: "The connection lacks user:read:list_users:admin, which Composio's default Zoom scopes do not include.",
          fix: "Add user:read:list_users:admin to both the Zoom app's scopes and the auth config's Scopes field, then have the admin reconnect.",
          claimIds: ["c-composio-scopes", "c-zoom-scope-strings"],
        },
        {
          symptom: "A non-admin clicked Allow and the admin scopes were not granted.",
          cause: "Apps with admin scopes must be authorized by a user with the matching account-level permissions.",
          fix: "Have an owner or admin connect instead.",
          claimIds: ["c-zoom-preapproval"],
        },
      ],
      claimIds: ["c-zoom-preapproval", "c-zoom-general-app"],
    },
    {
      id: "prepare-listing",
      title: "Prepare the listing, policies, test plan and technical design",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "A public app needs a complete listing: descriptions, a privacy policy, terms of use, user documentation and a support URL on domains you own, a deauthorization endpoint, a test plan for every scope, and the Technical Design section. An agent can draft most of the text.",
      substeps: [
        "Production tab > App Listing: short and long description, images, and the Links section (Privacy Policy, Terms of Use, Documentation, Support URL). All must be on domains your company owns, not Google Drive or Dropbox.",
        "Documentation: how to add the app, how to use each feature, and how to remove it and what removal does.",
        "Deauthorization: set the deauthorization notification endpoint and delete the user's data when Zoom sends app_deauthorized.",
        "Technical Design: describe your stack, architecture, security controls and how you use data from each Zoom scope.",
        "Write a test plan that walks a reviewer through every scope, and create a test account for the reviewer.",
      ],
      links: [
        { label: "Zoom docs: Common reasons for app submission rejection", url: ZOOM_REJECTIONS },
        { label: "Zoom docs: App distribution", url: ZOOM_DISTRIBUTE },
      ],
      effortMinutes: { min: 480, max: 1440, claimId: "c-est-publish-prep" },
      agentCan:
        "Draft the descriptions, user documentation, test plan and Technical Design answers from your codebase, and build the deauthorization webhook handler.",
      agentPrompt:
        "We are publishing a Zoom General app (user-managed OAuth) on the Zoom App Marketplace. From our codebase, draft: (1) a short and a long listing description with a short feature list; (2) user documentation with three sections: adding the app, using each feature, removing the app and what removal does; (3) a step-by-step test plan that exercises every scope we request (list them from our Zoom app config) using a test account; (4) answers for Zoom's Technical Design section: stack, architecture, where tokens are stored and how they are encrypted, and what data we read with each scope. Also add a POST endpoint for Zoom's app_deauthorized event that verifies the request with the app's secret token and deletes all data for that Zoom user. Do not invent security controls we do not have; mark anything you are unsure of with TODO.",
      youMust: "Publish the privacy policy and terms on your own domain and check every claim the agent drafted.",
      ifBlocked: [
        {
          symptom: "Zoom rejects the submission for its links or documentation.",
          cause: "Policies or docs are hosted on a third-party file platform, or the docs lack add, use or remove instructions.",
          fix: "Host them on your own domain and add the missing sections, then resubmit.",
          claimIds: ["c-zoom-publish-requirements"],
        },
      ],
      claimIds: ["c-zoom-publish-requirements", "c-zoom-review-phases"],
    },
    {
      id: "submit-for-review",
      title: "Verify your domains and submit the app for review",
      actor: "you",
      gate: "terms-agreement",
      detail:
        "On the Publish page, choose the External Zoom users audience, verify each domain the app uses, add the test plan and test account, accept the Marketplace Developer Agreement and submit. New apps are submitted with the production client ID.",
      substeps: [
        "Publish > Audience: choose External Zoom users. For discoverability choose Publish my app to the Zoom App Marketplace, or Set my app as Unlisted to share it only by link. Both are reviewed.",
        "Verify Domains: click Verify for each domain (privacy policy, terms, OAuth redirect, webhook) and use a TXT record, an HTML file, a meta tag, or Request manual approval from Zoom support.",
        "Release notes for app reviewer: link the test plan. Test account and credentials: add the reviewer's login.",
        "App activation: choose Activate my app immediately after it is approved, or I will manually activate my app.",
        "Read the Marketplace Developer Agreement, confirm, and submit.",
      ],
      links: [
        { label: "Zoom docs: Publish", url: ZOOM_PUBLISH },
        { label: "Zoom docs: App review process", url: ZOOM_REVIEW_PROCESS },
      ],
      effortMinutes: { min: 30, max: 90, claimId: "c-est-publish-prep" },
      youMust: "Prove you own your domains, accept the Marketplace Developer Agreement, and press Submit.",
      ifBlocked: [
        {
          symptom: "The Publish page shows only a list of fields and no submit options.",
          cause: "Required fields are incomplete; the page stays limited until they are all filled.",
          fix: "Click each listed field, complete it, and come back.",
          claimIds: ["c-zoom-publish-requirements"],
        },
        {
          symptom: "The submission is rejected for using the wrong client ID.",
          cause: "A first-time (Create) submission must use the production client ID; updates use the development client ID.",
          fix: "Resubmit with the production client ID.",
          claimIds: ["c-zoom-dev-prod-credentials"],
        },
        {
          symptom: "You cannot verify the Composio domain in your OAuth redirect URL.",
          cause: "Domain validation reads the redirect URL among other fields, and you do not control backend.composio.dev.",
          fix: "Choose Request manual approval from Zoom support for that domain and explain that Composio receives the OAuth callback for your app.",
          estimateReason:
            "Zoom lists manual approval for when you cannot change a domain's host, server or homepage; no page covers a third-party callback domain specifically.",
        },
      ],
      claimIds: ["c-zoom-publish-requirements", "c-zoom-dev-prod-credentials", "c-zoom-review-phases"],
    },
    {
      id: "marketplace-review",
      title: "Zoom reviews the app (functional, then security)",
      actor: "provider",
      gate: "review",
      detail:
        "Zoom's Marketplace team checks the listing, usability and compliance, then the security team tests the app and checks every scope is needed. Notes come back in the app's status panel; each reply means resubmitting. No official page gives an end-to-end time.",
      substeps: [
        "Watch the speech-bubble icon in the app status panel and your email for review notes.",
        "Answer or acknowledge every note, fix what is asked, and resubmit from the App Submission page.",
        "Expect to be asked to drop any scope the test plan does not exercise.",
      ],
      links: [
        { label: "Zoom docs: App review process", url: ZOOM_REVIEW_PROCESS },
        { label: "Zoom developer blog: How long does app review take?", url: ZOOM_REVIEW_BLOG },
      ],
      wait: { min: null, max: null, known: false, claimIds: ["c-zoom-review-time"] },
      ifBlocked: [
        {
          symptom: "The security review fails, or reviewers ask you to remove scopes.",
          cause: "Zoom checks that the app requests only the minimum scopes and tests it against common web risks.",
          fix: "Remove unused scopes on both the Zoom app and the Composio auth config, fix the reported issues, and resubmit.",
          claimIds: ["c-zoom-review-phases"],
        },
        {
          symptom: "The review drags on with repeated questions.",
          cause: "Review time grows with unclear scopes, a confusing UI, or unclear listing information.",
          fix: "Rewrite the Scope Descriptions and the test plan so a first-time reviewer can exercise every scope, then resubmit.",
          claimIds: ["c-zoom-review-time"],
        },
      ],
      claimIds: ["c-zoom-review-phases", "c-zoom-review-time"],
    },
    {
      id: "go-live-production",
      title: "Switch Composio to the production credentials and reconnect",
      actor: "you",
      gate: "none",
      detail:
        "Customers authorize the published app, which uses the production client ID and secret. Make a production auth config with those credentials and connect a user from another Zoom account to prove it works.",
      substeps: [
        "On the Production tab, copy the Client ID and Client Secret, and make sure its OAuth Redirect URL and allow list hold your Composio redirect URI.",
        "In Composio, create a second Zoom auth config with the production credentials (keep the development one for testing updates) and use its ac_ ID in production sessions.",
        "If you chose manual activation, click Activate on the Created Apps page.",
        "Connect a user from a different Zoom account and run one read-only tool.",
      ],
      links: [{ label: "Zoom docs: Create an OAuth app", url: ZOOM_CREATE }],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-composio-setup" },
      youMust: "Paste the production client secret yourself.",
      ifBlocked: [
        {
          symptom: "A customer's user cannot add the app until their admin approves it.",
          cause: "Zoom accounts can require a Marketplace admin to pre-approve apps.",
          fix: "Tell customers to ask their Zoom admin to pre-approve your app, and say so in your user documentation.",
          claimIds: ["c-zoom-preapproval"],
        },
        {
          symptom: "Existing users stop working 90 days after an app update that changed scopes.",
          cause: "After such an update, existing users' refresh tokens for the old scopes expire after 90 days.",
          fix: "Ask existing users to reconnect after an approved scope change, and explain why in the release notes for users.",
          claimIds: ["c-zoom-update-review"],
        },
      ],
      claimIds: ["c-zoom-dev-prod-credentials", "c-zoom-update-review"],
    },
    {
      id: "prepare-security-docs",
      title: "Complete Technical Design and upload the beta security documents",
      actor: "you",
      gate: "none",
      detail:
        "Zoom approves a beta link only after the Technical Design section is complete and the security evidence is uploaded: SSDLC documentation, SAST and DAST scan output, your privacy policy, and three of five policies such as a pen-test summary or an incident response policy.",
      substeps: [
        "Production tab > Technical Design: answer every question; any Yes under Application Development needs supporting evidence.",
        "Upload SSDLC documentation, SAST and DAST results as screenshots or scanner output (written summaries are not accepted), and your privacy policy.",
        "Upload any three of: pen-test executive summary, security policy, incident management and response policy, vulnerability management procedures, infrastructure or dependency management policy.",
        "Make sure your app serves TLS 1.2 or higher.",
      ],
      links: [
        { label: "Zoom docs: Security requirements for an authorization URL", url: ZOOM_SHARING },
        { label: "Zoom docs: Authorization URL FAQ", url: ZOOM_AUTH_URL_FAQ },
      ],
      effortMinutes: { min: 240, max: 960, claimId: "c-est-security-docs" },
      agentCan: "Run SAST and dependency scans in CI and draft policy documents from your existing practices for you to check.",
      youMust: "Run the scans, sign off the policies, and upload them.",
      ifBlocked: [
        {
          symptom: "Your request is sent back because the scan evidence is a written summary.",
          cause: "Zoom accepts only screenshots or official scanner output for SAST and DAST.",
          fix: "Export the scanner's own report and upload that.",
          claimIds: ["c-zoom-beta-limits"],
        },
      ],
      claimIds: ["c-zoom-beta-limits"],
    },
    {
      id: "beta-url-review",
      title: "Request to share the beta link and wait for Zoom's approval",
      actor: "provider",
      gate: "review",
      detail:
        "On the Production tab's Beta Test page, the build flow generates an authorization URL once every requirement is met; click Request to Share. Zoom's pages give 72 hours and 3-4 business days for the answer, so plan for 4 business days.",
      substeps: [
        "Production tab > Beta Test > Share App: click Request to Share.",
        "Watch the app's Notes and your email; an Approved label appears next to the URL when it is approved.",
      ],
      links: [
        { label: "Zoom docs: Sharing private and beta apps", url: ZOOM_SHARING },
        { label: "Zoom docs: Authorization URL FAQ", url: ZOOM_AUTH_URL_FAQ },
      ],
      wait: {
        min: { value: 72, unit: "hours" },
        max: { value: 4, unit: "business-days" },
        known: true,
        claimIds: ["c-zoom-beta-wait"],
      },
      ifBlocked: [
        {
          symptom: "No authorization URL appears under Share App.",
          cause: "The build flow generates it only when every requirement is complete.",
          fix: "Finish the missing build-flow sections, including Technical Design, then come back to Beta Test.",
          claimIds: ["c-zoom-beta-limits"],
        },
        {
          symptom: "The request is rejected.",
          cause: "The security team found the evidence incomplete or not acceptable.",
          fix: "Read the reasons in the app's Notes, fix the documents and request again. Email integration.testers@zoom.us with questions.",
          claimIds: ["c-zoom-beta-wait"],
        },
      ],
      claimIds: ["c-zoom-beta-wait", "c-zoom-beta-limits"],
    },
    {
      id: "share-beta-url",
      title: "Share the approved beta link with pilot users (100 users, 4 weeks at a time)",
      actor: "you",
      gate: "install-cap",
      detail:
        "Send the approved URL to pilot users yourself. It works for 4 weeks, renewable twice (90 days in all), for up to 100 additions of a user-level app or 10 of an account-level app. While it is active you may not publicize the app or use Zoom's brand.",
      substeps: [
        "Check the client_id in the approved URL against the Client ID in your Composio auth config. If it is the production Client ID, make a Composio auth config with the production credentials for the pilot.",
        "Send pilot users the URL by email or in your onboarding. After they add the app, they connect through Composio as usual.",
        "Before the 4 weeks run out, click Request Extension under Share App (two extensions at most).",
        "Do not announce the app or use Zoom logos while it is in beta.",
      ],
      links: [{ label: "Zoom docs: Authorization URL FAQ", url: ZOOM_AUTH_URL_FAQ }],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-composio-setup" },
      youMust: "Send the link and request extensions in time.",
      ifBlocked: [
        {
          symptom: "Users see This app has reached the maximum number of test installs.",
          cause: "The beta reached 100 additions (user-level app) or 10 (account-level app).",
          fix: "Email marketplace.security@zoom.us with the reason you need more, or publish the app.",
          claimIds: ["c-zoom-beta-limits"],
        },
        {
          symptom: "Users see Unable to install this app without the developer's account.",
          cause: "The authorization URL has expired.",
          fix: "Request an extension under Share App. After the second extension (90 days in all) you must publish.",
          claimIds: ["c-zoom-beta-limits"],
        },
        {
          symptom: "Pilot users add the app but the Composio connection fails on the token exchange.",
          cause: "The beta URL is generated on the Production tab, so it may carry the production client ID while your auth config holds the development one.",
          fix: "Create a Composio auth config with the production Client ID and secret and use it for pilot users.",
          estimateReason:
            "Zoom says the beta URL is generated on the Production tab and that development and production credentials differ; no page says outright which client ID the beta URL uses.",
        },
      ],
      claimIds: ["c-zoom-beta-limits", "c-zoom-dev-prod-credentials"],
    },
  ],

  claims: [
    // Composio
    {
      id: "c-composio-managed",
      text: "Composio's Zoom toolkit uses OAuth2 and has a Composio-managed OAuth app.",
      label: "official",
      sources: [{ url: COMPOSIO_ZOOM, quote: "Auth: OAUTH2 ... Composio-managed OAuth available? Yes", fetchedAt: READ }],
    },
    {
      id: "c-composio-zoom-steps",
      text: "Composio's steps for your own Zoom app: create a General app, copy the Client ID and Secret from Basic Information (Zoom has separate Development and Production environments), register the redirect URL, add scopes because Zoom enables none by default, then paste the credentials into an OAuth2 auth config.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_ZOOM,
          quote:
            "create a **General** app. Composio connects users through the OAuth authorization flow, which a General app supports.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_ZOOM,
          quote:
            "On the app's **Basic Information** tab, under **App Credentials**, copy the **Client ID** and **Client Secret**. You can set the app name and developer details separately for the **Development** and **Production** environments.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_ZOOM,
          quote: "Zoom enables no scopes by default, so add every scope your tools need (see below).",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_ZOOM,
          quote:
            "Set the authentication type to **OAuth2** and choose **Use your own developer authentication**. ... Paste the **Client ID** and **Client Secret**, then click **Create Zoom Auth Config**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-scopes",
      text: "Composio's default Zoom auth config requests granular scopes such as meeting:read:meeting, meeting:write:meeting, webinar:read:list_webinars, cloud_recording:read:list_recording_files and user:read:user; admin scopes such as user:read:list_users:admin are not in the default set.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_ZOOM,
          quote:
            "The default auth config requests granular scopes for meetings, webinars, cloud recordings, archiving, contacts, and users, for example `meeting:read:meeting`, `meeting:write:meeting`, `webinar:read:list_webinars`, `cloud_recording:read:list_recording_files`, and `user:read:user`.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_ZOOM,
          quote:
            "Required scopes: user:read:list_users:admin or user:read:admin. These are not in the default Zoom OAuth scopes, so the connection must be granted one of them.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-managed-shared",
      text: "Composio's managed app works in production but is shared with other Composio customers and can only use scopes Composio's app requests; a session uses your own auth config only when you pass its ID, and moving to your own app means each user reconnects once.",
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
          quote:
            "on a managed config, but only within what Composio's app is set up to request. A scope outside that set needs your own app.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "A session uses your config only when you pass its ID to `authConfigs`, keyed by toolkit. Toolkits you leave out keep using Composio managed auth.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote: "Managed connections keep working until you move them, and users reconnect once when you do",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-callback-disagree",
      text: "Composio's Zoom page says to register https://backend.composio.dev/api/v1/auth-apps/add, but its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback; the dashboard shows the value for your own auth config.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_ZOOM,
          quote:
            "add `https://backend.composio.dev/api/v1/auth-apps/add` as the redirect URL. It must exactly match the `oauth_redirect_uri` field in your Composio auth config.",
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

    // Zoom: the app
    {
      id: "c-zoom-general-app",
      text: "Creating a General app needs the account owner, an admin, or the Zoom for developers role; the app is either admin-managed (admins add it and can reach their users' data) or user-managed (each user adds it for their own data), and the choice changes the scopes available.",
      label: "official",
      sources: [
        {
          url: ZOOM_CREATE,
          quote: "You are either the Zoom account owner, account admin, or have been assigned the **Zoom for developers** role.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote: "On the app creation screen, select **General app** and click **Create**.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote:
            "**Admin-managed:** Account admins add and manage the app. Depending on the scope, the app can access and manage the user data of users on their account. * **User-managed:** Individual users add and manage the app. The app has access to only the user's authorized data.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote:
            "The management type affects the features and scopes available to your app. If you change the management type later on, make sure you reconfirm the selected features and scopes for your app.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-dev-prod-credentials",
      text: "Each Zoom app has separate development and production credentials: development for building and testing, production once you publish; a new app's first review submission uses the production client ID and updates use the development client ID.",
      label: "official",
      sources: [
        {
          url: ZOOM_CREATE,
          quote:
            "App credentials for development differ from app credentials for production. * Use **development credentials** while you are building and testing your app. * Use **production credentials** once you are ready to publish your app on the Marketplace.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REJECTIONS,
          quote:
            "**Production client ID**: Use this for the initial review submission for new apps. First-time submissions are also called \"Create\" requests. * **Development client ID**: Use this for submitting app updates.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-redirect-allowlist",
      text: "A General app needs an OAuth redirect URL and an OAuth allow list of permitted redirect URLs; Strict Mode, which allows only exact matches, is optional.",
      label: "official",
      sources: [
        {
          url: ZOOM_CREATE,
          quote:
            "**OAuth redirect URL (required)**: Enter your development redirect URL or endpoint to set up OAuth between your app and Zoom.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote:
            "**Use Strict Mode URL (optional)**: Allow only the redirects that exactly match the valid OAuth redirect URLs.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote:
            "**OAuth allow lists (required)**: Add any unique URLs that Zoom should allow as valid redirects for your OAuth flows.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-scopes-granular",
      text: "New Zoom apps use granular scopes in the form service:action:data_claim:access, where an admin ending means only an administrator can grant it; each scope you add gets a description explaining why the app needs it.",
      label: "official",
      sources: [
        {
          url: ZOOM_SCOPES,
          quote:
            "**Newly created apps** use granular scopes, including new apps created using the new build flow, new Server-to-server apps, and new apps using the legacy build flow.",
          fetchedAt: READ,
        },
        { url: ZOOM_SCOPES, quote: "`<service>:<action>:<data_claim>:<access>`", fetchedAt: READ },
        {
          url: ZOOM_SCOPES,
          quote:
            "**admin** - The access scope is tied to data claims that can only be granted by users with administrator role.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote: "In the **Scope Description** field, explain how the requested scope is necessary for your app.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-scope-strings",
      text: "Zoom's granular scope reference maps List meetings to meeting:read:list_meetings, Get a meeting to meeting:read:meeting, Create a meeting to meeting:write:meeting, Update a meeting to meeting:update:meeting, Get a user to user:read:user, List users to user:read:list_users:admin, List all recordings to cloud_recording:read:list_user_recordings, Get a meeting transcript to cloud_recording:read:meeting_transcript and Get a meeting or webinar summary to meeting:read:summary, most with an :admin variant.",
      label: "official",
      sources: [
        {
          url: ZOOM_SCOPES_GRANULAR,
          quote: "List meetings | `meeting:read:list_meetings``meeting:read:list_meetings:admin`",
          fetchedAt: READ,
        },
        { url: ZOOM_SCOPES_GRANULAR, quote: "Get a meeting | `meeting:read:meeting``meeting:read:meeting:admin`", fetchedAt: READ },
        {
          url: ZOOM_SCOPES_GRANULAR,
          quote: "Update a meeting | `meeting:update:meeting:admin``meeting:update:meeting`",
          fetchedAt: READ,
        },
        { url: ZOOM_SCOPES_GRANULAR, quote: "Create a meeting | `meeting:write:meeting``meeting:write:meeting:admin`", fetchedAt: READ },
        { url: ZOOM_SCOPES_GRANULAR, quote: "Get a user | `user:read:user``user:read:user:admin`", fetchedAt: READ },
        { url: ZOOM_SCOPES_GRANULAR, quote: "List users | `user:read:list_users:admin`", fetchedAt: READ },
        {
          url: ZOOM_SCOPES_GRANULAR,
          quote:
            "List all recordings | `cloud_recording:read:list_user_recordings``cloud_recording:read:list_user_recordings:master``cloud_recording:read:list_user_recordings:admin`",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SCOPES_GRANULAR,
          quote: "Get a meeting transcript | `cloud_recording:read:meeting_transcript``cloud_recording:read:meeting_transcript:admin`",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SCOPES_GRANULAR,
          quote: "Get a meeting or webinar summary | `meeting:read:summary``meeting:read:summary:admin`",
          fetchedAt: READ,
        },
      ],
    },

    // Zoom: who can use it, and publishing
    {
      id: "c-zoom-unpublished-access",
      text: "An unpublished Zoom app can only be added by members of the developer's own Zoom account: private apps are shared only inside the account, beta apps reach outside users only through an authorization URL Zoom approves, and an app published for Users within my Zoom account skips the standard Marketplace review.",
      label: "official",
      sources: [
        {
          url: ZOOM_AUTH_URL_FAQ,
          quote:
            "we do not allow beta apps to be published to the Zoom Marketplace, and we restrict beta app access to only members of the developer's Zoom account.",
          fetchedAt: READ,
        },
        { url: ZOOM_SHARING, quote: "You can only share _private apps_ with members within your Zoom account.", fetchedAt: READ },
        {
          url: ZOOM_SHARING,
          quote: "You must get approval from Zoom to share the authorization URL outside your account.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_CREATE,
          quote:
            "To share your app with other users on your account, go to the **Authorization URL** section, and select **Generate** and then **Copy**.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_PUBLISH,
          quote:
            "**Users within my Zoom account** can discover and install the app only if they belong to your Zoom account. These apps are intended for internal use and don't require the standard Marketplace review.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-review-phases",
      text: "Every public or unlisted app goes through a review: first the Marketplace Operations team checks metadata, usability and compliance, then the Marketplace Security team audits and tests the app and checks it requests only the scopes it needs.",
      label: "official",
      sources: [
        {
          url: ZOOM_DISTRIBUTE,
          quote:
            "all public apps must undergo a dedicated App Submission Review process for app security, functionality and information.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_DISTRIBUTE,
          quote:
            "In the second phase of the review process, to ensure customer data is protected and to ensure app security and resilience, the Marketplace Security team performs a Security Audit and a focused security test on Zoom scopes.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REVIEW_PROCESS,
          quote:
            "The Marketplace Security Review Team verifies that the app only requests the minimum necessary OAuth scopes required for its functionality. Developers may be asked to remove unused or inappropriate scopes.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REVIEW_PROCESS,
          quote: "Public and unlisted apps undergo a dedicated review process.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-review-time",
      text: "No official page gives an end-to-end time for a new app's review: the review process page says it varies and can be lengthy, and a 2022 Zoom developer blog post only promises a first response within 5 business days.",
      label: "official",
      sources: [
        {
          url: ZOOM_REVIEW_PROCESS,
          quote:
            "An app's review time varies based on app quality, usability, quantity and function of features, and clarity of information (descriptions, images, videos).",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REVIEW_PROCESS,
          quote: "Apps with poorly described scopes, confusing UI, or unclear listing information may require a lengthy review process.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REVIEW_BLOG,
          quote:
            "Apps are reviewed on a first come first serve basis. Our team reviews apps Monday-Friday. The app review submission response time is within 5 business days.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-update-review",
      text: "Updating a published app is reviewed again: scope or feature changes need a functional and a security review that may take up to 5 business days, and existing users' refresh tokens for the old scopes expire after 90 days, so they must reauthorize.",
      label: "official",
      sources: [
        {
          url: ZOOM_UPDATING,
          quote:
            "Changes to scope, features, or data access need to go through both a **functional** review and a **security** review. Review time may take up to 5 business days.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_UPDATING,
          quote:
            "**Existing users** can continue using their current authorization for 90 days. After that, refresh tokens for the old scopes expire, requiring reauthorization with the new scopes to maintain access.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-publish-requirements",
      text: "A published app needs terms of use, a privacy policy, user documentation and a support URL on domains your company owns, a test plan, verified domains, a deauthorization handler that deletes user data, and confirmation of the Marketplace Developer Agreement.",
      label: "official",
      sources: [
        {
          url: ZOOM_DISTRIBUTE,
          quote:
            "Supporting your app includes providing, at minimum: a Terms of Use, Privacy Policy, Self-Serve Documentation, and Support URL",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REJECTIONS,
          quote:
            "must be hosted on fully qualified domain names (FQDNs) owned by your company. Hosting these documents on third-party platforms like Google Drive or Dropbox is not permitted.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_REJECTIONS,
          quote: "A test plan is required for each submission, including re-submissions.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_PUBLISH,
          quote: "We perform a one-time verification to make sure that the domain where you receive Zoom callbacks is owned by you.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_PUBLISH,
          quote: "Until you have completed all required information, the page only displays a limited set of functions.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_OAUTH,
          quote: "After receiving a deauthorization webhook event, apps must delete all associated user data.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_PUBLISH,
          quote: "Read the Marketplace Development Agreement and confirm the information you provided is true and correct.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-preapproval",
      text: "User-level apps can be added by any user, but apps with admin scopes must be authorized by a user with the matching account-level permissions, and a customer's account may require a Marketplace admin to pre-approve your app first.",
      label: "official",
      sources: [
        {
          url: ZOOM_END_USER_AUTH,
          quote:
            "**User-level apps** may be added by any individual user on an account. They typically do not require additional role permissions, as their requested access is scoped to themselves.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_END_USER_AUTH,
          quote:
            "**Account-level apps** (apps with admin) scopes must be authorized by a user with the corresponding account-level permissions.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_END_USER_AUTH,
          quote:
            "A Zoom account may require an app be pre-approved by a Marketplace admin before the end user may authorize it.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-beta-wait",
      text: "Zoom's pages give two answer times for a beta authorization URL request: 72 hours once all requirements are met, and no longer than 3-4 business days.",
      label: "docs-disagree",
      sources: [
        {
          url: ZOOM_SHARING,
          quote:
            "A member of the Zoom app review team responds to your request no longer than 3-4 business days. The duration of the approval time may be affected when additional information or clarification is required.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_AUTH_URL_FAQ,
          quote:
            "72hrs - once all requirements have been met. After we finish the review of your supporting security evidence, you either receive an approval or a rejection with reasons from the security team.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-beta-limits",
      text: "A beta authorization URL needs completed requirements plus SSDLC, SAST and DAST evidence and a privacy policy; once approved it lasts 4 weeks with two extensions (90 days in all) and allows 100 additions for a user-level app or 10 for an account-level app; an expired URL shows an install error.",
      label: "official",
      sources: [
        {
          url: ZOOM_SHARING,
          quote:
            "Secure Software Development Lifecycle (SSDLC) documentation. * Static Application Security Testing (SAST) scan results. * Dynamic Application Security Testing (DAST) scan results. * Your application's Privacy Policy.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SHARING,
          quote:
            "SAST and DAST results must be provided as screenshots or official scanner-generated output. Custom-written summaries are not accepted as scan evidence.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SHARING,
          quote:
            "Under the **Share App** section, if you've completed all the requirements, the build flow automatically generates an authorization URL.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_AUTH_URL_FAQ,
          quote:
            "The standard number of additions allowed for a beta account-level application is 10, and the standard number of additions allowed for a beta user-level application is 100.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_AUTH_URL_FAQ,
          quote: "With the initial submission plus the 2 extensions, developers gets 90 days to complete their testing.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_AUTH_URL_FAQ,
          quote: "This message actually means your authorization URL is expired and is currently inactive.",
          fetchedAt: READ,
        },
      ],
    },

    // Zoom's own OAuth flow (the oauth block)
    {
      id: "c-zoom-oauth-endpoints",
      text: "A General app sends users to https://zoom.us/oauth/authorize and exchanges the code with a POST to https://zoom.us/oauth/token, authenticating with a Basic header made from the client ID and secret and sending the parameters form-encoded or as query parameters. PKCE is documented only for a separate public client ID with no secret.",
      label: "official",
      sources: [
        {
          url: ZOOM_OAUTH,
          quote: "https://zoom.us/oauth/authorize?response_type=code&client_id=ZOOM_CLIENT_ID&redirect_uri=REDIRECT_URI",
          fetchedAt: READ,
        },
        {
          url: ZOOM_OAUTH,
          quote:
            "request an access token by sending a POST request to `https://zoom.us/oauth/token` with a Basic Authorization header. Include the following required parameters either as query parameters or in the request body using the `x-www-form-urlencoded` format.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_OAUTH,
          quote: "The Basic Authorization header is your Client ID and Client Secret separated by a colon (`:`) and Base64 encoded.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_PKCE,
          quote:
            "Use PKCE when you don't have a backend server for user authorization, such as in a native app that runs on mobile (Android or iOS) or desktop (Linux, macOS, or Windows). Zoom issues a separate public client ID for this flow. Send it as `client_id`. It has no client secret.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-oauth-scope-param",
      text: "Without a scope parameter, Zoom asks for the scopes set on the app; the advanced authorization query sets scope and optional_scope, which must already be on the app, and include_granted_scopes keeps earlier grants. Zoom returns granted scopes separated by spaces.",
      label: "official",
      sources: [
        {
          url: ZOOM_SCOPES,
          quote: "Basic authorization query uses the default required and optional scopes set by the developer in the build flow.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SCOPES,
          quote:
            "https://zoom.us/oauth/authorize?client_id={clientID}&response_type=code&redirect_uri={redirect_uri}&scope={mandatory_granular_scopes}&optional_scope={optional_granular_scopes}",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SCOPES,
          quote: "Note that the scopes must have already been added to the app in the build flow.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_SCOPES,
          quote:
            "If the user or the customer has previously authorized some scopes, but your app uses an authorization query without `include_granted_scopes`, Zoom will assume that your app wants to limit the requested scopes to only the newly authorized ones.",
          fetchedAt: READ,
        },
        { url: ZOOM_OAUTH, quote: '"scope":"user:read:user user:read:token"', fetchedAt: READ },
      ],
    },
    {
      id: "c-zoom-oauth-refresh",
      text: "Access tokens last one hour; refresh with grant_type=refresh_token at the same token URL and Basic header. Refresh tokens last 90 days and each refresh returns a new one: always use the latest.",
      label: "official",
      sources: [
        {
          url: ZOOM_OAUTH,
          quote: "Access tokens expire after one hour. After your access token expires, you can follow the refresh flow to get a new one.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_OAUTH,
          quote:
            "Refresh tokens expire after 90 days. You should always use the latest refresh token for the next refresh request. If your refresh token expires, you can direct the user to the authorize URL to restart the User OAuth flow.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_OAUTH,
          quote: "POST https://zoom.us/oauth/token?grant_type=refresh_token&refresh_token=<JWT_TOKEN>",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-oauth-errors",
      text: "Authorization codes expire after 5 minutes; a wrong redirect_uri returns error 4709; authorizing the same user again invalidates the earlier token (4741); and a refresh token whose scopes no longer match the app fails with 4711.",
      label: "official",
      sources: [
        { url: ZOOM_ERRORS, quote: "Authorization codes have an expiration time of 5 minutes.", fetchedAt: READ },
        {
          url: ZOOM_ERRORS,
          quote: "Redirect URI mismatch. | The redirect_uri is missing or the value is null or is incorrect.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_ERRORS,
          quote:
            "This happens when you perform multiple authorizations. With multiple authorizations, the last token issued is considered valid, and the previous ones are invalidated.",
          fetchedAt: READ,
        },
        {
          url: ZOOM_ERRORS,
          quote: "Refresh token invalid. | The token scopes do not match with the client scopes.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-zoom-oauth-first-call",
      text: "GET https://api.zoom.us/v2/users/me with the token as a Bearer header returns the connected user; me stands for the token's user, and Get a user needs user:read:user.",
      label: "official",
      sources: [
        { url: ZOOM_OAUTH, quote: "GET https://api.zoom.us/v2/users/me", fetchedAt: READ },
        {
          url: ZOOM_OAUTH,
          quote: "You can replace the `userID` path parameter with `me` to target the user associated with the token.",
          fetchedAt: READ,
        },
      ],
    },

    // Estimates and gaps
    {
      id: "c-est-zoom-app",
      text: "Creating the General app, registering the redirect URL and picking scopes with descriptions takes about 10–20 minutes.",
      label: "estimate",
      estimateReason:
        "Four short build-flow pages (Basic Information, OAuth Information, Scopes, Local Test) and one description per scope; nothing to wait for. Not timed by hand.",
    },
    {
      id: "c-est-composio-setup",
      text: "Each Composio-side step (opening the auth config, pasting credentials, one test connection, sharing a link) takes about 5–30 minutes.",
      label: "estimate",
      estimateReason: "Short dashboard forms and one consent click, plus one read-only tool call. Not timed by hand.",
    },
    {
      id: "c-est-publish-prep",
      text: "Preparing a first Marketplace submission (listing, policies on your domain, user docs, deauthorization handler, test plan, Technical Design, domain verification) takes about one to three working days.",
      label: "estimate",
      estimateReason:
        "Several documents to write and host, one webhook endpoint to build, a test account to seed and a long Technical Design form; an agent can draft most of the text but a person must check it. Not timed by hand.",
    },
    {
      id: "c-est-security-docs",
      text: "Gathering the beta security evidence (SSDLC write-up, SAST and DAST scans, three policies) takes about half a day to two days, longer if you have no scanners set up.",
      label: "estimate",
      estimateReason:
        "Running two kinds of scans and collecting or writing several policy documents; teams with existing security docs are at the low end. Not timed by hand.",
    },
    {
      id: "c-cnv-managed-app",
      text: "No source says whether Composio's managed Zoom app is published for accounts outside Composio's own, or which scopes it holds beyond the examples on the toolkit page.",
      label: "could-not-verify",
    },
  ],

  docs: [
    {
      url: COMPOSIO_ZOOM,
      title: "Zoom (toolkit page)",
      publisher: "Composio",
      summary: "Composio's Zoom toolkit: auth scheme, managed app, steps for your own General app, default scopes and every tool.",
    },
    {
      url: COMPOSIO_MANAGED_VS_CUSTOM,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary: "What Composio's shared managed app gives you, what changes with your own app, and what switching costs.",
    },
    {
      url: COMPOSIO_WHITE_LABEL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary: "Explains the v3 provider callback versus the legacy v1 one. Open it when you are unsure which redirect URI to register.",
    },
    {
      url: ZOOM_CREATE,
      title: "Create an OAuth app",
      publisher: "Zoom Developer Docs",
      summary: "Zoom's build-flow walkthrough for a General app: management type, credentials, redirect URL and allow list, scopes, Local Test.",
    },
    {
      url: ZOOM_OAUTH,
      title: "OAuth 2.0",
      publisher: "Zoom Developer Docs",
      summary: "The raw flow: authorize and token URLs, Basic auth, token lifetimes, refresh, revoke and deauthorization. Open it when you write the flow yourself.",
    },
    {
      url: ZOOM_PKCE,
      title: "Using Proof Key for Code Exchange (PKCE)",
      publisher: "Zoom Developer Docs",
      summary: "PKCE with a separate public client ID for apps without a backend. Not needed when Composio or your server holds the secret.",
    },
    {
      url: ZOOM_SCOPES,
      title: "OAuth scopes overview",
      publisher: "Zoom Developer Docs",
      summary: "How granular and optional scopes work, and the basic and advanced authorization queries.",
    },
    {
      url: ZOOM_SCOPES_GRANULAR,
      title: "Granular scopes",
      publisher: "Zoom Developer Docs",
      summary: "The exact scope string for every API endpoint. Open it to pick the smallest scope set for your tools.",
    },
    {
      url: ZOOM_ERRORS,
      title: "OAuth error messages",
      publisher: "Zoom Developer Docs",
      summary: "What each 47xx OAuth error means, including expired codes, redirect mismatch and revoked tokens.",
    },
    {
      url: ZOOM_END_USER_AUTH,
      title: "End user authorization",
      publisher: "Zoom Developer Docs",
      summary: "Who can add user-level and account-level apps, and the admin pre-approval customers may hit.",
    },
    {
      url: ZOOM_DISTRIBUTE,
      title: "App distribution",
      publisher: "Zoom Developer Docs",
      summary: "Publishing options (unlisted, beta, private), audiences, and the two-phase review for public apps.",
    },
    {
      url: ZOOM_SHARING,
      title: "Sharing private and beta apps",
      publisher: "Zoom Developer Docs",
      summary: "Authorization URLs for private and beta apps, the security documents a beta link needs, and how long it lasts.",
    },
    {
      url: ZOOM_AUTH_URL_FAQ,
      title: "Authorization URL FAQ",
      publisher: "Zoom Developer Docs",
      summary: "Beta link limits (100 or 10 additions, 90 days), approval time, and what its error messages mean.",
    },
    {
      url: ZOOM_REVIEW_PROCESS,
      title: "App review process",
      publisher: "Zoom Developer Docs",
      summary: "What Zoom checks in functional, compliance and security review, and what makes a review slow.",
    },
    {
      url: ZOOM_PUBLISH,
      title: "Publish",
      publisher: "Zoom Developer Docs",
      summary: "The submission page: audience, required fields, domain verification, reviewer notes, activation and the developer agreement.",
    },
    {
      url: ZOOM_REJECTIONS,
      title: "Common reasons for app submission rejection",
      publisher: "Zoom Developer Docs",
      summary: "Read before you submit: test plan, client ID, link hosting, documentation and support requirements.",
    },
    {
      url: ZOOM_UPDATING,
      title: "Updating an app",
      publisher: "Zoom Developer Docs",
      summary: "How updates to a published app are reviewed, how long that takes, and what happens to existing users' tokens.",
    },
    {
      url: ZOOM_REVIEW_BLOG,
      title: "How long does the App Review Process take? (2022)",
      publisher: "Zoom Developer Blog",
      summary: "Zoom's only stated number for new-app review: a first response within 5 business days. Old, and about the first response only.",
    },
  ],

  videos: [
    {
      youtubeId: "6zQ3Duq_XQM",
      title: "Zoom OAuth PKCE for Public Clients: Setup Tutorial",
      channel: "Zoom Developers",
      official: true,
      note:
        "Zoom's own walkthrough of turning on Use Public Client OAuth in a Marketplace app and running the PKCE flow. Useful to see the build flow's App Credentials area, but it covers the public-client flow, not the client-secret flow Composio uses.",
      checkedOn: READ,
    },
    {
      youtubeId: "OkBE7CHVzho",
      title: "How to Create a Zoom Server-to-Server OAuth App",
      channel: "Zoom",
      official: true,
      note:
        "Shows creating a different app type, Server-to-Server OAuth, which reaches only your own account without user consent. Useful to see the Marketplace build flow; Composio's Zoom toolkit takes a General (OAuth2) app instead.",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://zoom.us/oauth/authorize",
    tokenUrl: "https://zoom.us/oauth/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: {},
    clientAuth: "basic",
    tokenRequest: "form",
    refresh: "yes",
    pkce: "unknown",
    firstCall: {
      method: "GET",
      url: "https://api.zoom.us/v2/users/me",
      what: "the connected Zoom user's profile (id, email, account_id, type); it needs user:read:user",
    },
    notes: [
      "The token URL takes the client ID and secret as an HTTP Basic header (base64 of client_id:client_secret), with the other fields form-encoded.",
      "The scope parameter is optional: without it Zoom asks for the scopes set on the app. With it, every scope must already be on the app. Zoom does not document the separator for several scopes; its token responses list them separated by spaces.",
      "Access tokens last 1 hour and refresh tokens 90 days. Every refresh returns a new refresh token: save it and use only the latest one.",
      "The code from the callback expires after 5 minutes. Authorizing the same Zoom user again makes Zoom keep only the newest token (error 4741), so two connections for one user break the first.",
      "Development and production credentials are different client IDs. Development works only for users on your own Zoom account; customers authorize the production client ID after the app is published.",
      "PKCE is documented only for a separate public client ID with no secret. With a client secret on your server, leave PKCE out.",
    ],
    claimIds: [
      "c-zoom-oauth-endpoints",
      "c-zoom-oauth-scope-param",
      "c-zoom-oauth-refresh",
      "c-zoom-oauth-errors",
      "c-zoom-oauth-first-call",
      "c-zoom-dev-prod-credentials",
      "c-zoom-scope-strings",
    ],
  },

  composio: {
    toolkitSlug: "ZOOM",
    toolkitDocsUrl: COMPOSIO_ZOOM,
    authSchemes: ["OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: ["Client ID", "Client Secret", "Scopes", "Redirect URI (oauth_redirect_uri)"],
    note:
      "Copy the redirect URI from your own Zoom auth config, register exactly that value on Zoom as the OAuth Redirect URL and in the OAuth allow list, and set oauth_redirect_uri to the same value. Composio's Zoom page prints /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback. Use the development credentials while testing on your own account and the production credentials once the app is published.",
    claimIds: ["c-composio-managed", "c-callback-disagree", "c-composio-zoom-steps", "c-zoom-dev-prod-credentials"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "On your own Zoom account there is no review, so start on your own app on day one.",
      "For customers' accounts, test Composio's managed app first: if it connects an outside account with the scopes you need, launch on it while your own app is in Marketplace review.",
      "Switch to your own published app once Zoom approves it, or as soon as you need admin scopes, your name on the consent screen, or scopes outside Composio's set.",
    ],
    switchCost: [
      "Every user who connected through Composio's managed app has to reconnect once",
      "Customers whose Zoom admin pre-approved Composio's app have to pre-approve yours too",
    ],
    claimIds: ["c-composio-managed-shared", "c-zoom-preapproval", "c-zoom-unpublished-access"],
  },

  guidance: [
    {
      title: "Which publishing option?",
      items: [
        "Only your own Zoom account: no publishing at all. Development credentials work for users on your account.",
        "Your account, listed in its own Marketplace: publish for Users within my Zoom account. No standard review.",
        "A handful of outside accounts for a pilot: a beta authorization URL. Security documents, about 4 business days, 100 users, 90 days at most.",
        "Any Zoom user: publish, listed or unlisted. Both go through the full functional and security review.",
      ],
      claimIds: ["c-zoom-unpublished-access", "c-zoom-beta-limits", "c-zoom-beta-wait", "c-zoom-review-phases"],
    },
    {
      title: "User-managed or admin-managed?",
      items: [
        "User-managed: each person connects their own Zoom user and the agent sees only that user's data. Any user can add it.",
        "Admin-managed: an admin adds it once, and :admin scopes reach every user's data on the account. Only someone with matching admin permissions can authorize it.",
        "The choice changes which scopes you can pick; reconfirm scopes if you switch.",
      ],
      claimIds: ["c-zoom-general-app", "c-zoom-preapproval", "c-zoom-scopes-granular"],
    },
    {
      title: "Keep the scope list short",
      items: [
        "Zoom's security review checks that every scope is needed and may ask you to remove some.",
        "Add the same scopes to the Zoom app and to the Composio auth config's Scopes field; Zoom enables none by default.",
        "Fill in each Scope Description: reviewers read them, and vague ones slow the review.",
      ],
      claimIds: ["c-zoom-review-phases", "c-composio-scopes", "c-composio-zoom-steps", "c-zoom-review-time", "c-zoom-scopes-granular"],
    },
  ],

  gotchas: [
    {
      title: "Composio's steps don't say which credentials to paste",
      detail:
        "Composio says to copy the Client ID and Client Secret from Basic Information, and mentions the Development and Production tabs only for the app name and developer details. Zoom's two sets of credentials are different client IDs: development works only for users on your own Zoom account, and customers authorize the production credentials after the app is published. Keep one auth config per environment.",
      claimIds: ["c-composio-zoom-steps", "c-zoom-dev-prod-credentials", "c-zoom-unpublished-access"],
    },
    {
      title: "Composio's docs give two different callback URLs, and Zoom wants it twice",
      detail:
        "The Zoom toolkit page says to register https://backend.composio.dev/api/v1/auth-apps/add; the white-labeling guide says https://backend.composio.dev/api/v3/toolkits/auth/callback. Copy the value from your own auth config. Zoom also requires the OAuth allow list, which Composio's steps do not mention: put the same URL in both fields.",
      claimIds: ["c-callback-disagree", "c-zoom-redirect-allowlist"],
    },
    {
      title: "Zoom's two pages disagree on how fast a beta link is approved",
      detail:
        "The Sharing private and beta apps page says the review team answers within 3-4 business days; the Authorization URL FAQ says 72 hours once all requirements are met. This guide uses the longer one.",
      claimIds: ["c-zoom-beta-wait"],
    },
    {
      title: "There is no official end-to-end time for a new app's review",
      detail:
        "The only number Zoom publishes for a new app is a 2022 blog post's first response within 5 business days. The 5-business-day figure on the Updating an app page is for updates to apps already published. The review itself has a functional and a security phase, and every round of notes means resubmitting.",
      claimIds: ["c-zoom-review-time", "c-zoom-update-review", "c-zoom-review-phases"],
    },
    {
      title: "Connecting the same Zoom user twice breaks the first connection",
      detail:
        "Zoom keeps only the last token issued for a user and app. A second Composio connected account for the same Zoom user, a Local Test add, or your own code authorizing the same app makes the earlier connection fail with error 4741.",
      claimIds: ["c-zoom-oauth-errors"],
    },
  ],

  couldNotVerify: [
    "Whether Composio's managed Zoom app is published for Zoom accounts outside Composio's own, and the full list of scopes it requests.",
    "How long a new app's full Marketplace review takes end to end: Zoom gives no official number beyond a 2022 blog post's first response within 5 business days.",
    "Which client ID (development or production) the beta authorization URL uses: it is generated on the Production tab, but no page says so outright.",
    "The separator Zoom expects between several scopes in the authorize URL's scope parameter.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
