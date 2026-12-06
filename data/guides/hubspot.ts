import type { GuideInput } from "../../lib/guide-schema";

/**
 * HubSpot: hand-checked library guide. Sources read on 2026-12-06 with the same
 * reader the app uses (r.jina.ai). Not tested hands-on.
 */

const F = "2026-12-06";

const HS_CREATE = "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/create-an-app";
const HS_MANAGE = "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/manage-apps-in-hubspot";
const HS_CONFIG = "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/app-configuration";
const HS_LISTING_REQ =
  "https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/app-marketplace-listing-requirements";
const HS_LISTING_HOW =
  "https://developers.hubspot.com/docs/apps/developer-platform/list-apps/listing-your-app/listing-your-app";
const HS_OAUTH_QUICK =
  "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/oauth-quickstart-guide";
const HS_OAUTH_WORKING =
  "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/oauth/working-with-oauth";
const HS_USER_LEVEL =
  "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/user-level-apps";
const HS_ACCOUNT_TYPES = "https://developers.hubspot.com/docs/getting-started/account-types";
const HS_CL_LEGACY = "https://developers.hubspot.com/changelog/legacy-public-app-creation-sunset";
const HS_CL_LIMITS = "https://developers.hubspot.com/changelog/new-marketplace-distribution-app-install-limits";
const HS_CLI_INSTALL =
  "https://developers.hubspot.com/docs/developer-tooling/local-development/hubspot-cli/install-the-cli";
const HS_OAUTH_V3 = "https://developers.hubspot.com/docs/api-reference/legacy/authentication/manage-oauth-tokens";
const HS_OAUTH_V1 = "https://developers.hubspot.com/docs/api-reference/legacy/authentication/oauth-tokens/v1/guide";
const HS_SCOPES = "https://developers.hubspot.com/docs/apps/developer-platform/build-apps/authentication/scopes";
const HS_ACCOUNT_INFO = "https://developers.hubspot.com/docs/api-reference/legacy/account/account-information/guide";
const HS_ACCOUNT_DETAILS =
  "https://developers.hubspot.com/docs/api-reference/legacy/account/account-information/get-account-details";

const CO_HUBSPOT = "https://docs.composio.dev/toolkits/hubspot.md";
const CO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const CO_MANAGED_VS_OWN = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const CO_MIGRATION = "https://docs.composio.dev/docs/migration-guide/managed-to-own-app.md";
const CO_DASHBOARD = "https://dashboard.composio.dev/~/project/auth-configs";

/** Both customer paths ask for the same scopes and face the same managed-app question. */
const CUSTOMER_SCOPES = [
  {
    name: "oauth",
    purpose: "Base scope. Composio suggests keeping it as the only required scope so other scopes can stay optional.",
    claimIds: ["c-composio-scopes"],
  },
  {
    name: "crm.objects.contacts.read",
    purpose: "The agent looks up and searches the customer's contacts (optional).",
    claimIds: ["c-composio-scopes"],
  },
  {
    name: "crm.objects.contacts.write",
    purpose: "The agent creates and updates the customer's contacts (optional).",
    claimIds: ["c-composio-scopes"],
  },
  {
    name: "crm.objects.companies.read",
    purpose: "The agent reads the company a contact or deal belongs to (optional).",
    claimIds: ["c-composio-scopes"],
  },
  {
    name: "crm.objects.deals.read",
    purpose: "The agent reads the customer's deals and stages (optional).",
    claimIds: ["c-composio-scopes"],
  },
  {
    name: "crm.objects.deals.write",
    purpose: "The agent creates deals and moves them between stages (optional).",
    claimIds: ["c-composio-scopes"],
  },
];

const CUSTOMER_MANAGED = {
  value: "unknown" as const,
  note:
    "Customers can connect through Composio's managed HubSpot app today, but it is still awaiting HubSpot approval, so each customer must accept an unverified-app warning. You cannot add scopes to it, and no source says which scopes it holds or whether HubSpot caps its installs. Test it with a real customer account first.",
  claimIds: ["c-composio-managed"],
};

/** Words any customer-facing task uses. They sit on both customer paths; a tie goes to the earlier one (first-customers). */
const CUSTOMER_WORDS = [
  "customers",
  "clients",
  "users' hubspot",
  "saas",
  "multi-tenant",
  "agency clients",
  "connect your crm",
];

