import type { GuideInput } from "../../lib/guide-schema";

/**
 * Meta Ads (Marketing API, ads_read). Hand-checked from Meta's and Composio's own pages on 2026-12-06.
 * Rules: data/guides/AUTHORING.md. The site owner's own App Review history is not in here yet:
 * handsOn stays "not-run" until dated evidence files exist.
 */

const D = "2026-12-06";

const U = {
  authz: "https://developers.facebook.com/docs/marketing-api/overview/authorization",
  rate: "https://developers.facebook.com/docs/marketing-api/overview/rate-limiting",
  accessLevels: "https://developers.facebook.com/docs/graph-api/overview/access-levels/",
  permissions: "https://developers.facebook.com/docs/permissions/reference/ads_read",
  submission: "https://developers.facebook.com/docs/resp-plat-initiatives/individual-processes/app-review/submission-guide",
  appReview: "https://developers.facebook.com/docs/resp-plat-initiatives/individual-processes/app-review",
  mistakes: "https://developers.facebook.com/docs/app-review/submission-guide/common-mistakes",
  bv: "https://developers.facebook.com/docs/development/release/business-verification",
  basic: "https://developers.facebook.com/docs/development/create-an-app/app-dashboard/basic-settings",
  deletion: "https://developers.facebook.com/docs/development/create-an-app/app-dashboard/data-deletion-callback",
  createApp: "https://developers.facebook.com/docs/development/create-an-app/",
  modes: "https://developers.facebook.com/docs/development/build-and-test/app-modes",
  systemUsers: "https://developers.facebook.com/docs/marketing-api/system-users/overview",
  loginSecurity: "https://developers.facebook.com/docs/facebook-login/security",
  tokens: "https://developers.facebook.com/docs/facebook-login/guides/access-tokens",
  longLived: "https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived",
  manualFlow: "https://developers.facebook.com/docs/facebook-login/guides/advanced/manual-flow",
  flb: "https://developers.facebook.com/docs/facebook-login/facebook-login-for-business",
  oidc: "https://developers.facebook.com/docs/facebook-login/guides/advanced/oidc-token",
  graphOverview: "https://developers.facebook.com/docs/graph-api/overview",
  securing: "https://developers.facebook.com/docs/graph-api/securing-requests",
  waGetStarted: "https://developers.facebook.com/docs/whatsapp/cloud-api/get-started",
  cMetaads: "https://docs.composio.dev/toolkits/metaads.md",
  cManaged: "https://docs.composio.dev/toolkits/managed-auth.md",
  cFacebook: "https://docs.composio.dev/toolkits/facebook.md",
  cWhiteLabel: "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md",
  cMigration: "https://docs.composio.dev/docs/migration-guide/managed-to-own-app.md",
  cManagedVsOwn: "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md",
};