const guide = {
  id: "hubspot",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "HubSpot",
    provider: "HubSpot",
    homepage: "https://www.hubspot.com",
    developerPortal: HS_CREATE,
    docsHome: "https://developers.hubspot.com/docs",
  },
  oneLiner:
    "Your own company's HubSpot connects with no approval; serving customers means a 25-install cap until HubSpot lists your app, and listing needs active customer installs plus a manual review.",
  lastChecked: F,

  useCases: [
    {
      id: "team",
      label: "Connect my own company's HubSpot",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "Your agent reads and updates your own company's HubSpot CRM. A privately distributed OAuth app can be installed in up to 10 accounts you allowlist, with no HubSpot review.",
      scopes: [
        {
          name: "oauth",
          purpose: "Base scope. Composio suggests keeping it as the only required scope so other scopes can stay optional.",
          claimIds: ["c-composio-scopes"],
        },
        {
          name: "crm.objects.contacts.read",
          purpose: "The agent looks up and searches contacts (optional in both HubSpot and Composio).",
          claimIds: ["c-composio-scopes"],
        },
        {
          name: "crm.objects.contacts.write",
          purpose: "The agent creates and updates contacts (optional).",
          claimIds: ["c-composio-scopes"],
        },
        {
          name: "crm.objects.companies.read",
          purpose: "The agent reads the company a contact or deal belongs to (optional).",
          claimIds: ["c-composio-scopes"],
        },
        {
          name: "crm.objects.deals.read",
          purpose: "The agent reads deals and their stages (optional).",
          claimIds: ["c-composio-scopes"],
        },
        {
          name: "crm.objects.deals.write",
          purpose: "The agent creates deals and moves them between stages (optional).",
          claimIds: ["c-composio-scopes"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio's managed HubSpot app works, but it is still awaiting HubSpot approval, so every installer sees an unverified-app warning. Its scope set is fixed: you can remove optional scopes but not add new ones, and no source lists its exact scopes. Check the consent screen.",
        claimIds: ["c-composio-managed"],
      },
      stepIds: ["create-project", "configure-hsmeta", "composio-auth-config", "allowlist-install"],
      keywords: [
        "our hubspot",
        "my company's crm",
        "internal",
        "internal tool",
        "our sales team",
        "update our deals",
        "log calls",
        "sales ops",
        "own portal",
        "one account",
      ],
    },
    {
      id: "first-customers",
      label: "Let up to 25 customers connect, before listing",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Your agent product works inside each customer's HubSpot, and you can launch now: once you sign HubSpot's Acceptable Use Policy, your app installs in up to 25 customer accounts with no review. Until HubSpot lists it, installers see an unverified-app warning (or, if you verify your domain, your domain with a 'not reviewed' banner). Past 25 accounts, follow the Marketplace listing path.",
      scopes: CUSTOMER_SCOPES,
      managedCovers: CUSTOMER_MANAGED,
      stepIds: [
        "decide-access-level",
        "create-project",
        "configure-hsmeta",
        "composio-auth-config",
        "begin-publishing",
        "install-cap",
      ],
      keywords: [
        ...CUSTOMER_WORDS,
        "first customers",
        "early customers",
        "beta",
        "pilot",
        "design partners",
        "early access",
      ],
    },
    {
      id: "customers",
      label: "More than 25 customers: list on the HubSpot Marketplace",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Past 25 customer accounts you need a HubSpot Marketplace listing. Listing needs three active installs from unaffiliated customers, which you get on the first-25 path, then a manual review. Approval lifts the install cap and removes the unverified-app warning.",
      scopes: CUSTOMER_SCOPES,
      managedCovers: CUSTOMER_MANAGED,
      stepIds: [
        "decide-access-level",
        "create-project",
        "configure-hsmeta",
        "composio-auth-config",
        "begin-publishing",
        "install-cap",
        "get-active-installs",
        "prepare-listing",
        "initial-review",
        "marketplace-review",
      ],
      keywords: [
        ...CUSTOMER_WORDS,
        "public app",
        "marketplace",
        "listing",
        "list my app",
        "sell to hubspot users",
        "more than 25",
        "unlimited installs",
        "scale",
      ],
    },
  ],
  defaultUseCase: "first-customers",

  steps: [
    {
      id: "decide-access-level",
      title: "Decide on user-level access before you create the app",
      actor: "you",
      gate: "none",
      detail:
        "If your agent mainly connects HubSpot to generative AI tools and you want to list it, HubSpot requires user-level access or its MCP server. An app built with account-level access cannot be switched later, so decide before the first upload.",
      substeps: [
        "Read the AI connectors line under Minimum requirements on HubSpot's listing requirements page.",
        "If it applies to your product, plan to add \"isUserLevel\": true to the config in app-hsmeta.json and to set \"platformVersion\": \"2026.09\" in hsproject.json.",
        "Check the API support list on HubSpot's user-level page against the tools your agent calls: not every endpoint supports user-level access yet.",
        "User-level apps get no webhooks (HubSpot's feature table marks Webhooks as account-level only), so Composio's HubSpot triggers (Contact Created, Deal Stage Updated) won't work on them. If your agent needs those triggers, weigh that before choosing user-level.",
        "Composio's HubSpot page does not mention user-level apps. Connect a test account through Composio before you build on it.",
      ],
      links: [
        { label: "Listing requirements: minimum requirements", url: `${HS_LISTING_REQ}#minimum-requirements` },
        { label: "Configure user-level access for an app", url: HS_USER_LEVEL },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-effort-setup" },
      youMust: "Make the account-level or user-level choice yourself; it cannot be changed on an existing app.",
      claimIds: ["c-ai-connector-user-level", "c-user-level-no-webhooks"],
    },
    {
      id: "create-project",
      title: "Create the app with the HubSpot CLI",
      actor: "you",
      gate: "none",
      detail:
        "New HubSpot OAuth apps are created from the command line as a project; HubSpot's web UI can no longer create them. You need a standard HubSpot account (free or paid); separate developer accounts no longer exist.",
      substeps: [
        "Sign in to (or sign up for) a standard HubSpot account. For your own company's HubSpot, sign in with a HubSpot user that already belongs to the company's account(s): you can later allowlist only accounts your user can access.",
        "Install or update the CLI: npm install -g @hubspot/cli@latest",
        "Run hs account auth and sign the CLI in to your account with a personal access key.",
        "Run hs project create. When asked for the base contents of the project, choose App.",
        "At the distribution prompt, choose private if only your own company's accounts will connect, or marketplace if customers will connect.",
        "At the auth prompt, choose OAuth. A static token limits the app to a single account.",
        "The Composio auth config needs only the app's client ID, client secret, redirect URL and scopes, so you can skip the cards and functions prompts. Don't assume you can skip webhooks: Composio's HubSpot triggers (Contact Created, Deal Stage Updated) also need the app's ID and a developer API key (Development > Keys > Developer API key).",
        "In src/app/app-hsmeta.json, change uid to a unique name before the first upload. Changing it after an upload makes HubSpot treat it as a different app.",
      ],
      links: [
        { label: "Create a new app using the CLI", url: HS_CREATE },
        { label: "Install the HubSpot CLI", url: HS_CLI_INSTALL },
      ],
      effortMinutes: { min: 20, max: 45, claimId: "c-effort-setup" },
      youMust: "Sign in to HubSpot and authenticate the CLI with your own personal access key.",
      claimIds: ["c-cli-create", "c-legacy-ui-sunset", "c-install-caps", "c-composio-triggers", "c-allowlist-own-access"],
    },
    {
      id: "configure-hsmeta",
      title: "Put Composio's redirect URI and your scopes in app-hsmeta.json, then upload",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Redirect URLs and scopes are set in the project's app-hsmeta.json file, not in HubSpot's web UI. Copy the redirect URI from your own Composio auth config, add it here, and run hs project upload.",
      substeps: [
        "In the Composio dashboard, open Auth Configs, click Create Auth Config and select HubSpot. Set the type to OAuth2, choose Use your own developer authentication, and copy the redirect URI the form shows. Keep the form open.",
        "Composio's docs print two values: https://backend.composio.dev/api/v1/auth-apps/add (HubSpot toolkit page) and https://backend.composio.dev/api/v3/toolkits/auth/callback (white-labeling guide). Use the one your auth config shows, and set oauth_redirect_uri in the auth config to exactly that value.",
        "In src/app/app-hsmeta.json, put that URL in config.auth.redirectUrls. HubSpot allows up to 20 URLs, all HTTPS except http://localhost for testing.",
        "Set config.auth.requiredScopes to [\"oauth\"] and list the scopes your agent's tools need in config.auth.optionalScopes. This is the split Composio recommends.",
        "If you chose user-level access, add \"isUserLevel\": true to config and set \"platformVersion\": \"2026.09\" in hsproject.json.",
        "Run hs project upload from the project folder and wait for the build to deploy.",
      ],
      links: [
        { label: "Composio auth configs", url: CO_DASHBOARD },
        { label: "HubSpot app configuration: authentication", url: `${HS_CONFIG}#authentication` },
        { label: "Composio HubSpot toolkit: scopes", url: CO_HUBSPOT },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-effort-setup" },
      agentCan: "Edit app-hsmeta.json and hsproject.json.",
      youMust: "Copy the redirect URI from your Composio auth config and run hs project upload with your authenticated CLI.",
      agentPrompt:
        "In my HubSpot project, edit src/app/app-hsmeta.json: keep the uid unchanged, set config.auth.type to \"oauth\", set config.auth.redirectUrls to [\"<redirect URI copied from my Composio auth config>\"], set config.auth.requiredScopes to [\"oauth\"], and set config.auth.optionalScopes to the HubSpot scopes my agent's tools need: <scopes>. Do not add any scope that is not in that list. Show me the diff; I will run hs project upload myself.",
      ifBlocked: [
        {
          symptom: "There is no place to edit the redirect URL on the app's Auth tab in HubSpot.",
          cause: "On the current developer platform, redirect URLs come only from app-hsmeta.json.",
          fix: "Edit config.auth.redirectUrls in app-hsmeta.json and run hs project upload. The Auth tab then shows the new URL.",
          claimIds: ["c-redirect-config"],
        },
      ],
      claimIds: ["c-redirect-config", "c-composio-scopes", "c-redirect-v1-v3"],
    },
    {
      id: "composio-auth-config",
      title: "Copy the client ID and secret into the Composio auth config",
      actor: "you",
      gate: "none",
      detail:
        "The client ID and secret are on the app's Auth tab in HubSpot. Paste them into the Composio auth config you opened, with scopes that match the app exactly, then connect a test account.",
      substeps: [
        "Run hs project open from the project folder. Under Project Components, click your app's name, then click the Auth tab.",
        "Under Client credentials, copy the Client ID and Client secret.",
        "In the Composio auth config, paste them. Check that oauth_redirect_uri is exactly the URL you put in redirectUrls.",
        "Set scopes to oauth and optional_scopes to the same list as optionalScopes in app-hsmeta.json, then click Create HubSpot Auth Config.",
        'Copy the auth config ID (it starts with ac_). In your code, pass it when you create each session: authConfigs: { hubspot: "ac_..." } (auth_configs in Python). Toolkits you leave out keep using Composio\'s managed app.',
        "Click Connect Account and install into a developer test account first (Development > Testing > Test Accounts). Accept HubSpot's unverified-app warning and confirm the connection shows as Active.",
      ],
      links: [
        { label: "Find the client ID and secret", url: `${HS_CREATE}#add-the-client-id-and-client-secret-of-your-app-to-your-app` },
        { label: "Composio HubSpot toolkit", url: CO_HUBSPOT },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-effort-setup" },
      youMust: "Handle the client secret yourself; never paste it into a chat or a repository.",
      ifBlocked: [
        {
          symptom: "HubSpot shows a scope error, or the callback fails, when you click Connect Account.",
          cause:
            "Composio requested a scope the HubSpot app does not have, or a scope is required on one side and optional on the other.",
          fix: "Make Composio's scopes match requiredScopes and optional_scopes match optionalScopes, run hs project upload, update the auth config, and reconnect.",
          claimIds: ["c-composio-scopes"],
        },
        {
          symptom: "HubSpot reports a redirect_uri mismatch.",
          cause: "The URL in redirectUrls is not the same string as oauth_redirect_uri (often v1 on one side and v3 on the other).",
          fix: "Pick one URL, put it in both places, upload the project, and try again.",
          claimIds: ["c-redirect-v1-v3", "c-redirect-config"],
        },
        {
          symptom:
            "Connect Account in the dashboard shows your app, but users who connect from your product see Composio's app on HubSpot's consent screen.",
          cause: "Your code created the session without authConfigs for hubspot, so it fell back to Composio's managed app.",
          fix: 'Pass the ac_ ID in authConfigs when you create the session: authConfigs: { hubspot: "ac_..." }. Users who already connected through the managed app reconnect once.',
          claimIds: ["c-composio-session-authconfigs", "c-switch-reconnect"],
        },
      ],
      claimIds: ["c-composio-scopes", "c-redirect-v1-v3", "c-composio-session-authconfigs"],
    },
    {
      id: "allowlist-install",
      title: "Allowlist your company's HubSpot accounts and connect them",
      actor: "you",
      gate: "none",
      detail:
        "A privately distributed OAuth app can only be installed in accounts you allowlist, up to 10, which is enough for one company. Then connect each account through Composio.",
      substeps: [
        "In HubSpot, go to Development > Projects, click your project, click the app name under Project Components, and open the Distribution tab.",
        "The Add approved account(s) panel lists only accounts your HubSpot user belongs to. If you created the project in a new account, ask a Super Admin of each company account to add your HubSpot user to it first.",
        "Click Add approved account(s). Under Other production accounts, tick your company's accounts and click Save changes.",
        "Have a Super Admin open your Composio connect link (or click Connect Account in the dashboard) and pick the allowlisted account.",
        "On HubSpot's consent screen, review the scopes, clear any optional scopes you don't want to grant, tick the checkbox to install an unverified app, and click Connect app.",
        "Confirm the connected account is Active in Composio.",
      ],
      links: [{ label: "Install a privately distributed OAuth app", url: `${HS_MANAGE}#install-a-privately-distributed-oauth-app` }],
      effortMinutes: { min: 5, max: 15, claimId: "c-effort-setup" },
      youMust: "Sign in to HubSpot as an admin of each account and accept the consent screen.",
      ifBlocked: [
        {
          symptom: "The install ends on a HubSpot permissions error page.",
          cause:
            "The installing user lacks the HubSpot permission behind one of the requested scopes (for example the Import permission for crm.import), or lacks HubSpot Marketplace Access.",
          fix: "Ask a Super Admin of that account to connect it, or have an admin give the user the missing permission and try again.",
          claimIds: ["c-installer-scopes", "c-installer-permission"],
        },
        {
          symptom: "HubSpot will not install the app in one of your accounts.",
          cause: "Private apps install only in allowlisted accounts, at most 10.",
          fix: "Add the account under Add approved account(s) on the Distribution tab, then connect again.",
          claimIds: ["c-install-caps"],
        },
        {
          symptom: "Your company's account isn't listed under Other production accounts.",
          cause: "The panel shows only accounts your HubSpot user can access.",
          fix: "Have a Super Admin of that account add your HubSpot user, then reopen Add approved account(s). Or create the project while signed in as a user of the company's account.",
          claimIds: ["c-allowlist-own-access"],
        },
      ],
      claimIds: [
        "c-install-caps",
        "c-unverified-banner",
        "c-installer-permission",
        "c-installer-scopes",
        "c-allowlist-own-access",
      ],
    },
    {
      id: "begin-publishing",
      title: "Sign HubSpot's Acceptable Use Policy",
      actor: "you",
      gate: "terms-agreement",
      detail:
        "A marketplace-distribution app installs only in developer test accounts until you sign the Acceptable Use Policy (AUP). You do not have to finish a listing to sign it.",
      substeps: [
        "In HubSpot, go to Development > Projects, click your project, click the app name under Project Components, and open the Distribution tab.",
        "Click Begin publishing.",
        "Review and sign the Acceptable Use Policy.",
        "If you are not ready to build a listing, close the right panel. You can return later with Continue publishing.",
        "Optional, before customers install: verify your domain under Development > Domain > Verify a domain (a DNS TXT record; usually under an hour, up to 48 hours). Installers then see your domain with a 'not reviewed' banner instead of the plain unverified-app banner.",
      ],
      links: [
        { label: "Install an OAuth marketplace app", url: `${HS_MANAGE}#install-an-oauth-marketplace-app` },
        { label: "Add a verified domain", url: `${HS_MANAGE}#add-a-verified-domain` },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort-setup" },
      youMust: "Read and accept the legal terms yourself.",
      ifBlocked: [
        {
          symptom: "Installs work in developer test accounts but fail in a customer's account.",
          cause: "The Acceptable Use Policy has not been signed for this app.",
          fix: "Open the Distribution tab, click Begin publishing, and sign the AUP.",
          claimIds: ["c-aup"],
        },
      ],
      claimIds: ["c-aup", "c-verified-domain"],
    },
    {
      id: "install-cap",
      title: "Stay within the 25-install cap until you are listed",
      actor: "provider",
      gate: "install-cap",
      detail:
        "Until HubSpot approves your Marketplace listing, the app can be installed in at most 25 accounts; developer test accounts do not count. Every customer account that connects uses one of these installs.",
      substeps: [
        "Do your testing in developer test accounts, which do not count toward the cap.",
        "Check the count HubSpot enforces: Development > Projects > your project > the app name under Project Components > Distribution tab, where HubSpot shows a summary of currently installed accounts at the top of the page.",
        "Don't use Composio's connected-account count as the cap count. HubSpot counts accounts, Composio counts connections: several users connecting the same HubSpot account are several connections but one install, and no source says that deleting a Composio connection uninstalls the app from that customer's HubSpot account.",
        "Start the listing as soon as you have three active customers, because the cap lifts only when the listing is approved.",
      ],
      links: [
        { label: "Installation limits", url: `${HS_MANAGE}#installation-limits` },
        { label: "Distribution tab: installed accounts", url: `${HS_MANAGE}#install-a-privately-distributed-oauth-app` },
      ],
      ifBlocked: [
        {
          symptom: "New customers cannot install the app once 25 accounts have it.",
          cause: "Marketplace-distribution apps are capped at 25 installs until their listing is approved.",
          fix: "Switch to the 'More than 25 customers: list on the HubSpot Marketplace' path and get the listing approved. Until then, keep using developer test accounts for testing so they don't take customer slots.",
          claimIds: ["c-install-caps", "c-listing-reqs"],
        },
        {
          symptom: "You chose private distribution and need more than 10 customer accounts.",
          cause: "Private OAuth apps are limited to 10 allowlisted accounts (100 for Solution Partners).",
          fix: "Change distribution to marketplace in app-hsmeta.json and upload. HubSpot says a private app can switch to marketplace distribution without interrupting existing installs.",
          claimIds: ["c-install-caps"],
        },
      ],
      claimIds: ["c-install-caps", "c-install-count"],
    },
    {
      id: "get-active-installs",
      title: "Get three active installs from unaffiliated customers",
      actor: "you",
      gate: "marketplace-gate",
      detail:
        "HubSpot will not list an app until at least three production accounts outside your organization have used it successfully in the past 30 days. Your own accounts and developer test accounts do not count.",
      substeps: [
        "Onboard at least three real customers through your Composio connect flow.",
        "Make sure your agent makes successful API calls in each of those accounts within the 30 days before you submit.",
        "Keep the app on OAuth only: HubSpot lists only apps that use OAuth as their sole authorization method.",
      ],
      links: [{ label: "Listing requirements: minimum requirements", url: `${HS_LISTING_REQ}#minimum-requirements` }],
      youMust: "Find the customers. No one can do this step for you, and no source gives a timeline for it.",
      ifBlocked: [
        {
          symptom: "HubSpot rejects the listing for too few active installs.",
          cause:
            "Active installs are unaffiliated production accounts with successful app activity in the past 30 days; your own and test accounts don't count.",
          fix: "Wait until three customer accounts show API activity within the last 30 days, then resubmit.",
          claimIds: ["c-listing-reqs"],
        },
      ],
      claimIds: ["c-listing-reqs"],
    },
    {
      id: "prepare-listing",
      title: "Build and submit the Marketplace listing",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "The listing wizard has seven tabs. HubSpot rejects or holds listings with dead links, missing setup docs, or a shared-data table that doesn't match your scopes. An agent can draft the text; you provide legal pages, screenshots and a demo video, and a Super Admin submits.",
      substeps: [
        "In HubSpot, go to Development > App Listings and click Create listing. Pick the app and the primary listing language.",
        "Fill in the seven tabs: Listing info, App details, Pricing, App features, Support info, Testing info and Review info.",
        "Install experience: Seamless install sends users through HubSpot's OAuth flow to one of your redirect URLs. With Composio holding that URL this is untested, so test it, or choose Login via partner site and point it at a page in your product that starts the Composio connection.",
        "Make every URL live and public (setup guide, support, terms of service, privacy policy), and allowlist the HubSpot Crawler user agent on your site.",
        "Make the Shared data table match your scopes. Read and write scopes on the same object mean a bi-directional sync.",
        "On Review info, click Run validation. Then click Submit for review, tick the terms checkboxes, and click Agree & submit.",
      ],
      links: [
        { label: "Listing your app", url: HS_LISTING_HOW },
        { label: "Listing requirements", url: HS_LISTING_REQ },
      ],
      effortMinutes: { min: 240, max: 600, claimId: "c-effort-listing" },
      agentCan: "Draft the overview, features, shared-data table and the public setup guide.",
      youMust: "Provide pricing, legal URLs, support contacts, screenshots and the demo video, and submit as a Super Admin.",
      agentPrompt:
        "Draft a HubSpot Marketplace listing for my app <app name>, which lets an AI agent <what the agent does> in a customer's HubSpot account using these scopes: <scopes>. Write: a tagline; an App overview (what it does, the business problems it solves, why install it); a Shared data table (object, sync direction; read plus write on an object means bi-directional); up to five App features with short descriptions; and a public setup guide page (install, connect, disconnect, what data is used). Spell HubSpot with a capital S and do not put HubSpot's name in the app name. Leave pricing, legal URLs and support contacts as placeholders for me.",
      ifBlocked: [
        {
          symptom: "The Validate & submit button is greyed out.",
          cause: "Required fields are missing, or you are not a Super Admin.",
          fix: "Fill the fields counted in each tab heading, and have a Super Admin submit.",
          claimIds: ["c-listing-super-admin"],
        },
        {
          symptom: "HubSpot sends the listing back because a link doesn't work.",
          cause: "Every URL in the listing must lead to a live, public, working page.",
          fix: "Fix the pages, allow the HubSpot Crawler user agent, and resubmit.",
          claimIds: ["c-listing-reqs"],
        },
      ],
      claimIds: ["c-listing-reqs", "c-listing-super-admin"],
    },
    {
      id: "initial-review",
      title: "Wait for HubSpot's initial listing review",
      actor: "provider",
      gate: "review",
      detail:
        "HubSpot's Ecosystem Quality team reviews the submitted listing by hand and finishes a first review within 10 business days. If something needs fixing, they send feedback, which starts the next stage.",
      substeps: [
        "Submit only one app at a time: HubSpot automatically rejects extra submissions while one is in review.",
        "Keep your three customer installs active while you wait.",
      ],
      links: [{ label: "Review, feedback, and approval", url: `${HS_LISTING_REQ}#review-feedback-and-approval` }],
      wait: {
        min: null,
        max: { value: 10, unit: "business-days" },
        known: true,
        claimIds: ["c-review-wait"],
      },
      ifBlocked: [
        {
          symptom: "A second app you submitted was rejected straight away.",
          cause: "HubSpot reviews one app at a time per developer and rejects any others submitted meanwhile.",
          fix: "Wait for the first review to finish, then submit the next app.",
          claimIds: ["c-review-wait"],
        },
      ],
      claimIds: ["c-review-wait"],
    },
    {
      id: "marketplace-review",
      title: "Wait for HubSpot's feedback rounds and approval",
      actor: "provider",
      gate: "review",
      detail:
        "If the first review finds problems, HubSpot shares feedback, and the review-and-feedback process should end within 60 days of that. This stage starts after the initial review, so the two waits add up. Approval removes the install cap and the unverified-app warning.",
      substeps: [
        "Answer feedback quickly; the 60-day clock starts when feedback is shared.",
        "Keep your three customer installs active while you wait.",
      ],
      links: [{ label: "Review, feedback, and approval", url: `${HS_LISTING_REQ}#review-feedback-and-approval` }],
      wait: {
        min: null,
        max: { value: 60, unit: "days" },
        known: true,
        claimIds: ["c-review-wait"],
      },
      ifBlocked: [
        {
          symptom: "The review says your app is an AI connector and must use user-level access.",
          cause:
            "Apps that mainly connect HubSpot to generative AI tools must be user-level or built on HubSpot's MCP server, and account-level apps cannot be converted.",
          fix: "Create a new app with isUserLevel set to true (customers reconnect to it), or build on HubSpot's MCP server, then resubmit.",
          claimIds: ["c-ai-connector-user-level"],
        },
      ],
      claimIds: ["c-review-wait", "c-install-caps", "c-unverified-banner"],
    },
  ],

  claims: [
    {
      id: "c-cli-create",
      text: "New HubSpot apps are created with the HubSpot CLI (hs project create), configured in *-hsmeta.json files such as app-hsmeta.json, and uploaded with hs project upload.",
      label: "official",
      sources: [
        {
          url: HS_CREATE,
          quote:
            "Apps on the new developer platform (versions 2025.2 and 2026.03 ... are initialized using the HubSpot CLI, via a series of streamlined commands.",
          fetchedAt: F,
        },
        {
          url: HS_CREATE,
          quote:
            "After you've updated your app and feature schemas, run the hs project upload CLI command to upload your project to your HubSpot account and automatically trigger a new build.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-legacy-ui-sunset",
      text: "HubSpot turned off creating legacy public apps in its web UI on May 26, 2026 for new accounts and June 23, 2026 for older ones (legacy private apps are not affected for now), and moved all legacy developer accounts into standard HubSpot accounts as of March 9, 2026.",
      label: "official",
      sources: [
        {
          url: HS_CL_LEGACY,
          quote:
            "Beginning May 26, 2026, the ability to create new legacy public apps via the Developer Platform UI will be permanently disabled ... June 23, 2026: Legacy public app creation is disabled for all accounts created before May 26, 2026.",
          fetchedAt: F,
        },
        {
          url: HS_CL_LEGACY,
          quote: "Existing or new legacy private apps are also not affected at this time.",
          fetchedAt: F,
        },
        {
          url: HS_ACCOUNT_TYPES,
          quote: "as of March 9, 2026, all legacy developer accounts were migrated to standard HubSpot accounts.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-redirect-config",
      text: "Redirect URLs live in the redirectUrls field of app-hsmeta.json and change only when you run hs project upload; each OAuth app needs 1 to 20 of them, all HTTPS except http://localhost for testing.",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "You can update these URLs by updating the redirectUrls field in your app's top-level app-hsmeta.json file, then running hs project upload.",
          fetchedAt: F,
        },
        {
          url: HS_CONFIG,
          quote:
            "Each OAuth app must have at least one auth redirect URL and can have a maximum of 20. Redirect URLs must use HTTPS. The only exception is that http://localhost is allowed for testing.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-install-caps",
      text: "Until it is listed, a marketplace-distribution OAuth app can be installed in at most 25 accounts and a privately distributed OAuth app in at most 10 allowlisted accounts (100 for Solution Partners); developer test accounts do not count, and a private app can later switch to marketplace distribution without breaking installs.",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "Privately distributed OAuth apps: can be installed in up to 10 allowlisted accounts (not including developer test accounts). ... Marketplace OAuth app prior to listing: can be installed in up to 25 accounts (not including developer test accounts).",
          fetchedAt: F,
        },
        {
          url: HS_CL_LIMITS,
          quote:
            "apps that are created or migrated to version 2025.2 are capped at 25 installs until they are listed on the HubSpot Marketplace. Alternatively, app partners can distribute apps privately via OAuth to up to 10 customers or 100 for Solution Partners.",
          fetchedAt: F,
        },
        {
          url: HS_CL_LIMITS,
          quote:
            "You can also start with a private distribution project-based app and switch it to marketplace distribution later without interrupting existing installs",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-aup",
      text: "A marketplace-distribution app cannot be installed outside developer test accounts until you sign HubSpot's Acceptable Use Policy from the app's Distribution tab (Begin publishing).",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "On the Distribution tab of your app settings, click Begin publishing ... Review and sign the Acceptable Use Policy (AUP). Until the AUP is signed, you won't be able to install your app in accounts other than developer test accounts.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-unverified-banner",
      text: "Until HubSpot's Ecosystem Quality team has reviewed an app, installers see an unverified-app warning and must tick a checkbox or type \"I accept the risk\"; apps that pass review show no warning.",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "If your app has not yet been verified by the HubSpot Ecosystem Quality team, a warning banner will appear to alert the user that the app is unverified ... Then type I accept the risk",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote:
            "When an app has been submitted for certification and officially passes HubSpot's app review process, HubSpot will not display any warning banner.",
          fetchedAt: F,
        },
        {
          url: HS_CREATE,
          quote: "Select the checkbox to authorize installing an unverified app, then click Connect app",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-listing-reqs",
      text: "To be listed, an app must use OAuth as its only authorization method and have at least three active, unique installs, meaning unaffiliated production accounts with successful app activity in the past 30 days; every URL in the listing must be live and public.",
      label: "official",
      sources: [
        {
          url: HS_LISTING_REQ,
          quote:
            "OAuth: your app must use OAuth as its sole authorization method. ... Installs: your app must have at least three active, unique installs.",
          fetchedAt: F,
        },
        {
          url: HS_LISTING_REQ,
          quote:
            "Active installs are the number of unique HubSpot production accounts, unaffiliated with your organization, showing successful app activity within the past 30 days.",
          fetchedAt: F,
        },
        {
          url: HS_LISTING_REQ,
          quote: "All URLs in your HubSpot Marketplace listing must lead to live, publicly available, and functional pages.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-review-wait",
      text: "HubSpot says its initial listing review finishes within 10 business days, and the review and feedback process should take no more than 60 days counted from when feedback is shared, so the two stages add up to 10 business days plus 60 days; only one app can be in review at a time.",
      label: "official",
      sources: [
        {
          url: HS_LISTING_REQ,
          quote:
            "Once you submit your listing, the HubSpot Ecosystem Quality team will complete an initial review within 10 business days. ... The entire app review and feedback process should take no more than 60 days from the time feedback is shared.",
          fetchedAt: F,
        },
        {
          url: HS_LISTING_REQ,
          quote:
            "you can only submit one app at a time for approval. Any additional apps submitted while the initial app is being processed will automatically be rejected.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-ai-connector-user-level",
      text: "A Marketplace app that mainly connects HubSpot to generative AI tools must use user-level access or HubSpot's MCP server; user-level access needs platform version 2026.09, and an existing account-level app cannot be converted to user-level.",
      label: "official",
      sources: [
        {
          url: HS_LISTING_REQ,
          quote:
            "if your app is an AI connector - an app that primarily connects HubSpot to external generative AI tools - it must require user-level permissions by setting access to user-level or be built with HubSpot's MCP Server",
          fetchedAt: F,
        },
        {
          url: HS_USER_LEVEL,
          quote:
            "the platformVersion field is set to 2026.09 in your project's top-level hsproject.json file ... existing apps using account-level access cannot currently be migrated to user-level access. You'll need to create a new app with user-level access to leverage this functionality.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-token-30min",
      text: "HubSpot OAuth access tokens currently expire after 30 minutes; the expires_in field of the token response gives the lifetime in seconds.",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_QUICK,
          quote:
            "The access token will expire after the number of seconds given in the expires_in field of the response, currently 30 minutes.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-listing-super-admin",
      text: "Only a Super Admin can update and submit a Marketplace listing; if Validate & submit is greyed out, HubSpot says to check required fields and Super admin permission.",
      label: "official",
      sources: [
        {
          url: HS_LISTING_HOW,
          quote: "You must be a Super Admin to update and submit an app listing.",
          fetchedAt: F,
        },
        {
          url: HS_LISTING_HOW,
          quote:
            "If the Validate & submit button is grayed out, check that you've filled out all the required fields and have Super admin permissions.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-installer-permission",
      text: "HubSpot's OAuth quickstart says only a Super Admin can install an app, while its Working with OAuth page also allows users with HubSpot Marketplace Access permission.",
      label: "docs-disagree",
      sources: [
        {
          url: HS_OAUTH_QUICK,
          quote: "You must be a Super Admin to install an app in a HubSpot account.",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_WORKING,
          quote:
            "Users installing apps in their HubSpot account must either be a Super Admin or have HubSpot Marketplace Access permissions.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-redirect-v1-v3",
      text: "Composio's HubSpot page says to add https://backend.composio.dev/api/v1/auth-apps/add as the redirect URL, while Composio's white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and set the same value as oauth_redirect_uri.",
      label: "docs-disagree",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "below the credentials, add https://backend.composio.dev/api/v1/auth-apps/add ... It must exactly match the oauth_redirect_uri field in your Composio auth config",
          fetchedAt: F,
        },
        {
          url: CO_WHITE_LABEL,
          quote:
            "Register https://backend.composio.dev/api/v3/toolkits/auth/callback as the provider's authorized redirect URI. Set this same URL explicitly as oauth_redirect_uri in Composio. Some toolkit defaults use the supported legacy callback /api/v1/auth-apps/add",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-managed",
      text: "Composio offers a managed HubSpot OAuth app, but it is still awaiting HubSpot approval with no ETA, so HubSpot asks every user to accept an unverified-app warning; you cannot add scopes to it or remove its non-optional ones.",
      label: "official",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "Composio-managed OAuth available? Yes ... HubSpot shows this warning because the default Composio-managed HubSpot OAuth app is still awaiting HubSpot approval. The connection can still work, but HubSpot asks the user to explicitly accept the warning before continuing.",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote:
            "Composio is working on getting the default HubSpot OAuth app approved, but there is no concrete ETA because the final review timeline depends on HubSpot.",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote:
            "You cannot add new scopes to the managed app, and you cannot remove scopes that are non-optional for that managed auth config.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-ui-steps",
      text: "Composio's HubSpot setup steps say to create a developer account, open Apps and click Create App, then copy the Client ID and Client Secret from the Auth tab and add the redirect URL below them.",
      label: "official",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "Create a developer account in the HubSpot developer portal. HubSpot public apps must belong to a developer account. ... In the developer account, open Apps and click Create App ... Open the Auth tab and copy the Client ID and Client Secret",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-scopes",
      text: "Composio recommends keeping only oauth required and putting tool scopes in optional_scopes, marked optional in the HubSpot app too; scope categories must match on both sides, and existing connections must reconnect after scopes change.",
      label: "official",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "For custom auth, we usually recommend keeping the required list minimal ... Then put tool-specific HubSpot permissions in optional_scopes ... and mark those same permissions as optional in your HubSpot developer app. ... After changing scopes, reconnect affected HubSpot accounts.",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote: "Scopes in Composio scopes must be configured in HubSpot as Required or Conditionally required",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote:
            "Optional scopes can let a connection succeed even when a portal cannot grant every permission, but a tool can still fail later if that tool needs a permission the user did not grant.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-when-own",
      text: "Composio's HubSpot page says to use your own HubSpot app when the unverified-app warning blocks your rollout, or when you need a different scope set, your own branding on the consent screen, or control over review and rollout.",
      label: "official",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "If this warning blocks your rollout, use your own HubSpot OAuth app credentials in a custom Composio auth config.",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote:
            "Use your own HubSpot OAuth app when you need a different scope set, your own app name and branding on the consent screen, tighter control over app review and rollout, or a production setup owned by your team.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-switch-reconnect",
      text: "Moving from Composio's managed app to your own means every existing user reconnects once, because tokens are tied to the client ID that issued them, and triggers must be recreated on the new connections.",
      label: "official",
      sources: [
        {
          url: CO_MANAGED_VS_OWN,
          quote:
            "Managed connections keep working until you move them, and users reconnect once when you do, so an earlier move means fewer people to reconnect.",
          fetchedAt: F,
        },
        {
          url: CO_MIGRATION,
          quote:
            "Existing users must reconnect. A provider issues OAuth tokens to a specific client ID, so tokens granted to Composio's app only work with Composio's app. ... Trigger instances belong to a connected account, so each reconnected user needs new triggers too.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-session-authconfigs",
      text: "A Composio session uses your own auth config only when you pass its ID in authConfigs, keyed by toolkit; toolkits you leave out keep using Composio's managed app.",
      label: "official",
      sources: [
        {
          url: CO_MANAGED_VS_OWN,
          quote:
            "Creating the auth config isn't enough on its own. A session uses your config only when you pass its ID to `authConfigs`, keyed by toolkit. Toolkits you leave out keep using Composio managed auth.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-triggers",
      text: "Composio's HubSpot triggers (Contact Created, Deal Stage Updated) need the HubSpot app's ID and a developer API key, because webhooks are delivered to your own HubSpot app; Composio's troubleshooting adds that HubSpot webhooks need a public app and that private or internal apps cannot receive them. HubSpot keeps the developer API key under Development > Keys.",
      label: "official",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "HubSpot webhook APIs need the specific HubSpot app that should receive webhook notifications. For user HubSpot triggers, `app_id` and developer API key are required because each user needs their own HubSpot app for webhook delivery.",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote:
            "Webhook setup errors: HubSpot webhooks require a public app with an App ID and Developer API Key. Private or internal apps cannot receive webhooks.",
          fetchedAt: F,
        },
        {
          url: CO_HUBSPOT,
          quote:
            "Contact Created Trigger ... `app_id` | string | Yes | The ID of the app. ... `developer_api_key` | string | Yes | HubSpot Developer API Key (hapikey) for webhook management.",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote: "In the left sidebar menu, click Keys ... then click Personal access key or Developer API key",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-user-level-no-webhooks",
      text: "HubSpot's feature table says webhooks (v3 and v4) work for account-level apps but not for user-level apps.",
      label: "official",
      sources: [
        {
          url: HS_USER_LEVEL,
          quote: "Feature | Account-level | User-level ... Webhooks (v3, v4) | Yes | No",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-refresh-errors",
      text: "Composio lists changed HubSpot app credentials among the causes of refresh errors and says to reconnect affected accounts after rotating custom OAuth credentials; HubSpot says rotating the client secret invalidates the old one.",
      label: "official",
      sources: [
        {
          url: CO_HUBSPOT,
          quote:
            "Common causes include the user revoking the app in HubSpot, HubSpot app credentials changing ... After rotating custom OAuth credentials or changing the HubSpot developer app, reconnect affected HubSpot accounts.",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote:
            "If this secret is compromised, you can rotate the secret to ensure the old one is invalidated and cannot be used.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-allowlist-own-access",
      text: "The Add approved account(s) panel lists only the production accounts the signed-in HubSpot user already has access to.",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "In the right panel, under Other production accounts ... review the list of production accounts that your HubSpot user currently has access to.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-installer-scopes",
      text: "The user who installs an app needs the HubSpot permission behind every scope it requests and must be a Super Admin or have HubSpot Marketplace access; otherwise the install ends on an error page and a Super Admin has to install it.",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_QUICK,
          quote:
            "The user installing the app must have access to all requested scopes. If they don't have the required access, the installation will fail and they will be directed to an error page. If a user sees this permissions error page, they'll need to have a Super Admin install the app.",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote:
            "Users with the HubSpot Marketplace access permission along with any scope groups requested by the app (e.g., if your app requires the crm.import scope, the user must have the Import permission in the account to install the app)",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-install-count",
      text: "HubSpot's manage-apps page says a summary of currently installed accounts appears at the top of the app's Distribution tab (it says so in its section on privately distributed apps).",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "On the Distribution tab of your app settings, a summary of currently installed accounts will appear at the top of the page.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-verified-domain",
      text: "An unlisted app without a verified domain shows an unverified-app banner at install; with a verified domain, HubSpot shows the domain plus a banner saying HubSpot hasn't reviewed or approved the app. You verify a domain under Development > Domain with a DNS TXT record, which usually takes under an hour and up to 48 hours.",
      label: "official",
      sources: [
        {
          url: HS_MANAGE,
          quote:
            "When an app doesn't have a verified domain, a banner will appear that indicates the app hasn't been verified.",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote:
            "When an app does have a verified domain but isn't officially listed on the HubSpot Marketplace, HubSpot will display the verified domain, along with a banner to indicate that the app hasn't been reviewed or explicitly approved by HubSpot.",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote:
            "then set up a TXT record in your domain provider's DNS settings ... In the left sidebar menu, click Domain ... Click Verify a domain",
          fetchedAt: F,
        },
        {
          url: HS_MANAGE,
          quote:
            "The verification process usually completes within an hour, but you may need to wait up to 48 hours for the new DNS information to propagate.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-authorize",
      text: "HubSpot's authorization URL is https://app.hubspot.com/oauth/authorize, with scopes separated by URL-encoded spaces; putting an account ID between /oauth/ and /authorize sends the installer to that one account.",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_WORKING,
          quote:
            "Any account: https://app.hubspot.com/oauth/authorize?client_id=xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx&scope=contacts%20automation",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_WORKING,
          quote:
            "You can set the authorization URL to be for a specific HubSpot account by adding the account ID between /oauth/ and /authorize",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_QUICK,
          quote: "The scopes your application is requesting, separated by URL-encoded spaces",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-token-endpoint",
      text: "HubSpot's token endpoint is https://api.hubapi.com/oauth/v3/token: a URL-form-encoded POST with client_id and client_secret in the request body (v1 took these values as query parameters).",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_QUICK,
          quote:
            "exchange that code for an access and refresh token by sending a URL-form encoded POST request to https://api.hubapi.com/oauth/v3/token with the values shown below",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_V3,
          quote:
            "Each of the v3 endpoints require that parameters are included in the request body, which differs from how the corresponding values were included as query parameters in the v1 endpoints.",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_V3,
          quote:
            "To get OAuth access and refresh tokens, make a URL-form encoded POST request to /oauth/v3/token ... In the request body, you'll specify various auth parameters, such as client_id and client_secret",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-refresh",
      text: "The code exchange returns a long-lived refresh token alongside the access token; you trade it for a new access token with another form POST to /oauth/v3/token.",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_V3,
          quote:
            "Refresh token: your app's long-term authentication credential that you can use to generate a new access token after the previous one expires.",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_QUICK,
          quote:
            "Your app can exchange the received refresh token for a new access token by sending a URL-form encoded POST request to https://api.hubapi.com/oauth/v3/token",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-v1-deprecation",
      text: "HubSpot will deprecate v1 of its OAuth API (/oauth/v1/token) on February 16, 2027; the v3 endpoints keep the same functionality.",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_V1,
          quote: "On February 16, 2027, HubSpot will deprecate v1 of the OAuth API.",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_V1,
          quote: "make a URL-form encoded POST request to /oauth/v1/token",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_V3,
          quote:
            "The new v3 OAuth endpoints provide security improvements over the previous v1 endpoints ... while still maintaining the same functionality",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-optional-scope",
      text: "Required scopes must be in the install URL's scope parameter; optional scopes go in a separate, space-separated optional_scope parameter, and because HubSpot drops optional scopes an account can't grant, you check the token to see which were granted.",
      label: "official",
      sources: [
        {
          url: HS_SCOPES,
          quote:
            "Required scopes: scopes that must be authorized by the user and must be present in the scope query parameter in your app's install URL for successful installation.",
          fetchedAt: F,
        },
        {
          url: HS_SCOPES,
          quote:
            "Optional scopes: scopes that are not required to successfully install your app. These scopes are included in the optional_scope query parameter in your app's install URL.",
          fetchedAt: F,
        },
        {
          url: HS_OAUTH_WORKING,
          quote:
            "If you're using optional scopes, you will need to check the access token or refresh token to see which ones were granted.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-token-not-user-limited",
      text: "A HubSpot access token carries the app's requested scopes, not the installing user's own limits: a user who can view only their own contacts still grants access to every contact through crm.objects.contacts.read.",
      label: "official",
      sources: [
        {
          url: HS_OAUTH_QUICK,
          quote:
            "Access tokens reflect the scopes requested from the app and do not reflect the permissions or limitations of what a user can do in their HubSpot account.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-first-call",
      text: "GET https://api.hubapi.com/account-info/v3/details needs only the oauth scope and returns the account's ID (portalId), account type, time zone and currency.",
      label: "official",
      sources: [
        {
          url: HS_ACCOUNT_INFO,
          quote: "This API requires one of the following scopes: oauth",
          fetchedAt: F,
        },
        {
          url: HS_ACCOUNT_INFO,
          quote: "To retrieve details for a standard HubSpot account, make a GET request to /account-info/v3/details",
          fetchedAt: F,
        },
        {
          url: HS_ACCOUNT_DETAILS,
          quote: "--url https://api.hubapi.com/account-info/v3/details",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-effort-setup",
      text: "Each setup step (CLI install and project, the app-hsmeta.json edit and upload, the Composio auth config, allowlisting and the first connection, signing the AUP) takes well under an hour of hands-on time for a developer new to HubSpot.",
      label: "estimate",
      estimateReason:
        "Not timed by hand. Based on the number of commands and screens in HubSpot's create-an-app and manage-apps pages and in Composio's auth-config steps, with extra time for a first-time CLI install and sign-in.",
    },
    {
      id: "c-effort-listing",
      text: "Preparing the Marketplace listing is the largest hands-on task on the customer path: a seven-tab wizard, a public setup guide, live terms, privacy and support pages, pricing, screenshots and a demo video.",
      label: "estimate",
      estimateReason:
        "Not timed by hand. HubSpot's listing page has seven tabs to fill, and the requirements page asks for public setup documentation and live URLs. An agent can draft the text, but you still produce screenshots, a video and legal pages, which usually takes hours.",
    },
  ],

  docs: [
    {
      url: HS_CREATE,
      title: "Create a new app using the CLI",
      publisher: "HubSpot",
      summary:
        "The current way to create a HubSpot app: hs project create, editing app-hsmeta.json, hs project upload, and where to copy the client ID and secret.",
    },
    {
      url: HS_MANAGE,
      title: "Manage apps in HubSpot",
      publisher: "HubSpot",
      summary:
        "Where redirect URLs, client credentials, distribution, install limits, installer permissions and the unverified-app warning are handled after upload.",
    },
    {
      url: HS_LISTING_REQ,
      title: "App listing requirements in the HubSpot Marketplace",
      publisher: "HubSpot",
      summary:
        "What HubSpot checks before it lists an app, including the active-install minimum, the AI connector rule and the review timeline; read it before you plan a customer launch.",
    },
    {
      url: HS_OAUTH_QUICK,
      title: "OAuth Quickstart Guide",
      publisher: "HubSpot",
      summary:
        "HubSpot's authorization-code flow, token exchange and token lifetimes; open it to understand what Composio does on your behalf.",
    },
    {
      url: CO_HUBSPOT,
      title: "HubSpot toolkit",
      publisher: "Composio",
      summary:
        "Composio's HubSpot page: managed-app status, the custom-app setup steps (written for HubSpot's old UI), the redirect URI it prints, and scope rules.",
    },
    {
      url: HS_CONFIG,
      title: "App configuration",
      publisher: "HubSpot",
      summary:
        "The app-hsmeta.json reference: auth type, redirect URLs, required and optional scopes, and distribution; keep it open while you edit the project.",
    },
    {
      url: HS_LISTING_HOW,
      title: "HubSpot Marketplace | Listing your app",
      publisher: "HubSpot",
      summary:
        "The listing wizard tab by tab, who can submit it (a Super Admin), and what to check when Validate & submit is greyed out.",
    },
    {
      url: HS_OAUTH_WORKING,
      title: "Working with OAuth",
      publisher: "HubSpot",
      summary:
        "HubSpot's OAuth reference: the authorization URL and its query parameters, scope settings, install logs, and who may install an app.",
    },
    {
      url: HS_USER_LEVEL,
      title: "Configure user-level access for an app",
      publisher: "HubSpot",
      summary:
        "How to make an app user-level (isUserLevel, platform version 2026.09), which APIs and features it supports (no webhooks), and why an existing account-level app can't be converted.",
    },
    {
      url: HS_ACCOUNT_TYPES,
      title: "HubSpot Account Types",
      publisher: "HubSpot",
      summary:
        "Standard, developer test and sandbox accounts, and the March 2026 move of legacy developer accounts into standard accounts; open it to pick where to build and test.",
    },
    {
      url: HS_CL_LEGACY,
      title: "Legacy Public App Creation Sunset",
      publisher: "HubSpot Developer Changelog",
      summary:
        "When HubSpot stopped creating legacy public apps in its web UI (May 26 and June 23, 2026) and what the change leaves alone.",
    },
    {
      url: HS_CL_LIMITS,
      title: "New Marketplace Distribution App Install Limits",
      publisher: "HubSpot Developer Changelog",
      summary:
        "The 25-install cap for unlisted marketplace apps, the 10-account limit for private distribution (100 for Solution Partners), and switching from private to marketplace later.",
    },
    {
      url: CO_MANAGED_VS_OWN,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary:
        "When to move from Composio's managed app to your own, what moving costs, and how to pass your auth config ID in authConfigs so sessions use it; read it before you decide where to start.",
    },
    {
      url: CO_WHITE_LABEL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary:
        "How to use your own OAuth app with Composio, including the v3 callback URL to register with the provider and the oauth_redirect_uri field.",
    },
    {
      url: CO_MIGRATION,
      title: "Move to your own OAuth app",
      publisher: "Composio",
      summary:
        "Composio's steps for moving users from its managed app to yours: why every user reconnects once and how triggers move with them.",
    },
    {
      url: HS_OAUTH_V3,
      title: "Manage OAuth access tokens using the v3 APIs",
      publisher: "HubSpot",
      summary:
        "The current token endpoints: exchanging the code, refreshing, and reading token metadata at /oauth/v3/token, with every parameter in the form body. Use it if you run the OAuth flow yourself.",
    },
    {
      url: HS_OAUTH_V1,
      title: "Manage OAuth access tokens using the v1 APIs",
      publisher: "HubSpot",
      summary:
        "The older /oauth/v1/token endpoints, which HubSpot deprecates on February 16, 2027; open it only to migrate existing code to v3.",
    },
    {
      url: HS_SCOPES,
      title: "Scopes",
      publisher: "HubSpot",
      summary:
        "Every HubSpot scope string, and how required, conditionally required and optional scopes map to the scope and optional_scope parameters of the install URL.",
    },
    {
      url: HS_ACCOUNT_INFO,
      title: "Account information API",
      publisher: "HubSpot",
      summary:
        "The account details endpoint (/account-info/v3/details), which needs only the oauth scope: a cheap first call to prove a new token works.",
    },
    {
      url: HS_ACCOUNT_DETAILS,
      title: "Retrieve account details",
      publisher: "HubSpot",
      summary: "API reference for GET https://api.hubapi.com/account-info/v3/details, with request examples in several languages.",
    },
  ],

  videos: [
    {
      youtubeId: "ON_HPcc6Hv8",
      title: "Create Your HubSpot App Project: Dev, Prod, and App IDs",
      channel: "HubSpot Developers",
      official: true,
      note:
        "Episode 3 of HubSpot's 'Building on HubSpot's Developer Platform' series (April 2026, about 13 minutes). Its description says it covers CLI sign-in, hs project create, the base app-hsmeta.json, and registering separate dev and prod apps. It builds toward App Objects with its own OAuth backend, not Composio, and was recorded before platform version 2026.09 and user-level access.",
      checkedOn: F,
    },
    {
      youtubeId: "p88NdlaPYDI",
      title: "How to Opt Into HubSpot Seamless Install for your marketplace app.",
      channel: "HubSpot Developers",
      official: true,
      note:
        "A HubSpot Marketplace product manager shows the listing editor's Seamless Install opt-in (March 2026, under 4 minutes), including install URL options and sign-in configuration. It is filmed on the legacy developer platform, and its description warns that once you opt in you can't keep updating the listing until Seamless Install is fully configured. Watch it before the listing step.",
      checkedOn: F,
    },
  ],

  oauth: {
    authorizeUrl: "https://app.hubspot.com/oauth/authorize",
    tokenUrl: "https://api.hubapi.com/oauth/v3/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: {},
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "yes",
    pkce: "unknown",
    firstCall: {
      method: "GET",
      url: "https://api.hubapi.com/account-info/v3/details",
      what: "the connected account's ID (portalId), account type, time zone and currency, and needs only the oauth scope",
    },
    notes: [
      "Use /oauth/v3/token. Older examples use /oauth/v1/token, which HubSpot deprecates on February 16, 2027. v3 takes every parameter in the form body, never in the query string.",
      "Access tokens last 30 minutes (expires_in is in seconds), so refresh before long agent runs. HubSpot calls the refresh token long-term but gives no lifetime for it.",
      "The code above puts every scope in scope, where HubSpot expects only required scopes; optional scopes go in a separate optional_scope parameter. If you list the CRM scopes as optionalScopes in app-hsmeta.json (the split the Composio steps use), send scope=oauth and the rest in optional_scope, or make them all requiredScopes.",
      "HubSpot drops optional scopes the account can't grant, so check which scopes the token actually holds before calling a tool that needs one.",
      "A token carries the app's scopes, not the installing user's limits: a user who can see only their own contacts still grants read access to every contact.",
      "To send an installer straight to one HubSpot account, put its account ID in the path: https://app.hubspot.com/oauth/<account ID>/authorize.",
    ],
    claimIds: [
      "c-oauth-authorize",
      "c-oauth-token-endpoint",
      "c-oauth-refresh",
      "c-oauth-v1-deprecation",
      "c-token-30min",
      "c-oauth-optional-scope",
      "c-composio-scopes",
      "c-oauth-token-not-user-limited",
      "c-oauth-first-call",
    ],
  },

  composio: {
    toolkitSlug: "HUBSPOT",
    toolkitDocsUrl: CO_HUBSPOT,
    authSchemes: ["OAUTH2", "API_KEY"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: ["Client ID", "Client Secret", "oauth_redirect_uri", "scopes", "optional_scopes"],
    note:
      "The managed HubSpot app is still awaiting HubSpot approval, so users see an unverified-app warning. The redirect URI above is what the HubSpot toolkit page prints; Composio's white-labeling guide uses https://backend.composio.dev/api/v3/toolkits/auth/callback instead. Copy the redirect URI from your own auth config, register that exact value in redirectUrls, and set oauth_redirect_uri to the same value.",
    claimIds: ["c-composio-managed", "c-composio-ui-steps", "c-redirect-v1-v3", "c-composio-scopes"],
  },

  switchPlan: {
    startOn: "managed",
    switchWhen: [
      "The unverified-app warning on Composio's managed app is hurting sign-ups (Composio's own advice).",
      "You need a scope the managed app does not have; you cannot add scopes to it.",
      "You want your own app name and branding on HubSpot's consent screen, or control over review and rollout.",
      "You need Composio's HubSpot triggers: Composio says they need your own app ID and developer API key.",
    ],
    switchCost: [
      "Every user connected through the managed app reconnects once, because their tokens belong to Composio's client ID, and any triggers must be recreated on the new connections.",
      "Your own app starts under HubSpot's install caps (25 accounts unlisted on marketplace distribution, 10 on private distribution) until it is listed.",
    ],
    claimIds: ["c-composio-when-own", "c-composio-managed", "c-switch-reconnect", "c-install-caps", "c-composio-triggers"],
  },

  guidance: [
    {
      title: "Before you start",
      items: [
        "You need a standard HubSpot account (free or paid). Separate developer accounts were merged into standard accounts in March 2026.",
        "Test in developer test accounts: they don't count toward the install caps.",
        "Have a Super Admin do installs and the listing. HubSpot's pages disagree on whether Marketplace Access permission is enough to install.",
      ],
      claimIds: ["c-legacy-ui-sunset", "c-install-caps", "c-installer-permission", "c-listing-super-admin"],
    },
    {
      title: "Keep scopes in step between HubSpot and Composio",
      items: [
        "requiredScopes in app-hsmeta.json must match Composio's scopes field; optionalScopes must match optional_scopes.",
        "Composio suggests oauth as the only required scope and everything else optional, so you can add scopes later without breaking new installs.",
        "After any scope change: edit app-hsmeta.json, run hs project upload, update the auth config, then reconnect each account. Old connections keep their old scopes.",
        "A customer can decline optional scopes. The connection still works, but tools that need those scopes fail later.",
      ],
      claimIds: ["c-composio-scopes", "c-redirect-config"],
    },
    {
      title: "Tokens",
      items: [
        "HubSpot access tokens last 30 minutes, so long-running agent jobs depend on token refresh.",
        "If a connection stops refreshing because the user uninstalled the app, reconnect it. If you rotate the client secret, HubSpot invalidates the old one: paste the new secret into your Composio auth config first, then reconnect the affected accounts (Composio's advice after rotating credentials).",
      ],
      claimIds: ["c-token-30min", "c-refresh-errors"],
    },
  ],

  gotchas: [
    {
      title: "Composio's HubSpot steps describe HubSpot's old web UI",
      detail:
        "Composio's page says to create a developer account, click Create App under Apps, and add the redirect URL on the Auth tab. HubSpot turned off creating legacy public apps in the UI (May 26, 2026 for new accounts, June 23, 2026 for older ones) and merged developer accounts into standard accounts. New apps are created with hs project create, and redirect URLs and scopes are set in app-hsmeta.json and applied with hs project upload. The Auth tab still exists, but now only to copy the client ID and secret.",
      claimIds: ["c-composio-ui-steps", "c-legacy-ui-sunset", "c-cli-create", "c-redirect-config"],
    },
    {
      title: "Two Composio redirect URIs in the docs",
      detail:
        "Composio's HubSpot page prints https://backend.composio.dev/api/v1/auth-apps/add; its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback. Copy the value your own auth config shows, put it in redirectUrls, and set oauth_redirect_uri to exactly the same string.",
      claimIds: ["c-redirect-v1-v3", "c-redirect-config"],
    },
    {
      title: "Who can install: HubSpot's pages disagree",
      detail:
        "The OAuth quickstart says only a Super Admin can install an app. Working with OAuth also allows users with HubSpot Marketplace Access permission. Either way, the installer needs the HubSpot permission behind every scope the app requests. Submitting a listing needs a Super Admin. Use a Super Admin to avoid surprises.",
      claimIds: ["c-installer-permission", "c-installer-scopes", "c-listing-super-admin"],
    },
    {
      title: "AI connectors must be user-level, and you can't switch later",
      detail:
        "HubSpot's listing rules say an app that mainly connects HubSpot to generative AI tools must use user-level access or HubSpot's MCP server. User-level access needs platform version 2026.09, while the create-an-app page still names versions 2025.2 and 2026.03, and an existing account-level app cannot be converted. User-level apps also get no webhooks, so Composio's HubSpot triggers won't work on them. Composio's HubSpot page does not mention user-level apps.",
      claimIds: ["c-ai-connector-user-level", "c-cli-create", "c-user-level-no-webhooks"],
    },
    {
      title: "HubSpot triggers need your own app ID and a developer API key",
      detail:
        "Composio's HubSpot triggers (Contact Created, Deal Stage Updated) need the HubSpot app's ID and a developer API key, because webhooks are delivered to your own HubSpot app; the auth config's client ID and secret are not enough. Composio's troubleshooting also says HubSpot webhooks need a public app and that private or internal apps can't receive them, without saying whether that covers privately distributed OAuth apps. User-level apps get no webhooks at all.",
      claimIds: ["c-composio-triggers", "c-user-level-no-webhooks"],
    },
    {
      title: "Composio's managed HubSpot app is still unverified",
      detail:
        "Composio says its HubSpot app is still awaiting HubSpot approval with no ETA, so every user sees HubSpot's unverified-app warning and has to accept it. Your own app also shows a warning until HubSpot reviews and lists it. If you verify your domain first, HubSpot shows your domain with a 'not reviewed' banner instead of the plain unverified-app banner.",
      claimIds: ["c-composio-managed", "c-unverified-banner", "c-verified-domain"],
    },
  ],

  couldNotVerify: [
    "Which redirect URI (v1 or v3) a new HubSpot auth config shows in the Composio dashboard today, and whether both work: not tested.",
    "How long HubSpot refresh tokens last: the OAuth quickstart gives only the 30-minute access-token lifetime.",
    "Whether Composio's managed HubSpot app is itself under HubSpot's 25-install cap: no source says.",
    "Whether a user-level HubSpot app (isUserLevel: true) works with Composio's HubSpot toolkit: Composio's docs don't mention it, and HubSpot supports only some APIs at user level.",
    "Whether HubSpot's Seamless install button works when the app's only redirect URL is Composio's callback: not tested.",
    "Whether Composio's HubSpot triggers, which take an app ID and a developer API key (hapikey), work with an app built on HubSpot's new project platform, and whether 'private or internal apps' in Composio's troubleshooting means HubSpot's legacy private apps or privately distributed OAuth apps: Composio's page doesn't say.",
    "Whether deleting a Composio connection uninstalls the app from the customer's HubSpot account, and whether an uninstall frees a slot under the 25-install cap: no source says.",
    "Whether installers of a domain-verified, unlisted app still have to type 'I accept the risk': HubSpot's page does not say.",
    "Whether HubSpot supports PKCE: none of its OAuth pages (quickstart, Working with OAuth, v3 token API) mention code_challenge or PKCE, so the generated code doesn't use it.",
    "Whether HubSpot's authorize endpoint expects response_type=code: the generated code sends it as standard OAuth, but HubSpot's parameter tables don't list it. Not tested.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