const guide = {
  id: "meta-ads",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Meta Ads",
    provider: "Meta",
    developerPortal: "https://developers.facebook.com/apps/",
    docsHome: "https://developers.facebook.com/docs/marketing-api/",
  },
  oneLiner:
    "Reading your own team's ad accounts works on day one with Standard access, under a tight rate cap. Reading clients' accounts needs Business Verification (no stated timeline) and App Review.",
  lastChecked: D,

  useCases: [
    {
      id: "own-ads",
      label: "Report on ad accounts I own",
      whoConnects: "team",
      access: "read",
      summary:
        "Your agent reads spend and results for your own company's ad accounts. Standard access to ads_read is enough, with no App Review and no Business Verification, but only people with a role on your app can connect, and new apps sit on Meta's heavily rate-limited Limited tier.",
      scopes: [
        {
          name: "ads_read",
          tier: "standard",
          purpose: "Read insights (spend, impressions, clicks, reach, conversions) for ad accounts your team owns.",
          claimIds: ["c-own-standard", "c-role-only"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio offers a managed Meta Ads app, but no Composio page lists the permissions it requests or its access level. You do not need it here: your own app works this week.",
        claimIds: ["c-composio-metaads", "c-managed-scopes"],
      },
      stepIds: ["create-app", "add-roles", "composio-config", "connect-test", "limited-tier"],
      keywords: [
        "my ad account",
        "our ads",
        "our own ads",
        "ad performance report",
        "weekly ads report",
        "facebook ads insights",
        "instagram ads spend",
        "internal dashboard",
        "ads_read",
      ],
    },
    {
      id: "client-ads",
      label: "Read my clients' ad accounts",
      whoConnects: "customers",
      access: "read",
      summary:
        "Your agent reads ad accounts that belong to other businesses (an agency or a SaaS product). That needs Advanced access to ads_read (Business Verification, then App Review with a screencast) and the Full tier of the Marketing API Access Tier before clients connect, because Meta says the default Limited tier is not for apps serving live advertisers.",
      scopes: [
        {
          name: "ads_read",
          tier: "advanced",
          purpose: "Read insights for ad accounts that your clients grant your app.",
          claimIds: ["c-own-standard", "c-bv"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio's METAADS page says managed OAuth is available but does not say whether that app has Advanced access to ads_read. Test it: connect with managed auth, pick a low-stakes ad account, and read the permissions and app name on Meta's consent screen.",
        claimIds: ["c-composio-metaads", "c-managed-scopes"],
      },
      stepIds: [
        "create-app",
        "business-verification",
        "composio-config",
        "connect-test",
        "warm-up-call",
        "full-tier",
        "app-settings",
        "record-screencast",
        "write-use-case",
        "app-review",
        "go-live",
      ],
      keywords: [
        "clients' ad accounts",
        "client ad accounts",
        "agency",
        "customers connect meta ads",
        "multi-tenant",
        "saas",
        "ads reporting for clients",
        "advanced access",
        "app review",
        "business verification",
      ],
    },
  ],
  defaultUseCase: "client-ads",

  steps: [
    {
      id: "create-app",
      title: "Create a Meta app with the Marketing API use case",
      actor: "you",
      gate: "none",
      detail:
        "Create the app and pick the use case \"Measure ad performance data with Marketing API\". It adds ads_read and the Marketing API Access Tier feature, which starts at Limited. Use cases cannot be removed later, so add only this one.",
      substeps: [
        "Open https://developers.facebook.com/apps/creation/, enter the app's name and a contact email address, and click Next.",
        "Under Use cases, select \"Measure ad performance data with Marketing API\". Do not add other use cases: a use case cannot be removed once added.",
        "Under Business, pick your business portfolio. If you only read your own accounts you may choose \"I don't want to connect a business portfolio yet\"; reading clients' accounts needs one.",
        "Click Next through Requirements, check the Overview, and click Go to dashboard.",
        "In App settings > Basic, copy the App ID and App Secret. Paste them straight into Composio in a later step; never commit them.",
      ],
      links: [
        { label: "Create an app (Meta)", url: "https://developers.facebook.com/apps/creation/" },
        { label: "Create an app: use cases and steps", url: U.createApp },
      ],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-dashboard" },
      claimIds: ["c-use-case-bundle"],
    },
    {
      id: "add-roles",
      title: "Give each teammate a role on the app",
      actor: "you",
      gate: "none",
      detail:
        "With Standard access, only people who have a role on the app can grant ads_read, and that path needs neither App Review nor Business Verification. Add everyone whose ad accounts the agent will read as Admin or Developer.",
      substeps: [
        "In the App Dashboard, open App roles and add each teammate as Admin or Developer. Don't use Tester: on the default Limited tier, Meta's table names only app admins or developers as able to make API calls for advertisers.",
        "Each teammate accepts the invite from their own Meta developer account.",
        "Check that each teammate also has access to the ad account in Meta Business Suite or Ads Manager; a role on the app alone does not give access to an ad account.",
      ],
      links: [{ label: "Access levels (Meta)", url: U.accessLevels }],
      effortMinutes: { min: 5, max: 15, claimId: "c-est-dashboard" },
      claimIds: ["c-role-only", "c-own-standard", "c-limited-tier"],
    },
    {
      id: "composio-config",
      title: "Create a Meta Ads auth config in Composio with your own app",
      actor: "you",
      gate: "none",
      detail:
        "Composio's Meta Ads page has no setup steps, redirect URI or default scope list for your own app, so use Composio's general custom-credentials flow. The redirect URI must be identical in Composio and in Meta.",
      substeps: [
        "In the Composio dashboard, open Auth Configs, click Create Auth Config and pick Meta Ads (slug METAADS).",
        "Choose OAuth2 and turn on Use your own developer credentials.",
        "Paste the Meta App ID as Client ID and the App Secret as Client Secret.",
        "Copy the redirect URI the form shows and set oauth_redirect_uri (the Redirect URI field) to that same value. Composio's docs show both https://backend.composio.dev/api/v1/auth-apps/add and https://backend.composio.dev/api/v3/toolkits/auth/callback, so use the one in your own form, in both places.",
        "In the Meta App Dashboard, add that exact URI to Valid OAuth Redirect URIs in your app's Facebook Login (or Facebook Login for Business) settings. Strict Mode accepts only an exact match.",
        "Set Scopes to ads_read. Add another permission only when a tool you use says it needs it (for example, catalog tools need catalog_management).",
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio: Meta Ads toolkit", url: "https://docs.composio.dev/toolkits/metaads" },
        { label: "Composio: managed vs your own app", url: "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app" },
        { label: "Facebook Login security (Strict Mode)", url: U.loginSecurity },
      ],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-dashboard" },
      claimIds: ["c-composio-metaads", "c-redirect"],
    },
    {
      id: "connect-test",
      title: "Connect your account and make the first ads_read call",
      actor: "you",
      gate: "none",
      detail:
        "Log in through Composio with a Facebook account that has an Admin or Developer role on the app and access to the ad account. One successful read proves the setup, and it also counts toward the call App Review requires before you can request Advanced access.",
      substeps: [
        "Click Connect Account on the auth config (or start a connection from your code) and approve Meta's consent screen. Check that it lists ads_read and your app's name.",
        "Confirm the connected account shows ACTIVE in Composio.",
        "Run METAADS_GET_AD_ACCOUNTS, then METAADS_GET_INSIGHTS for one ad account and a short date range.",
      ],
      links: [{ label: "Composio: Meta Ads toolkit", url: "https://docs.composio.dev/toolkits/metaads" }],
      effortMinutes: { min: 5, max: 15, claimId: "c-est-dashboard" },
      claimIds: ["c-role-only", "c-limited-tier", "c-warmup"],
    },
    {
      id: "limited-tier",
      title: "Stay under the Limited tier's rate cap",
      actor: "agent",
      gate: "rate-cap",
      detail:
        "New apps get the Limited tier of the Marketing API Access Tier, which Meta calls heavily rate-limited and for development only. Each ad account allows a score of 60 (a read costs 1 point), and hitting it blocks you for 300 seconds. A daily report on a few accounts fits; constant polling does not.",
      substeps: [
        "Batch: ask for all the metrics and the whole date range in one insights call instead of one call per metric or per day.",
        "Cache results and schedule reports instead of polling.",
        "On error 17 or 613, stop calling that ad account for 300 seconds before retrying.",
      ],
      links: [
        { label: "Marketing API rate limiting", url: U.rate },
        { label: "Marketing API authorization (tiers)", url: U.authz },
      ],
      agentCan:
        "Write the throttle: a per-ad-account budget under the score cap, batched insights calls, caching, and a 300-second back-off on errors 17 and 613.",
      agentPrompt:
        "Add a rate-limit guard around our Meta Marketing API reads (we call them through Composio's METAADS tools). Our app is on the Limited tier of the Marketing API Access Tier: each ad account allows a score of 60, a read costs 1 point, the score decays over 300 seconds, and hitting the cap blocks that ad account for 300 seconds. 1) Keep a per-ad-account budget and stay under 50 points per 5 minutes. 2) Fetch all needed metrics and the full date range in one METAADS_GET_INSIGHTS call instead of many; cache results for the day. 3) On Meta error code 17 or 613, stop calling that ad account for 300 seconds, then retry once and log it. 4) If the response exposes the X-Ad-Account-Usage header, log its ads_api_access_tier value. Do not add new permissions or scopes.",
      ifBlocked: [
        {
          symptom: "Calls fail with error 17 (\"User request limit reached\") or 613 (\"too many calls from this ad-account\").",
          cause: "You reached the Limited tier's maximum score of 60 for that ad account.",
          fix: "Wait 300 seconds, then cut call volume: batch metrics and dates into one insights call and cache results. If you need steady higher volume, you need the Full tier, which goes through App Review (see the client-ads path).",
          claimIds: ["c-limited-tier", "c-full-tier"],
        },
        {
          symptom: "A teammate cannot grant access, or the consent screen or their calls fail.",
          cause:
            "They have no role on the app, or only the Tester role. Standard access permissions can only be requested from people with a role, and on the Limited tier Meta's table names only app admins or developers as able to make API calls for advertisers.",
          fix: "Add them under App roles as Developer (or Admin), or change a Tester to Developer; have them accept the invite, then connect again.",
          claimIds: ["c-role-only", "c-limited-tier"],
        },
      ],
      claimIds: ["c-limited-tier"],
    },
    {
      id: "business-verification",
      title: "Verify your business",
      actor: "you",
      gate: "business-verification",
      detail:
        "Advanced access needs your app to be connected to a business that has completed Business Verification. Until then, people from other businesses cannot grant your app permissions. Meta gives no timeline, so start this on day one while you build.",
      substeps: [
        "In the App Dashboard, go to Settings > Basic > Verification and click Start Verification.",
        "Connect the app to your business portfolio, or create one when prompted.",
        "If the business is not verified yet, click Start Business Verification. A Business Admin completes it in Business Manager, using the document list in Meta's Business Help Center.",
        "Come back to Settings > Basic and check that the status moves from Pending to Verified.",
      ],
      links: [
        { label: "Business Verification (Meta)", url: U.bv },
        { label: "About Business Verification (Business Help Center)", url: "https://www.facebook.com/business/help/1095661473946872" },
      ],
      youMust: "Only an Admin of the business portfolio can complete verification, with your legal business details and documents.",
      effortMinutes: { min: 30, max: 90, claimId: "c-est-bv" },
      wait: { min: null, max: null, known: false, claimIds: ["c-bv"] },
      ifBlocked: [
        {
          symptom: "You can connect the app to a business but cannot finish verification.",
          cause: "Any app Administrator can connect the app to a business, but only someone with an Admin role in the business can complete verification.",
          fix: "Ask an Admin of the business portfolio to complete it in Business Manager.",
          claimIds: ["c-bv"],
        },
        {
          symptom: "Status stays Pending and App Review asks you to finish verification first.",
          cause: "Meta's developer pages give no timeline for Business Verification.",
          fix: "Keep building and recording in Development mode while you wait; App Review prompts for verification after you select permissions, so start it well before you plan to submit.",
          claimIds: ["c-bv"],
          estimateReason: "No official timeline exists, so the only fix is to start verification early and work in parallel.",
        },
        {
          symptom: "After approval, clients still cannot grant your app access.",
          cause: "Until the connected business is verified, users from other businesses cannot grant the app permissions.",
          fix: "Check that Settings > Basic > Verification shows a verified business connected to this app.",
          claimIds: ["c-bv"],
        },
      ],
      claimIds: ["c-bv"],
    },
    {
      id: "warm-up-call",
      title: "Make sure an ads_read call is logged before you submit",
      actor: "agent",
      gate: "none",
      detail:
        "The Request advanced access button stays grey until Meta has logged a successful call with each permission you request. The call must be within 30 days before you submit, and logging can take up to 2 days.",
      substeps: [
        "With the role-user connection from the previous step, run one successful METAADS_GET_INSIGHTS call (or use the Graph API Explorer).",
        "Wait up to 2 days, then check that Request advanced access is clickable for ads_read in App Review > Permissions and Features.",
        "If you submit more than 30 days later, make another call first.",
      ],
      links: [
        { label: "App Review submission walkthrough", url: U.submission },
        { label: "Graph API Explorer", url: "https://developers.facebook.com/tools/explorer/" },
      ],
      agentCan: "Run the read call through the existing Composio connection and note the date, so you know when the 30-day window closes.",
      ifBlocked: [
        {
          symptom: "Request advanced access is greyed out for ads_read.",
          cause: "No successful ads_read call has been logged yet, or the last one is more than 30 days old.",
          fix: "Make a successful ads_read call with your app or the Graph API Explorer and wait up to 2 days for Meta to log it.",
          claimIds: ["c-warmup"],
        },
      ],
      claimIds: ["c-warmup"],
    },
    {
      id: "app-settings",
      title: "Fill in the settings reviewers check",
      actor: "you",
      gate: "none",
      detail:
        "App Review asks you to confirm the Settings > Basic fields, and several are required to switch to Live. Finish them before you record and submit: changing settings after you submit may need re-review. The full list is in the pre-submission checklist below.",
      substeps: [
        "Settings > Basic: upload a 1024x1024 app icon with no Meta logos or trademarks, and set a display name without \"Facebook\" or \"FB\".",
        "Set Contact Email to an inbox you read, a Category that fits, and App Purpose to Clients.",
        "Add a Privacy Policy URL and a Terms of Service URL.",
        "Add a User Data Deletion instructions URL, or a Data Deletion Request callback over HTTPS.",
        "Check the app is connected to your verified business portfolio.",
      ],
      links: [
        { label: "Basic settings (Meta)", url: U.basic },
        { label: "Data deletion callback (Meta)", url: U.deletion },
      ],
      effortMinutes: { min: 60, max: 180, claimId: "c-est-settings" },
      claimIds: ["c-app-settings"],
    },
    {
      id: "record-screencast",
      title: "Record the ads_read screencast",
      actor: "you",
      gate: "none",
      detail:
        "Reviewers follow your recording to test the app, and a permission with no recording is not approved. Show the full Facebook login grant, a business opening its ad data, and Impressions, Conversions, Spend, Clicks and Reach in your app. The script is below.",
      substeps: [
        "Set the app UI to English if possible, lower your monitor width to 1440 or less, record at 1080 or better, and turn audio off.",
        "Follow the screencast script in the guidance below.",
        "Add captions for anything that is not obvious, then export one file for ads_read.",
      ],
      links: [
        { label: "App Review submission walkthrough (screen recordings)", url: U.submission },
        { label: "ads_read in the permissions reference", url: U.permissions },
      ],
      effortMinutes: { min: 60, max: 180, claimId: "c-est-screencast" },
      claimIds: ["c-review-materials", "c-rejections"],
    },
    {
      id: "write-use-case",
      title: "Draft the use-case text and submit for App Review",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Each requested permission needs its own specific description and recording. An agent can draft the ads_read text from the template; you check it, answer the data handling questions, and press Submit.",
      substeps: [
        "App Review > Permissions and Features: find ads_read and click Request advanced access. If the Marketing API Access Tier still shows Limited, select it in the same request (you can select more than one feature). Then click Continue the Request.",
        "Complete Business Verification if prompted, then answer the data handling questions.",
        "Complete App Settings, then Complete App Verification: say how reviewers can reach and test the app. Never include your personal Meta login.",
        "Under Requested Permissions and Features, open ads_read, paste the description and upload the recording. If you added the Marketing API Access Tier, open it too and fill in what it asks for.",
        "Click Submit for Review and agree to the Platform Onboarding Terms.",
      ],
      links: [{ label: "App Review submission walkthrough", url: U.submission }],
      agentCan: "Draft the ads_read usage description from facts about your product, in Meta's question format.",
      youMust: "Check every sentence matches what the recording shows, answer the data handling questions, accept the terms and press Submit.",
      agentPrompt:
        "Draft the App Review usage description for the ads_read permission of our Meta app. Facts: product name [..]; what our agent does with ad data [..]; who connects (businesses outside our team, e.g. agency clients) [..]; which metrics we show [Impressions, Conversions, Spend, Clicks, Reach]; where the data is stored and for how long [..]. Meta's rules: be as specific as possible and answer four questions: How does this permission help my app users? Why does my app need it? How does my app use the data it gives access to? Why would my app be less useful without it? Give specific examples of why the app needs ads and related statistics on behalf of other businesses. Mention only ads_read; do not describe permissions we are not requesting. Point to the screen recording by timestamp (login grant, ad account choice, metrics view). Plain English, under 250 words, no marketing language, not copied from any other permission's description. After the draft, list every fact you had to guess so I can fix it before submitting.",
      effortMinutes: { min: 20, max: 45, claimId: "c-est-usecase" },
      claimIds: ["c-review-materials", "c-reviewer-access", "c-warmup", "c-full-tier"],
    },
    {
      id: "app-review",
      title: "Wait for App Review",
      actor: "provider",
      gate: "review",
      detail:
        "Meta's submission guide says you should receive a decision within a week. Reviewers test with their own test accounts and follow your recording; if they cannot reach the app, the whole submission is rejected.",
      substeps: [
        "Watch the primary contact inbox and the App Dashboard for the decision.",
        "If something is rejected, fix exactly what the notice names and submit again.",
      ],
      links: [
        { label: "App Review overview (Meta)", url: U.appReview },
        { label: "Common mistakes (Meta)", url: U.mistakes },
      ],
      wait: { min: null, max: { value: 1, unit: "weeks" }, known: true, claimIds: ["c-review-week"] },
      ifBlocked: [
        {
          symptom: "You cannot request advanced access: the button is grey.",
          cause: "No successful ads_read call logged in the 30 days before submitting.",
          fix: "Make a successful call and wait up to 2 days for it to be logged.",
          claimIds: ["c-warmup"],
        },
        {
          symptom: "Whole submission rejected: app inaccessible, or Facebook Login not found or not working.",
          cause: "Reviewers could not reach the app or log in with their own test accounts.",
          fix: "Make sure your app's site is reachable from the internet, Facebook Login is easy to find on it, and the login works with a role user. Reachable does not mean switching the Meta app to Live: keep it in Development mode until approval, where only role users can grant permissions. In Complete App Verification, set the Meta authentication option to Yes and describe step by step how reviewers reach the login and the ads data. Meta tests with its own test accounts; never include your personal login.",
          claimIds: ["c-rejections", "c-reviewer-access", "c-live-mode"],
        },
        {
          symptom: "ads_read rejected: recording missing, or it does not show the data.",
          cause: "A permission without a screen recording is not approved, and the ads_read recording must show the login grant and the metrics.",
          fix: "Re-record following the script: full login grant, a business opening its ad data, and Impressions, Conversions, Spend, Clicks and Reach on screen.",
          claimIds: ["c-review-materials", "c-rejections"],
        },
        {
          symptom: "Rejected for requesting permissions the app does not use.",
          cause: "Selecting unneeded permissions, or permissions you might need later, is a common reason for rejection.",
          fix: "Request only advanced access for ads_read plus the Marketing API Access Tier feature (if it still shows Limited); request others in a later submission when the app uses them.",
          claimIds: ["c-rejections", "c-full-tier"],
        },
      ],
      claimIds: ["c-review-week", "c-rejections"],
    },
    {
      id: "go-live",
      title: "Switch the app to Live only after approval",
      actor: "you",
      gate: "none",
      detail:
        "Live mode allows only approved permissions, even for people with a role on the app. Switch after App Review approves ads_read, not earlier because a setup page says to publish.",
      substeps: [
        "Confirm ads_read shows Advanced access in App Review > Permissions and Features.",
        "Use the app mode toggle in the App Dashboard toolbar to switch to Live.",
        "Confirm App Review > Permissions and Features shows Full access for the Marketing API Access Tier before you connect any client account.",
        "Connect a client account through Composio and run one insights call to confirm.",
      ],
      links: [{ label: "App modes (Meta)", url: U.modes }],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-dashboard" },
      claimIds: ["c-live-mode", "c-publish-conflict", "c-limited-tier"],
    },
    {
      id: "full-tier",
      title: "Reach the Full tier before clients connect",
      actor: "you",
      gate: "rate-cap",
      detail:
        "The Marketing API Access Tier is separate from ads_read's access level, and Meta says the default Limited tier is for development only, not for production apps running for live advertisers. While still in development, make at least 500 successful Marketing API calls in 15 days, with errors under 15% of the last 500, on your own or test ad accounts as people with a role on the app. Then request the upgrade: Meta's table says to click +Upgrade but labels Full \"after App Review\" and gives no wait, so allow time for a review.",
      substeps: [
        "Check your tier in App Review > Permissions and Features (search for both \"Marketing API Access Tier\" and \"Ads Management Standard Access\").",
        "In Development mode, have your app make real, successful reads on your own or test ad accounts, logged in as Admins or Developers, until you have 500+ successful calls in the last 15 days and errors under 15% of the last 500. Stay under the Limited score cap while you do it.",
        "Once eligible, click Upgrade for the Marketing API Access Tier feature. If ads_read is not approved yet, request both in the same App Review submission.",
        "Do not connect client accounts until the tier shows Full access. Keep the calls successful afterwards: the same numbers apply to keep your status.",
      ],
      links: [
        { label: "Marketing API authorization: Get Full access", url: U.authz },
        { label: "Marketing API rate limiting", url: U.rate },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-dashboard" },
      wait: { min: null, max: null, known: false, claimIds: ["c-full-tier-upgrade"] },
      ifBlocked: [
        {
          symptom: "The Upgrade button is not available.",
          cause: "Fewer than 500 successful Marketing API calls in the last 15 days, or an error rate of 15% or more over the last 500 calls.",
          fix: "Keep running real, successful reads on your own or test ad accounts (fix failing calls first), then check again.",
          claimIds: ["c-full-tier"],
        },
        {
          symptom: "The upgrade request is refused, or stays pending.",
          cause: "Meta grants Full through App Review and gives no timeline or refusal reasons specific to the tier.",
          fix: "Read the notice, fix what it names, check the call count and error rate still meet the bar, and request again. Keep clients off the app until the tier shows Full.",
          claimIds: ["c-full-tier", "c-full-tier-upgrade"],
          estimateReason:
            "No Meta page lists refusal reasons for the tier upgrade; this follows the general App Review advice to fix what the notice names and resubmit.",
        },
        {
          symptom: "ads_read is approved but the tier still shows Limited.",
          cause:
            "The tier is a separate feature from ads_read's access level, and Meta says Limited is for development only, not for production apps running for live advertisers.",
          fix: "Do not onboard client accounts yet. Keep making successful calls on your own or test accounts until you qualify, then request Full.",
          claimIds: ["c-limited-tier", "c-full-tier"],
        },
      ],
      claimIds: ["c-full-tier", "c-full-tier-upgrade", "c-limited-tier"],
    },
  ],

  claims: [
    // ---- Access level and roles ----
    {
      id: "c-own-standard",
      text: "Standard access to ads_read is enough for your own ad accounts; reading other people's ad accounts needs Advanced access.",
      label: "official",
      sources: [
        {
          url: U.authz,
          quote:
            "If your app is only managing your ad account, standard access to the ads_read and ads_management permissions are sufficient. If your app is managing other people's ad accounts, you need advanced access to the ads_read and/or ads_management permissions.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote: "In your app's dashboard, you can set roles for yourself or team members as necessary: Admin, Developer, Tester.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-role-only",
      text: "Standard access permissions can only be granted by people with a role on the app, and an app used only by them needs neither App Review nor Business Verification.",
      label: "official",
      sources: [
        {
          url: U.accessLevels,
          quote:
            "Permissions with Standard Access, however, can only be requested from app users who have a role on the requesting app",
          fetchedAt: D,
        },
        {
          url: U.appReview,
          quote: "If your app will only be used by app users who have a role on the app itself, App Review is not required.",
          fetchedAt: D,
        },
        {
          url: U.bv,
          quote: "If your app will only be used by app users who have a role on the app itself you do not need to complete verification",
          fetchedAt: D,
        },
      ],
    },
    // ---- Tier and rate limits ----
    {
      id: "c-limited-tier",
      text: "New apps get the Limited tier of the Marketing API Access Tier, which Meta calls heavily rate-limited, for development only and not for production apps running for live advertisers; its row names app admins or developers as the people who make API calls for advertisers, the maximum score is 60 per ad account, reads cost 1 point, and hitting it blocks you for 300 seconds.",
      label: "official",
      sources: [
        {
          url: U.rate,
          quote:
            "When you add the Marketing API product in your App Dashboard, you will get the Limited tier of Marketing API Access Tier by default. This will give you development access to the Marketing API.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote: "Heavily rate-limited per ad account. For development only. Not for production apps running for live advertisers.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote:
            "Manage an unlimited number of ad accounts. App admins or developers can make API calls on behalf of ad account admins or advertisers.",
          fetchedAt: D,
        },
        {
          url: U.rate,
          quote:
            "If your app is in the Marketing API development tier: Your maximum score is 60. The decay rate is 300 seconds. You will be blocked for 300 seconds if you reach the maximum score.",
          fetchedAt: D,
        },
        {
          url: U.rate,
          quote: "Generally speaking, a read API call is equal to 1 point, and a write API call is equal to 3 points",
          fetchedAt: D,
        },
        {
          url: U.rate,
          quote: "17, Error subcode: 2446079, Message: User request limit reached. 613, Error subcode: 1487742",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-full-tier",
      text: "Full tier needs at least 500 successful Marketing API calls in the last 15 days and an error rate under 15% over the last 500 calls; it is a feature separate from a permission's access level, Meta's tier table heads it \"Full access (after App Review)\", and one App Review request can include more than one feature.",
      label: "official",
      sources: [
        {
          url: U.authz,
          quote:
            "In order to get Full access of Marketing API Access Tier, your app needs to meet these requirements: Have successfully made at least 500 Marketing API calls in the last 15 days. Have made Marketing API calls with an error rate of less than 15% in the last 500 calls.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote:
            "The use of the term \"standard access\" here refers to platform-wide access levels and is not related to the Marketing API Access Tier",
          fetchedAt: D,
        },
        {
          url: U.rate,
          quote:
            "you can click Upgrade for the Marketing API Access Tier feature in your App Review dashboard. Your app needs 500+ Marketing API calls in the past 15 days and an error rate below 15% for the last 500 calls.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote: "Full access (after App Review)",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote:
            "You can select one or more features. Once you have selected your options, click Continue the Request.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-full-tier-upgrade",
      text: "Meta's tier table says you get Full by clicking +Upgrade in the App Dashboard once you meet the requirements, while the same page says your tier depends on App Review approval and the rate-limiting page says to upgrade in App Review; no page gives a wait for the upgrade.",
      label: "docs-disagree",
      sources: [
        {
          url: U.authz,
          quote:
            "Click +Upgrade for the Marketing API Access Tier feature in your App Dashboard. Your app must meet the requirements below.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote: "Your tier is determined by whether your app has been approved through App Review.",
          fetchedAt: D,
        },
        {
          url: U.rate,
          quote:
            "If you need to upgrade to get more rate limiting quota, upgrade to Full access of Marketing API Access Tier in App Review.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-tier-naming",
      text: "Meta's pages use two names for the same feature: the authorization page says Ads Management Standard Access is now Marketing API Access Tier, while other pages still use the old name or call Full access the standard tier.",
      label: "docs-disagree",
      sources: [
        {
          url: U.authz,
          quote:
            "Ads Management Standard Access is now Marketing API Access Tier ... Tier labels have been updated: \"Standard Access\" is now Limited Access ... and \"Advanced Access\" is now Full Access",
          fetchedAt: D,
        },
        {
          url: U.systemUsers,
          quote:
            "If you want to increase your System User limits you would have to get Advanced Access level to Ads Management Standard Access feature.",
          fetchedAt: D,
        },
        {
          url: U.permissions,
          quote: "leads_retrieval Dependencies Ads Management Standard Access ads_management ads_read business_management",
          fetchedAt: D,
        },
        {
          url: U.rate,
          quote:
            "You are in the standard tier of Marketing API access if you have Full access of the Marketing API Access Tier feature.",
          fetchedAt: D,
        },
      ],
    },
    // ---- Business Verification ----
    {
      id: "c-bv",
      text: "Advanced access needs Business Verification, started from Settings > Basic > Verification and completed only by a Business Admin; until then, users from other businesses cannot grant your app permissions.",
      label: "official",
      sources: [
        {
          url: U.accessLevels,
          quote: "However, Business Verification is required to get Advanced Access.",
          fetchedAt: D,
        },
        {
          url: U.bv,
          quote:
            "Until then, app users from other Businesses will be unable to grant these apps permissions and all features will be inactive.",
          fetchedAt: D,
        },
        {
          url: U.bv,
          quote:
            "Note that anyone with an Administrator role on your app can connect it to a Business, but only someone with an Admin role in the Business will be able to complete the verification process.",
          fetchedAt: D,
        },
        {
          url: U.bv,
          quote: "Load your app in the App Dashboard and go to Settings>Basic>Verification and click the Start Verification button",
          fetchedAt: D,
        },
      ],
    },
    // ---- App Review ----
    {
      id: "c-review-week",
      text: "Meta's submission guide says you should receive an App Review decision within a week of submitting.",
      label: "official",
      sources: [
        {
          url: U.submission,
          quote:
            "Once you accept the terms and submit, your submission will be queued and you should receive a decision within a week.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-warmup",
      text: "The Request advanced access button stays grey until a successful call with that permission is logged; the call must be within 30 days before you submit, and logging takes up to 2 days.",
      label: "official",
      sources: [
        {
          url: U.submission,
          quote:
            "Note that the Request advanced access button will remain grayed out until a successful API has been logged in our system. A successful call must be made within 30 days of submitting for App Review.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "The API call data will be logged within 2 days of your successful API call. Calls can be made using your app or the Graph API Explorer tool.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-review-materials",
      text: "For ads_read, Meta asks for specific examples of why you need other businesses' ad data and a recording of the login grant and the metrics; recordings should be 1080 or better, at most 1440 wide, with no audio, with the app UI in English if possible, and with captions or tool-tips if the app is not in English or any part is not self-explanatory.",
      label: "official",
      sources: [
        {
          url: U.permissions,
          quote:
            "Provide specific examples of why your app requires accessing ads and related statistics on behalf of other businesses.",
          fetchedAt: D,
        },
        {
          url: U.permissions,
          quote:
            "Demonstrate the complete Facebook login process on your app platform, showing how your app user grants your app this permission. 2. Demonstrate how a business can access ads performance data on your app platform after granting the permission.",
          fetchedAt: D,
        },
        {
          url: U.permissions,
          quote:
            "Showcase that the ads performance data, such as Impressions, Conversions, Spend, Clicks, and Reach, are displayed successfully on your app platform.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "Make sure to record in high-resolution, 1080 or better ... Decrease your monitor's resolution to a width of 1440 or less. ... Omit audio; our reviewers will not listen to it.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote: "If possible, please set the app UI language to English before recording the screen recording.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "If your app is not available in English, or if there are any parts of the app that are not self-explanatory, please provide captions and tool-tips to explain what is happening on screen.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote: "Each permission and feature must have its own description. Do not copy and paste.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-reviewer-access",
      text: "Reviewers test your app with their own test accounts, so it must be publicly reachable or come with access instructions, Complete App Verification asks whether people sign in with Meta, and you must not include your personal Meta credentials.",
      label: "official",
      sources: [
        {
          url: U.submission,
          quote: "Your app must be publicly available or you must provide instructions on how to access it.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "If app users can sign into your app using any of Meta's authentication solutions, set the radio button to Yes.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "We will test your app using our own test accounts. Do not include your personal Meta Technologies app account's credentials.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-rejections",
      text: "Meta lists six common mistakes (app inaccessible, recording missing, app unfinished, permissions you might need later, Facebook Login missing or broken, a fake account), and calls unneeded permissions a common reason for rejection.",
      label: "official",
      sources: [
        {
          url: U.mistakes,
          quote:
            "Your app is inaccessible ... A screen recording of a permission or feature is missing ... You are still developing your app ... You are requesting a permission or feature you might need later ... Facebook Login is not working or can't be located ... You used a fake account",
          fetchedAt: D,
        },
        {
          url: U.permissions,
          quote: "Selecting unneeded permissions is a common reason for rejection during app review.",
          fetchedAt: D,
        },
      ],
    },
    // ---- App modes ----
    {
      id: "c-live-mode",
      text: "Switch to Live only after App Review: Live mode allows only approved permissions, even for people with a role on the app, and until then Development mode lets only role users grant permissions.",
      label: "official",
      sources: [
        {
          url: U.submission,
          quote:
            "If your app has modes, you should only switch it to Live mode after you have completed App Review. Apps in Live mode can only request approved permissions from app users, and only approved features will be active for app users.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "This restriction applies to everyone, even users who have a role on the app itself, so switching to Live mode prematurely may make your app unusable for users who have a role on your app.",
          fetchedAt: D,
        },
        {
          url: U.modes,
          quote: "Apps in Development mode can only request permissions from role users",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-publish-conflict",
      text: "Composio's FACEBOOK setup steps end with \"Publish the app\", while Meta says to switch to Live only after App Review.",
      label: "docs-disagree",
      sources: [
        {
          url: U.cFacebook,
          quote: "It must exactly match the oauth_redirect_uri field in your Composio auth config. ... Publish the app.",
          fetchedAt: D,
        },
        {
          url: U.modes,
          quote:
            "You should only switch the app to Live mode after you have completed app development and have completed App Review.",
          fetchedAt: D,
        },
      ],
    },
    // ---- Settings, deletion, use case ----
    {
      id: "c-use-case-bundle",
      text: "The \"Measure ad performance data with Marketing API\" use case adds ads_read and the Marketing API Access Tier (Limited by default), and a use case cannot be removed once added.",
      label: "official",
      sources: [
        {
          url: U.createApp,
          quote:
            "Measure ad performance data with Marketing API public_profile ads_read ads_management Marketing API Access Tier business_management pages_read_engagement pages_show_list",
          fetchedAt: D,
        },
        {
          url: U.createApp,
          quote: "Use cases cannot be removed after you create your app.",
          fetchedAt: D,
        },
        {
          url: U.authz,
          quote: "Automatically granted when you add the Marketing API product to your app.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-app-settings",
      text: "Before App Review, set a 1024x1024 icon, privacy policy URL, app purpose, category and contact; Live mode also needs display name, terms of service URL and icon; apps need a data deletion path and, for others' data, a business portfolio.",
      label: "official",
      sources: [
        {
          url: U.submission,
          quote: "Upload a 1024x1024 compliant app icon image to Settings>Basic>App Icon.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "This is the URL that we present to app users in any of Meta's authentication solution interfaces so they can decide whether or not to grant your app any permissions it is requesting.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "Set this to Yourself or your own business if your app is only available to people who have a role on your app ... Otherwise set it to Clients.",
          fetchedAt: D,
        },
        {
          url: U.submission,
          quote:
            "Making changes to your app's basic or advanced settings after you have submitted may require re-review.",
          fetchedAt: D,
        },
        {
          url: U.basic,
          quote:
            "The display name is the user facing name of your app that will be displayed in the App Center. This field is required to switch your app to Live mode.",
          fetchedAt: D,
        },
        {
          url: U.basic,
          quote: "Do not use names that include Facebook or FB, or any names of Facebook products such as Oculus, WhatsApp, or Instagram.",
          fetchedAt: D,
        },
        {
          url: U.basic,
          quote:
            "The Terms of Service URL links to the Terms of Service for your app that applies to your app users. This field is required to switch your app to Live mode.",
          fetchedAt: D,
        },
        {
          url: U.deletion,
          quote: "Apps that access user data must provide a way for users to request that their data be deleted.",
          fetchedAt: D,
        },
        {
          url: U.deletion,
          quote:
            "Your callback must use the secure HTTPS protocol and must be listed in the Data Deletion Request URL field in the Settings in the App Dashboard.",
          fetchedAt: D,
        },
        {
          url: U.createApp,
          quote: "If your app will access data that you don't own or manage, you must connect your app to a business portfolio.",
          fetchedAt: D,
        },
      ],
    },
    // ---- After approval ----
    {
      id: "c-duc",
      text: "Apps with Advanced access must complete Data Use Checkup once a year.",
      label: "official",
      sources: [
        {
          url: U.accessLevels,
          quote:
            "Apps that have Advanced Access for a permission or feature must complete Data Use Checkup, which is an annual process to certify that the app accesses Facebook APIs, products, and data in compliance with our Platform Terms and Developer Policies.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-tokens",
      text: "Ordinary long-lived user tokens last about 60 days and Meta says the lifetime can change, but the same page says apps with \"Standard access\" to the Marketing API get long-lived tokens that do not expire on time, though they can still be invalidated; an expired token cannot be exchanged for a new one, and a permission unused for 90 days must be granted again.",
      label: "official",
      sources: [
        {
          url: U.permissions,
          quote:
            "If your app does not use a permission for 90 days, usually due to user inactivity, your app user must regrant your app that permission.",
          fetchedAt: D,
        },
        {
          url: U.tokens,
          quote:
            "Short-lived tokens typically last about one to two hours, while long-lived tokens last about 60 days. Do not depend on these lifetimes remaining the same",
          fetchedAt: D,
        },
        {
          url: U.tokens,
          quote:
            "Apps with Standard access to the Marketing API receive long-lived tokens that do not expire based on time, though they are still subject to invalidation for other reasons.",
          fetchedAt: D,
        },
        {
          url: U.longLived,
          quote: "You can not use an expired token to request a long-lived token.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-ads-mcp",
      text: "Meta documents a separate ads_mcp_management permission for AI agents that use Meta's ads MCP server, with its own review requirements.",
      label: "official",
      sources: [
        {
          url: U.permissions,
          quote:
            "The ads_mcp_management permission allows your app to access the Meta ads Model Context Protocol (MCP) server and enable AI agents to interact with Meta Ads on behalf of advertisers.",
          fetchedAt: D,
        },
        {
          url: U.permissions,
          quote:
            "Provide specific examples of why your app requires access to Meta's ads MCP server to manage campaigns and business assets on behalf of other businesses.",
          fetchedAt: D,
        },
      ],
    },
    // ---- Raw OAuth flow (oauth block) ----
    {
      id: "c-oauth-endpoints",
      text: "Meta's manual-flow page (written for consumer Facebook Login) sends the user to https://www.facebook.com/v27.0/dialog/oauth, and your server exchanges the code with an HTTP GET to https://graph.facebook.com/v27.0/oauth/access_token, passing client_id, redirect_uri, client_secret and code as query parameters; the redirect URI must be listed under Valid OAuth redirect URIs and must match the one used to start login.",
      label: "official",
      sources: [
        {
          url: U.manualFlow,
          quote:
            "Your app must initiate a redirect to an endpoint which will display the login dialog: ... https://www.facebook.com/v27.0/dialog/oauth?client_id={app-id}",
          fetchedAt: D,
        },
        {
          url: U.manualFlow,
          quote:
            "To get an access token, make an HTTP GET request to the following OAuth endpoint: ... GET https://graph.facebook.com/v27.0/oauth/access_token?client_id={app-id} &redirect_uri={redirect-uri} &client_secret={app-secret} &code={code-parameter}",
          fetchedAt: D,
        },
        {
          url: U.manualFlow,
          quote:
            "This argument is required and must be the same as the original `request_uri` that you used when starting the OAuth login process.",
          fetchedAt: D,
        },
        {
          url: U.manualFlow,
          quote:
            "The call will need to be server-to-server, since it involves your app secret. (Your app secret should never end up in client code.)",
          fetchedAt: D,
        },
        {
          url: U.manualFlow,
          quote:
            "Under **Products** in the App Dashboard’s left side navigation menu, click **Facebook Login**, then click **Settings**. Verify the **Valid OAuth redirect URIs** in the **Client OAuth Settings** section.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-scope",
      text: "On Meta's consumer Facebook Login manual-flow page, the login dialog's scope parameter is a comma or space separated list of permissions, response_type=code is the default, and a permission the user declined is only asked again when the URL adds auth_type=rerequest.",
      label: "official",
      sources: [
        {
          url: U.manualFlow,
          quote:
            "`scope`. A comma or space separated list of [Permissions](https://developers.facebook.com/docs/facebook-login/permissions) to request from the person using your app.",
          fetchedAt: D,
        },
        {
          url: U.manualFlow,
          quote:
            "This is the default behavior if this parameter is not specified. It’s most useful when your server will be handling the token.",
          fetchedAt: D,
        },
        {
          url: U.manualFlow,
          quote:
            "once someone has declined a permission, the Login Dialog will not re-ask them for it unless you explicitly tell the dialog you’re re-asking for a declined permission. ... You do this by adding the `auth_type=rerequest` parameter to your Login Dialog URL",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-flb",
      text: "Apps created with a use case that supports Facebook Login for Business use it automatically and cannot switch back to Facebook Login. Its login is driven by a configuration you create under Facebook Login for Business > Configurations: config_id replaces scope (scope can still be sent for User access tokens, but Meta recommends against it), and every permission requested must be granted or the app gets none.",
      label: "official",
      sources: [
        {
          url: U.createApp,
          quote: "Some products, such as Facebook Login for Business or Webhooks, might be automatically included in your use case.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "New business type apps and new apps created with a use case that supports Facebook Login for Business use it automatically.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "Apps that were created with Facebook Login for Business, such as new business type apps or new apps with a supported use case, can’t switch back to Facebook Login.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote: "In the left side menu, select **Facebook Login for Business**>**Configurations**.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote: "You will receive a **Configuration ID** that you will use in your code to invoke the login dialog.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "Note that `config_id` has replaced `scope` (although `scope` can still be included, we recommend that you do not use it).",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "All permissions that your app asks for during login must be granted by your app user or your app won’t be granted any permissions.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "going to the **App Dashboard**>**Facebook Login for Business**>**Settings** and clicking the **Switch to Facebook Login** link",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-flb-config-id-plain-login",
      text: "Meta's create-app page says only that Facebook Login for Business might be added to an app automatically. Plain Facebook Login does not support config_id: a login dialog invoked with config_id might fail to load there, and config_id has to be replaced with scope.",
      label: "official",
      sources: [
        {
          url: U.createApp,
          quote: "Some products, such as Facebook Login for Business or Webhooks, might be automatically included in your use case.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "if the login dialog for Facebook Login for Business is invoked via configuration id, and if you decide to rollback to Facebook Login, the login dialog might fail to load as Facebook Login does not support the `config_id` parameter and you need to replace the `config_id` parameter with the `scope` parameter instead.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-flb-system-user",
      text: "For automated, continuous access to clients' ad accounts (such as automated retrieval of ads insights), Meta points to a System-user access token configuration: it uses the authorization code grant only, config_id replaces scope (which should not be used), response_type=code and override_default_response_type=true are required, and the token defaults to never expire.",
      label: "official",
      sources: [
        {
          url: U.flb,
          quote:
            "Business integration system user access tokens should be used if your app performs programmatic, automated actions on your business clients’ assets without having to rely on input from an app user, or require re-authentication at a future date.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote: "Automated retrieval of ads insights",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "This is only required if this configuration needs continuous access to business assets, such as Facebook Pages, ad accounts or Instagram accounts.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote:
            "Note that `config_id` has replaced `scope` (which should not be used), the `response_type` has been set to `code`, since business integration system user access tokens require the authorization code grant type, and `override_default_response_type` must be set to `true`.",
          fetchedAt: D,
        },
        {
          url: U.flb,
          quote: "Defaults to **never expire** for the common offline server-to-server communication.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-no-refresh",
      text: "The code exchange returns access_token, token_type and expires_in with no refresh token; the token is short-lived (hours), and your server swaps it for a long-lived token (about 60 days) with grant_type=fb_exchange_token, which is a new string to store; once a token has expired the user must log in again.",
      label: "official",
      sources: [
        {
          url: U.manualFlow,
          quote:
            "The response you will receive from this endpoint will be returned in JSON format and, if successful, is: ... \"access_token\": {access-token}, \"token_type\": {type}, \"expires_in\": {seconds-til-expiration}",
          fetchedAt: D,
        },
        {
          url: U.longLived,
          quote:
            "Default User and Page access tokens are short-lived, expiring in hours, however, you can exchange a short-lived token for a long-lived token.",
          fetchedAt: D,
        },
        {
          url: U.longLived,
          quote: "A long-lived token generally lasts about 60 days.",
          fetchedAt: D,
        },
        {
          url: U.longLived,
          quote:
            "https://graph.facebook.com/{graph-api-version}/oauth/access_token? grant_type=fb_exchange_token& client_id={app-id}& client_secret={app-secret}& fb_exchange_token={your-access-token}",
          fetchedAt: D,
        },
        {
          url: U.longLived,
          quote:
            "This will be a different string than the original token, so if you’re storing these tokens, replace the old one.",
          fetchedAt: D,
        },
        {
          url: U.longLived,
          quote:
            "If the token has expired, your app must send the user through the login flow again to regenerate a new short-lived access token.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-pkce-oidc",
      text: "Meta documents PKCE only for its OIDC code flow, where scope must include openid, a nonce is required, and client_secret becomes optional when you send code_verifier.",
      label: "official",
      sources: [
        {
          url: U.oidc,
          quote:
            "Facebook Login supports the OpenID Connect (OIDC) standard’s Authorization Code flow with Proof Key for Code Exchange (PKCE)",
          fetchedAt: D,
        },
        {
          url: U.oidc,
          quote: "To use OIDC, you must include openid in the list of permissions.",
          fetchedAt: D,
        },
        {
          url: U.oidc,
          quote: "`nonce` | A randomly generated string to further verify the Authentication Token. | Required",
          fetchedAt: D,
        },
        {
          url: U.oidc,
          quote: "The `client_secret` parameter is now optional. If not included in your request, you must specify the `code_verifier`.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-first-call",
      text: "GET /me returns the name and ID of the person whose User access token makes the call, and fields= picks which fields come back.",
      label: "official",
      sources: [
        {
          url: U.graphOverview,
          quote:
            "The `/me` node is a special endpoint that translates to the object ID of the person or Page whose access token is currently being used to make the API calls. If you had a User access token, you could retrieve a User ... name and ID by using:",
          fetchedAt: D,
        },
        {
          url: U.graphOverview,
          quote: "https://graph.facebook.com/USER-ID?fields=id,name,email,picture&access_token=ACCESS-TOKEN",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-bearer",
      text: "Meta's Graph API overview passes the token as an access_token query parameter, while Meta's WhatsApp Cloud API guide sends it to graph.facebook.com as an Authorization: Bearer header.",
      label: "official",
      sources: [
        {
          url: U.graphOverview,
          quote: "https://graph.facebook.com/me?access_token=ACCESS-TOKEN",
          fetchedAt: D,
        },
        {
          url: U.waGetStarted,
          quote:
            "curl 'https://graph.facebook.com/v23.0/<TEST_BUSINESS_PHONE_NUMBER_ID>/messages' ... -H 'Authorization: Bearer <SYSTEM_USER_ACCESS_TOKEN>'",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-appsecret-proof",
      text: "With Require App Secret turned on (App Settings > Advanced > Security), every Graph API call must carry appsecret_proof, a SHA-256 HMAC of the access token keyed with the app secret, or it fails.",
      label: "official",
      sources: [
        {
          url: U.securing,
          quote:
            "The app secret proof is a sha256 hash of your access token, using your app secret as the key.",
          fetchedAt: D,
        },
        {
          url: U.securing,
          quote:
            "To enable **Require App Secret** for all your API calls, go to the Meta App Dashboard and click **App Settings > Advanced** in the left side menu.",
          fetchedAt: D,
        },
        {
          url: U.securing,
          quote:
            "If this setting is enabled, all client-initiated calls must be proxied through your backend where the `appsecret_proof` parameter can be added to the request before sending it to the Graph API, or the call will fail.",
          fetchedAt: D,
        },
      ],
    },
    // ---- Composio ----
    {
      id: "c-composio-metaads",
      text: "Composio's Meta Ads toolkit (METAADS) supports OAUTH2 and API_KEY and offers Composio-managed OAuth; its page lists tools but no setup steps, redirect URI or default scopes.",
      label: "official",
      sources: [
        {
          url: U.cMetaads,
          quote: "Auth: OAUTH2, API_KEY ... Composio-managed OAuth available? Yes ... Slug: METAADS",
          fetchedAt: D,
        },
        {
          url: U.cMetaads,
          quote: "Requires the catalog_management OAuth scope, which is not in the default Meta Ads scopes.",
          fetchedAt: D,
        },
        {
          url: U.cManaged,
          quote: "Composio-managed OAuth available (139) ... Meta Ads METAADS",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-redirect",
      text: "Composio's pages give two callback URLs (v1 on the FACEBOOK page, v3 on the white-labeling page), and Meta accepts only an exact match from Valid OAuth redirect URIs.",
      label: "docs-disagree",
      sources: [
        {
          url: U.cWhiteLabel,
          quote:
            "Register https://backend.composio.dev/api/v3/toolkits/auth/callback as the provider's authorized redirect URI. Set this same URL explicitly as oauth_redirect_uri in Composio.",
          fetchedAt: D,
        },
        {
          url: U.cFacebook,
          quote: "Add https://backend.composio.dev/api/v1/auth-apps/add to the app's OAuth redirect allow list",
          fetchedAt: D,
        },
        {
          url: U.loginSecurity,
          quote:
            "Strict Mode prevents hijacking of your redirect URIs by requiring an exact match from your Valid OAuth redirect URIs list.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-composio-switch",
      text: "Moving from Composio's managed app to your own means every user reconnects and triggers are recreated; the managed app is shared, so its provider rate limits are shared too.",
      label: "official",
      sources: [
        {
          url: U.cMigration,
          quote:
            "Existing users must reconnect. A provider issues OAuth tokens to a specific client ID, so tokens granted to Composio's app only work with Composio's app.",
          fetchedAt: D,
        },
        {
          url: U.cMigration,
          quote: "Trigger instances belong to a connected account, so each reconnected user needs new triggers too.",
          fetchedAt: D,
        },
        {
          url: U.cManagedVsOwn,
          quote:
            "A Composio-managed app works in production. Its OAuth app is shared with other Composio customers, so you may run into shared provider rate limits as your usage grows.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-managed-scopes",
      text: "No Composio page says which Meta permissions the managed METAADS app requests or whether it has Advanced access to ads_read.",
      label: "could-not-verify",
      sources: [{ url: U.cMetaads, quote: "", fetchedAt: D }],
    },
    // ---- Effort estimates ----
    {
      id: "c-est-dashboard",
      text: "Each dashboard form step (create the app, add roles, set up the Composio auth config, connect, switch to Live, click Upgrade) takes about 5 to 30 minutes of your time.",
      label: "estimate",
      estimateReason:
        "Each is a short form or toggle with a handful of fields named in the current Meta and Composio docs. Add time if you must create a business portfolio first or wait for teammates to accept role invites. Not timed by hand.",
    },
    {
      id: "c-est-bv",
      text: "Business Verification takes about 30 to 90 minutes of your own time, not counting Meta's wait.",
      label: "estimate",
      estimateReason:
        "You enter legal business details and upload documents. Meta's developer page defers the document list to its Business Help Center, so the time depends on having those papers ready. Not timed by hand.",
    },
    {
      id: "c-est-settings",
      text: "Filling the reviewed settings takes about 1 to 3 hours.",
      label: "estimate",
      estimateReason:
        "Icon, category and contact take minutes; a privacy policy page, terms of service and data-deletion instructions take longer if you do not have them yet. Not timed by hand.",
    },
    {
      id: "c-est-screencast",
      text: "Recording an ads_read screencast that meets Meta's rules takes about 1 to 3 hours.",
      label: "estimate",
      estimateReason:
        "It needs a working login flow, a test ad account with real data you may show, recording settings (1080 or better, width 1440 or less, no audio), captions, and usually one retake. Not timed by hand.",
    },
    {
      id: "c-est-usecase",
      text: "Checking an agent-drafted use-case description and finishing the submission form takes about 20 to 45 minutes.",
      label: "estimate",
      estimateReason:
        "The agent drafts the text from the template; you correct facts, answer the data handling questions and access instructions, and submit. Not timed by hand.",
    },
  ],

  docs: [
    {
      url: U.authz,
      title: "Authorization (Marketing API)",
      publisher: "Meta for Developers",
      summary:
        "Which access level and Marketing API Access Tier you need, what Limited and Full allow, and the Full-tier requirements; open it first.",
    },
    {
      url: U.rate,
      title: "Rate Limiting (Marketing API)",
      publisher: "Meta for Developers",
      summary: "Score caps, block times and error codes per tier; open it when calls start failing with 17 or 613.",
    },
    {
      url: U.accessLevels,
      title: "Access Levels (Graph API)",
      publisher: "Meta for Developers",
      summary: "Standard vs Advanced access, who can grant each, Business Verification and the yearly Data Use Checkup.",
    },
    {
      url: U.permissions,
      title: "Permissions Reference (ads_read)",
      publisher: "Meta for Developers",
      summary: "What ads_read allows, what App Review asks for it, and the 90-day re-grant rule.",
    },
    {
      url: U.submission,
      title: "App Review submission walkthrough",
      publisher: "Meta for Developers",
      summary:
        "The submission form step by step, screen-recording rules, the warm-up call and the \"within a week\" decision; keep it open while you submit.",
    },
    {
      url: U.bv,
      title: "Business Verification",
      publisher: "Meta for Developers",
      summary: "How to connect your app to a business and who can complete verification.",
    },
    {
      url: U.manualFlow,
      title: "Manually Build a Login Flow (Facebook Login)",
      publisher: "Meta for Developers",
      summary:
        "The raw OAuth flow without an SDK: the login dialog URL and its parameters, the GET code exchange, and re-asking for declined permissions; open it when you write the flow yourself.",
    },
    {
      url: U.flb,
      title: "Facebook Login for Business",
      publisher: "Meta for Developers",
      summary:
        "The business login product that Meta says might be added automatically to an app created from a use case: configurations, config_id in place of scope, User vs System-user access tokens, and why a config_id dialog can fail on plain Facebook Login; open it before you build the login URL.",
    },
    {
      url: U.createApp,
      title: "Create an App",
      publisher: "Meta for Developers",
      summary: "Creating an app from use cases, what each use case adds, and when you must connect a business portfolio.",
    },
    {
      url: U.appReview,
      title: "App Review",
      publisher: "Meta for Developers",
      summary: "When App Review is needed and when it is not (apps used only by people with a role on them).",
    },
    {
      url: U.mistakes,
      title: "Common mistakes (App Review)",
      publisher: "Meta for Developers",
      summary: "The mistakes that get App Review submissions rejected; read it before you submit.",
    },
    {
      url: U.modes,
      title: "App Modes",
      publisher: "Meta for Developers",
      summary: "Development vs Live mode and which permissions each lets your app request.",
    },
    {
      url: U.basic,
      title: "Basic Settings (App Dashboard)",
      publisher: "Meta for Developers",
      summary: "App icon, display name, privacy policy, terms of service and other fields App Review and Live mode need.",
    },
    {
      url: U.deletion,
      title: "Data Deletion Callback",
      publisher: "Meta for Developers",
      summary: "How to give users a way to request deletion of their data, as an instructions URL or an HTTPS callback.",
    },
    {
      url: U.systemUsers,
      title: "System Users (Marketing API)",
      publisher: "Meta for Developers",
      summary: "System users for server-to-server Marketing API calls; cited here for its older \"Ads Management Standard Access\" naming.",
    },
    {
      url: U.loginSecurity,
      title: "Facebook Login Security",
      publisher: "Meta for Developers",
      summary: "Strict Mode and the exact-match rule for Valid OAuth redirect URIs.",
    },
    {
      url: U.tokens,
      title: "Access Tokens (Facebook Login)",
      publisher: "Meta for Developers",
      summary: "Short-lived vs long-lived user token lifetimes and the non-expiring tokens for Marketing API Standard access.",
    },
    {
      url: U.longLived,
      title: "Long-lived access tokens",
      publisher: "Meta for Developers",
      summary: "How to swap a short-lived user token for a long-lived one (about 60 days), since Meta issues no refresh token.",
    },
    {
      url: U.oidc,
      title: "OIDC Code Flow with PKCE for Manually Built Facebook Login Flows",
      publisher: "Meta for Developers",
      summary: "The only Meta page that documents PKCE: it needs the openid permission and a nonce; open it only if you want PKCE or an ID token.",
    },
    {
      url: U.graphOverview,
      title: "Graph API Overview",
      publisher: "Meta for Developers",
      summary: "Nodes, edges, fields and the /me endpoint used for the first test call.",
    },
    {
      url: U.securing,
      title: "Securing Graph API Requests",
      publisher: "Meta for Developers",
      summary: "appsecret_proof and the Require App Secret setting; open it if calls fail after that setting is turned on.",
    },
    {
      url: U.waGetStarted,
      title: "WhatsApp Cloud API Get Started",
      publisher: "Meta for Developers",
      summary:
        "Cited only because its example sends the token to graph.facebook.com as an Authorization: Bearer header, the form the code on this page uses.",
    },
    {
      url: U.cMetaads,
      title: "Meta Ads toolkit (METAADS)",
      publisher: "Composio",
      summary: "Auth schemes, the managed-OAuth flag and the tool list; it has no bring-your-own-app steps.",
    },
    {
      url: U.cManaged,
      title: "Managed OAuth apps",
      publisher: "Composio",
      summary: "The list of toolkits with Composio-managed OAuth; Meta Ads (METAADS) is on it.",
    },
    {
      url: U.cFacebook,
      title: "Facebook toolkit",
      publisher: "Composio",
      summary:
        "Composio's Meta app setup steps for the Facebook toolkit, with the /api/v1/auth-apps/add redirect URI and a \"Publish the app\" step this guide warns against before App Review.",
    },
    {
      url: U.cWhiteLabel,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary: "Using your own OAuth app with Composio and registering /api/v3/toolkits/auth/callback as the redirect URI.",
    },
    {
      url: U.cManagedVsOwn,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary: "When Composio's shared managed app is enough and when to bring your own, including shared rate limits.",
    },
    {
      url: U.cMigration,
      title: "Move from a managed app to your own OAuth app",
      publisher: "Composio",
      summary: "What switching from Composio's managed app costs: every user reconnects and triggers are recreated.",
    },
  ],

  videos: [
    {
      youtubeId: "uVUgUKTz130",
      title: "Mastering the App Review Process: A Guide to Advanced Permissions",
      channel: "Meta Developers",
      official: true,
      note:
        "A 3-minute walkthrough of requesting Advanced permissions through App Review and explaining the use case clearly. It is shown for WhatsApp tech providers (April 2025), so the permission names differ from ads_read; the request-and-explain flow is the same idea.",
      checkedOn: D,
    },
    {
      youtubeId: "k6XaB3Yiw-A",
      title: "Marketing API Video 2: Core Components and Requirements",
      channel: "Meta for Business",
      official: true,
      note:
        "An 8-minute Meta explainer (May 2023) on ownership vs permissions vs access, Business Manager, system users, developer apps, access tokens and app permissions. It predates the current \"Marketing API Access Tier\" naming, so expect older names.",
      checkedOn: D,
    },
  ],

  oauth: {
    authorizeUrl: "https://www.facebook.com/v27.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v27.0/oauth/access_token",
    scopeParam: "scope",
    scopeSeparator: "comma",
    extraAuthorizeParams: { config_id: "YOUR_CONFIG_ID" },
    clientAuth: "body",
    tokenRequest: "query",
    refresh: "no",
    pkce: "unknown",
    firstCall: {
      method: "GET",
      url: "https://graph.facebook.com/v27.0/me?fields=id,name",
      what: "the name and ID of the person who connected",
    },
    notes: [
      "An app created with the \"Measure ad performance data with Marketing API\" use case may get Facebook Login for Business: Meta's create-app page says only that it \"might be automatically included\". If it is there, the app cannot switch back to plain Facebook Login, and its login dialog is driven by a configuration: create one under Facebook Login for Business > Configurations (pick the token type and the ads_read permission), then replace YOUR_CONFIG_ID in the code with the Configuration ID Meta gives you.",
      "Check which login product your app has before you send config_id. If the App Dashboard's left menu shows Facebook Login for Business > Configurations, use config_id as above. If it shows only Facebook Login, drop config_id and keep scope=ads_read: Meta says plain Facebook Login does not support config_id and the login dialog might fail to load.",
      "With config_id, Meta says config_id has replaced scope. For a User access token configuration, scope may still be sent but Meta recommends against it; the code here still sends scope=ads_read. For a System-user access token configuration (Meta's choice for continuous, automated reads of clients' ad accounts), drop scope and add response_type=code and override_default_response_type=true.",
      "Both URLs carry the Graph API version in the path (v27.0 in Meta's manual-flow guide when this was checked). Meta calls scopes \"permissions\"; this guide needs only ads_read.",
      "The code exchange is an HTTP GET with client_id, redirect_uri, client_secret and code as query parameters, not a POST. Run it on your server: it carries your app secret. redirect_uri must be the one you sent to the login dialog.",
      "Register the redirect URI in Valid OAuth redirect URIs. Meta's manual-flow page puts that field under Facebook Login > Settings > Client OAuth Settings; an app on Facebook Login for Business has a Facebook Login for Business > Settings page instead, and where the field sits there was not confirmed in the current dashboard.",
      "There is no refresh token. The code gives a short-lived token (hours). On your server, swap it for a long-lived token (about 60 days) with GET /oauth/access_token?grant_type=fb_exchange_token&client_id=…&client_secret=…&fb_exchange_token=…, and store the new string. Once a token has expired the user must log in again. A System-user access token configuration instead defaults to a token that never expires.",
      "With Facebook Login for Business, every permission you request must be granted or the app gets none. The auth_type=rerequest trick for re-asking a declined permission comes from the consumer Facebook Login page.",
      "PKCE is documented only for Meta's OIDC code flow, which also needs openid in the scope list and a nonce. This flow uses the app secret instead.",
      "Meta's Graph API examples pass access_token as a query parameter; its WhatsApp Cloud API guide sends Authorization: Bearer to the same graph.facebook.com host, as the code here does.",
      "If Require App Secret is on (App Settings > Advanced > Security), every call also needs appsecret_proof, an HMAC-SHA256 of the access token keyed with your app secret.",
    ],
    claimIds: [
      "c-oauth-endpoints",
      "c-oauth-flb",
      "c-oauth-flb-system-user",
      "c-oauth-flb-config-id-plain-login",
      "c-oauth-scope",
      "c-oauth-no-refresh",
      "c-oauth-pkce-oidc",
      "c-oauth-first-call",
      "c-oauth-bearer",
      "c-oauth-appsecret-proof",
      "c-tokens",
    ],
  },

  composio: {
    toolkitSlug: "METAADS",
    toolkitDocsUrl: "https://docs.composio.dev/toolkits/metaads",
    authSchemes: ["OAUTH2", "API_KEY"],
    managedOAuth: "yes",
    fields: ["Client ID (your Meta App ID)", "Client Secret (your Meta App Secret)", "Redirect URI (oauth_redirect_uri)", "Scopes"],
    note:
      "The METAADS page (version 20261204_00, read 2026-12-06) prints no redirect URI and no default scopes. Copy the redirect URI from your own auth config and set oauth_redirect_uri to the same value: Composio's docs show both /api/v1/auth-apps/add and /api/v3/toolkits/auth/callback.",
    claimIds: ["c-composio-metaads", "c-redirect", "c-composio-switch"],
  },

  switchPlan: {
    startOn: "managed",
    switchWhen: [
      "Meta has approved ads_read at Advanced access, your business is verified, and the Marketing API Access Tier shows Full access, so clients can connect to your own app.",
      "You hit rate limits on the shared managed app.",
      "You want your own app name on Meta's consent screen.",
      "If you only read your own team's accounts, skip the managed app: your own app needs no review for that.",
    ],
    switchCost: [
      "Every connected user must reconnect, because Meta tokens belong to the app that issued them, and triggers must be recreated on the new connections.",
      "Until App Review approves ads_read, your own app works only for people with a role on it.",
    ],
    claimIds: ["c-composio-switch", "c-composio-metaads", "c-role-only", "c-full-tier"],
  },

  guidance: [
    {
      title: "Pre-submission checklist",
      items: [
        "App icon: 1024x1024, uploaded at Settings > Basic > App Icon, with no Meta logos or trademarks and no \"Facebook\" or \"FB\".",
        "Display name: no \"Facebook\", \"FB\" or other Meta product names. Required to go Live.",
        "Contact email: an inbox you read; App Review emails go to the primary contact.",
        "Category: one that describes the app accurately.",
        "App Purpose: Clients, because people outside your app's roles will connect.",
        "Privacy Policy URL: Meta shows it on its login and consent screens.",
        "Terms of Service URL: required to go Live.",
        "User data deletion: a deletion instructions URL, or an HTTPS Data Deletion Request callback that returns a status URL and a confirmation code.",
        "Business portfolio: the app is connected to one, and it has completed Business Verification.",
        "Warm-up: at least one successful ads_read call in the 30 days before you submit, already logged (allow 2 days).",
        "Reviewer access: your app's site is publicly reachable (this does not mean switching the Meta app to Live) or you give access instructions. Never your personal Meta credentials.",
        "Settings final: changing basic or advanced settings after you submit may require re-review.",
      ],
      claimIds: ["c-app-settings", "c-bv", "c-warmup", "c-reviewer-access"],
    },
    {
      title: "Why Meta rejects submissions",
      items: [
        "Your app is inaccessible: if reviewers cannot reach it, the whole submission is rejected.",
        "A screen recording for a permission is missing: that permission is not approved.",
        "You are still developing your app: unfinished apps are rejected.",
        "You request a permission you might need later: request it in a later submission instead.",
        "Facebook Login is not working or cannot be found: the whole submission is rejected.",
        "You used a fake account: the whole submission is rejected.",
        "Unneeded permissions: Meta's permissions reference calls this a common reason for rejection. Request only ads_read plus the Marketing API Access Tier feature (if it still shows Limited).",
        "Vague or copied description: each permission needs its own specific description with examples of why you need other businesses' ad data.",
      ],
      claimIds: ["c-rejections", "c-review-materials", "c-full-tier"],
    },
    {
      title: "Screencast script for ads_read",
      items: [
        "Before recording: app UI in English if possible, monitor width 1440 or less, record at 1080 or better, a larger cursor, audio off.",
        "Start logged out. Click your Connect or Continue with Facebook button and show the full Meta consent screen, including ads_read, then click Allow.",
        "Show the business choosing its ad account inside your app.",
        "Open the report your agent produces and show Impressions, Conversions, Spend, Clicks and Reach for that ad account.",
        "Show what the agent does with the data (for example, the summary it writes).",
        "Add captions for anything not obvious. No voice-over: reviewers do not listen.",
      ],
      claimIds: ["c-review-materials"],
    },
    {
      title: "After approval: keep your access",
      items: [
        "Data Use Checkup: once a year for apps with Advanced access.",
        "A user's permission that goes unused for 90 days must be granted again.",
        "Ordinary long-lived user tokens last about 60 days and Meta warns this can change; an expired token cannot be exchanged, so the user logs in again. Meta also says apps with \"Standard access\" to the Marketing API get tokens that do not expire on time but can still be invalidated, and it is unclear which tier that name means.",
        "Full tier: keep 500+ successful calls in 15 days and errors under 15% of the last 500 calls.",
        "Agent builders: Meta also documents ads_mcp_management for its ads MCP server. It is a separate permission with its own review requirements.",
      ],
      claimIds: ["c-duc", "c-tokens", "c-full-tier", "c-ads-mcp"],
    },
  ],

  gotchas: [
    {
      title: "One feature, two names: Ads Management Standard Access vs Marketing API Access Tier",
      detail:
        "The authorization page says \"Ads Management Standard Access is now Marketing API Access Tier\", with Standard renamed Limited and Advanced renamed Full. The system users page still tells you to search App Review for Ads Management Standard Access, the permissions reference still lists it as a leads_retrieval dependency, and the rate-limiting page calls Full access the \"standard tier\". The access-tokens page adds a third use: apps with \"Standard access to the Marketing API\" get tokens that do not expire on time, and that could mean either Limited or Full. Search the dashboard for both names, and don't confuse either with standard access to a permission such as ads_read.",
      claimIds: ["c-tier-naming", "c-full-tier", "c-tokens"],
    },
    {
      title: "Meta's raw login-flow page is for the other login product",
      detail:
        "Meta's \"Manually Build a Login Flow\" page, the only page with the raw OAuth URLs, is written for consumer Facebook Login and uses scope. An app created from the Marketing API use case may get Facebook Login for Business instead (Meta's create-app page says it \"might be automatically included\"), and there Meta says config_id has replaced scope. If your dashboard shows Facebook Login for Business > Configurations, create a configuration and send its config_id; for continuous reads of clients' ad accounts, Meta points to a System-user access token configuration, which must not send scope. If it shows only Facebook Login, drop config_id and keep scope: plain Facebook Login does not support config_id, and the dialog might fail to load.",
      claimIds: ["c-oauth-endpoints", "c-oauth-flb", "c-oauth-flb-system-user", "c-oauth-flb-config-id-plain-login"],
    },
    {
      title: "Composio says publish the app; Meta says wait for App Review",
      detail:
        "Composio's FACEBOOK toolkit page ends its Meta app setup with \"Publish the app.\" Meta says Live mode allows only approved permissions, even for people with a role on the app, and to switch only after App Review. Go Live before ads_read is approved and your own logins, the warm-up call and the screencast stop working. Stay in Development mode until approval.",
      claimIds: ["c-publish-conflict", "c-live-mode"],
    },
    {
      title: "The METAADS page has no bring-your-own-app notes",
      detail:
        "Composio's Meta Ads page (read 2026-12-06) gives the auth schemes, says managed OAuth is available, and lists the tools. Unlike the FACEBOOK page, it has no setup FAQ, no redirect URI and no default scope list. Some tool descriptions say catalog_management \"is not in the default Meta Ads scopes\", but the defaults are not printed. Use this guide's steps and read the permissions on your own consent screen.",
      claimIds: ["c-composio-metaads"],
    },
    {
      title: "Two Composio callback URLs",
      detail:
        "The FACEBOOK page tells you to register /api/v1/auth-apps/add; the white-labeling page says to register /api/v3/toolkits/auth/callback and set the same value as oauth_redirect_uri. Meta's Strict Mode accepts only an exact match. Copy the redirect URI from your own auth config and use that exact value in both places.",
      claimIds: ["c-redirect"],
    },
    {
      title: "Tokens can expire or be invalidated; plan for reconnects",
      detail:
        "Ordinary long-lived user tokens last about 60 days, Meta says the lifetime can change without warning, and an expired token cannot be exchanged for a new one: the user must log in again. The same page says apps with \"Standard access\" to the Marketing API get long-lived tokens that do not expire based on time, though they can still be invalidated for other reasons. Which tier that means is unclear: the authorization page renamed Standard Access to Limited, while the rate-limiting page calls Full the \"standard tier\". Separately, a permission unused for 90 days must be granted again. Either way, build a reconnect prompt into your agent.",
      claimIds: ["c-tokens", "c-tier-naming"],
    },
  ],

  couldNotVerify: [
    "How long Business Verification takes: Meta's developer page gives no timeline and points to a Business Help Center article for the document list, which this guide did not check.",
    "Which permissions Composio's managed METAADS app requests, and whether it has Advanced access to ads_read: no Composio page says.",
    "The default scopes and redirect URI of a METAADS custom auth config: the toolkit page prints neither; read them from your own auth config form.",
    "The exact menu names for App roles and for the Valid OAuth Redirect URIs field in apps created from use cases: not confirmed in the current dashboard.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
