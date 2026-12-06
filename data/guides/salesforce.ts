import type { GuideInput } from "../../lib/guide-schema";

/**
 * Salesforce: no Salesforce review to connect your own org, but since Spring '26 new apps
 * are External Client Apps (connected app creation needs Salesforce Support), and an app
 * that is not installed in an org is blocked there. Reaching other
 * companies' orgs means packaging the app and having each customer's admin install it;
 * listing on AppExchange (now called AgentExchange in the packaging guide) adds a security
 * review of weeks. Built from official pages read on 2026-12-06. Not tested by hand yet.
 * Salesforce Help (help.salesforce.com) pages cannot be read by the site's reader, so every
 * Salesforce quote comes from developer.salesforce.com or admin.salesforce.com.
 */

const READ = "2026-12-06";

// Composio
const COMPOSIO_SF = "https://docs.composio.dev/toolkits/salesforce.md";
const COMPOSIO_MVC = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const COMPOSIO_WL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";

// Salesforce
const SF_REST_OAUTH = "https://developer.salesforce.com/docs/platform/api-rest/guide/intro-oauth-and-connected-apps.html";
const SF_SPRING26 = "https://admin.salesforce.com/blog/2026/jens-top-spring-26-features-for-admins";
const SF_CLI_ECA = "https://developer.salesforce.com/docs/platform/sfdx-dev/guide/sfdx-dev-auth-eca.html";
const SF_MSDK_ECA = "https://developer.salesforce.com/docs/platform/mobile-sdk/guide/eca-create.html";
const SF_SCOPES = "https://developer.salesforce.com/docs/platform/mobile-sdk/guide/sso-provider-addl-params-scope.html";
const SF_CANVAS_PKG =
  "https://developer.salesforce.com/docs/platform/canvas-framework/guide/quick-start-package-canvas-app-eca.html";
const SF_EDITIONS = "https://developer.salesforce.com/docs/platform/api-rest/guide/intro-rest-compatible-editions.html";
const SF_GP_API =
  "https://developer.salesforce.com/docs/atlas.en-us.packagingGuide.meta/packagingGuide/dev_packages_api_access.htm";
const SF_AUTHORIZE_EXAMPLE = "https://developer.salesforce.com/docs/marketing/pardot/guide/getting-started";
const SF_TOKEN_EXAMPLE = "https://developer.salesforce.com/docs/service/messaging-partner/guide/generate-token.html";
const SF_WEB_SERVER_FLOW = "https://developer.salesforce.com/docs/analytics/sdk/guide/sdk-access-token.html";
const SF_IDENTITY_EXAMPLE = "https://developer.salesforce.com/docs/platform/api-streaming/guide/code-sample-auth-oauth.html";
const SF_OIDC_CONFIG = "https://login.salesforce.com/.well-known/openid-configuration";
const SF_OIDC_CONFIG_SANDBOX = "https://test.salesforce.com/.well-known/openid-configuration";
const SF_SR_HOW =
  "https://developer.salesforce.com/docs/atlas.en-us.packagingGuide.meta/packagingGuide/security_review_how_it_works.htm";
const SF_SR_BLOG = "https://developer.salesforce.com/blogs/2023/04/prepare-your-app-to-pass-the-appexchange-security-review";
const SF_2GP_RELEASE =
  "https://developer.salesforce.com/docs/atlas.en-us.pkg2_dev.meta/pkg2_dev/sfdx_dev_dev2gp_create_pkg_ver_promote.htm";
const SF_2GP_UNAUTHORIZED = "https://developer.salesforce.com/docs/platform/pkg2-dev/guide/pd-packaging-install-notification.html";

const guide = {
  id: "salesforce",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Salesforce",
    provider: "Salesforce",
    homepage: "https://www.salesforce.com",
    developerPortal: "https://developer.salesforce.com/signup",
    docsHome: "https://developer.salesforce.com/docs/platform/api-rest/guide/intro-oauth-and-connected-apps.html",
  },
  oneLiner:
    "Easy for your own org, harder for customers' orgs: new apps must be External Client Apps since Spring '26, an app that is not installed in an org is blocked there, so each customer's admin installs your packaged app; an AppExchange listing adds a security review of 4 to 9 weeks.",
  lastChecked: READ,

  useCases: [
    {
      id: "own-org",
      label: "Let the agent work in my own company's Salesforce org",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "One External Client App (ECA) with Distribution State set to Local, created in your own org. No Salesforce review. The agent can do whatever the connected user's profile and permission sets allow, so connect it as a dedicated integration user. Your org must be an edition with API access.",
      scopes: [
        {
          name: "api",
          purpose:
            "Read and write records through REST API and Bulk API 2.0: query, create and update accounts, contacts, leads, opportunities and cases. Salesforce has no read-only version of this scope; the connected user's permissions set the limit.",
          claimIds: ["c-sf-scopes", "c-sf-eca-cli"],
        },
        {
          name: "refresh_token",
          purpose:
            "Keep working after the user closes the browser: without this scope Salesforce returns no refresh token, even with full.",
          claimIds: ["c-sf-scopes"],
        },
        {
          name: "id",
          purpose: "Read who connected (user ID, org, username) from the identity URL in the token response.",
          claimIds: ["c-sf-scopes", "c-sf-oauth-instance-url"],
        },
        {
          name: "openid",
          purpose:
            "Call the OpenID Connect userinfo endpoint, the first call after sign-in, to see which user and org connected. Also returns a signed ID token.",
          claimIds: ["c-sf-scopes", "c-sf-userinfo"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio has a managed Salesforce app, and its default scopes (full, refresh_token, openid) cover any CRM task. No page says whether that app is installed in your org, and Salesforce blocks apps that are not installed, except for users with the Approve Uninstalled Connected Apps permission (admins). Composio also says a private Salesforce subdomain needs your own app.",
        test:
          "Connect a non-admin test user through managed auth. If Salesforce shows OAUTH_APPROVAL_ERROR_GENERIC or app must be installed into org, an admin has to install Composio's app from Connected Apps OAuth Usage first; decide whether you want that before relying on it.",
        claimIds: ["c-composio-managed", "c-composio-scopes", "c-sf-uninstalled-blocked", "c-composio-install-error", "c-composio-managed-shared"],
      },
      stepIds: ["start-auth-config", "check-api-access", "create-eca-local", "set-app-policies", "finish-auth-config", "connect-test-user"],
      keywords: [
        "our salesforce",
        "internal crm",
        "my org",
        "sales ops agent",
        "update opportunities",
        "log calls",
        "create leads",
        "soql",
        "pipeline report",
        "integration user",
        "external client app",
      ],
    },
    {
      id: "customer-orgs",
      label: "Let my customers connect their own Salesforce orgs",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "An ECA with Distribution State set to Packaged, shipped in a second-generation managed package. Customers can install a released package before any Salesforce review, though until it passes the security review Salesforce shows them a notice that the package isn't authorized for distribution. Every customer org must install the package before its users can connect, because Salesforce blocks apps that are not installed. Customers need Enterprise, Unlimited, Performance or Developer Edition, or Professional Edition with the API add-on.",
      scopes: [
        {
          name: "api",
          purpose:
            "Read and write the customer's CRM records through REST API and Bulk API 2.0, limited by each connected user's own permissions.",
          claimIds: ["c-sf-scopes"],
        },
        {
          name: "refresh_token",
          purpose: "Keep each customer connection alive without a new sign-in: needed for a refresh token.",
          claimIds: ["c-sf-scopes"],
        },
        {
          name: "id",
          purpose: "Read which user and org connected, so you store tokens against the right customer.",
          claimIds: ["c-sf-scopes", "c-sf-oauth-instance-url"],
        },
        {
          name: "openid",
          purpose: "Call the userinfo endpoint after sign-in to read the user and organization_id you store tokens against.",
          claimIds: ["c-sf-scopes", "c-sf-userinfo"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio's managed app covers the scopes, but it faces the same rule as yours: in each customer org an admin must install or approve it, or only admins can connect. No page says how Composio's app is distributed, and customers see Composio's name, not yours.",
        test:
          "In a fresh Developer Edition org where Composio's app has never been used, connect a non-admin user through managed auth and note whether Salesforce blocks it until an admin installs the app.",
        claimIds: ["c-composio-managed", "c-composio-install-error", "c-sf-uninstalled-blocked"],
      },
      stepIds: [
        "start-auth-config",
        "create-eca-packaged",
        "package-2gp",
        "finish-auth-config",
        "customer-admin-install",
        "connect-test-user",
      ],
      keywords: [
        "customers' salesforce",
        "multi-tenant",
        "saas integration",
        "connect salesforce button",
        "each customer org",
        "managed package",
        "install link",
        "sync crm",
        "b2b product",
      ],
    },
    {
      id: "appexchange",
      label: "List on AppExchange and reach Professional and Group Edition customers",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "The customer path plus a public listing. Listing needs the security review, which also opens limited API access in Group and Professional Edition orgs that lack it. Salesforce's own typical times add up to 4 to 6 weeks; an older Salesforce post says 6 to 9 weeks of queue. Paid apps pay a fee per attempt.",
      scopes: [
        {
          name: "api",
          purpose:
            "Read and write customer records through REST API. In Group and Professional Edition orgs only after review and allowlisting, and Bulk API 2.0 stays unavailable there.",
          claimIds: ["c-sf-scopes", "c-sf-gp-editions"],
        },
        {
          name: "refresh_token",
          purpose: "Keep customer connections alive without a new sign-in.",
          claimIds: ["c-sf-scopes"],
        },
        {
          name: "id",
          purpose: "Identify the connected user and org.",
          claimIds: ["c-sf-scopes"],
        },
        {
          name: "openid",
          purpose: "Call the userinfo endpoint after sign-in to identify the connected user and org.",
          claimIds: ["c-sf-scopes", "c-sf-userinfo"],
        },
      ],
      managedCovers: {
        value: "no",
        note:
          "A listing, the security review and the Group and Professional Edition API access belong to your own package and app; Composio's managed app cannot get them for you.",
        claimIds: ["c-sf-security-review", "c-sf-gp-editions"],
      },
      stepIds: [
        "start-auth-config",
        "create-eca-packaged",
        "package-2gp",
        "finish-auth-config",
        "enroll-isv-track",
        "security-review",
        "request-pe-api-access",
        "publish-listing",
        "customer-admin-install",
        "connect-test-user",
      ],
      keywords: [
        "appexchange",
        "agentexchange",
        "listing",
        "marketplace",
        "security review",
        "professional edition",
        "group edition",
        "isv",
        "partner",
      ],
    },
  ],
  defaultUseCase: "customer-orgs",

  steps: [
    {
      id: "start-auth-config",
      title: "Start a Salesforce auth config in Composio and copy its redirect URI",
      actor: "you",
      gate: "none",
      detail:
        "Open a new Salesforce auth config with your own credentials and copy the redirect URI it shows. Composio's pages print two different callback URLs, so the value in your own form is the one to register in Salesforce.",
      substeps: [
        "In the Composio dashboard, go to Auth Configs, click Create and select Salesforce (Salesforce Data 360 and Salesforce Service Cloud are separate toolkits).",
        "Choose OAuth 2.0 and Your Own Credentials.",
        "Copy the redirect URI the form shows. Keep the tab open: you paste the Consumer Key and Consumer Secret here later.",
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio Salesforce toolkit page", url: COMPOSIO_SF },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-est-composio" },
      youMust: "Sign in to Composio.",
      ifBlocked: [
        {
          symptom: "You are not sure which callback URL to register in Salesforce.",
          cause: "Composio's Salesforce page shows the v1 URL, while its white-labeling guide says to use the v3 URL.",
          fix: "Register exactly the value your auth config shows, and set oauth_redirect_uri to the same value.",
          claimIds: ["c-callback-disagree"],
        },
      ],
      claimIds: ["c-callback-disagree"],
    },
    {
      id: "check-api-access",
      title: "Check that your org and integration user have API access",
      actor: "you",
      gate: "none",
      detail:
        "API access comes with Enterprise, Performance, Unlimited and Developer Edition; Professional Edition needs it as an add-on. The user the agent connects as also needs the API Enabled permission. Use a Developer Edition org or sandbox while you build.",
      substeps: [
        "In Setup, open Company Information and read the Organization Edition.",
        "Pick the user the agent will connect as. A Salesforce Integration user license limits that user to API-only work.",
        "Make sure that user's profile or a permission set has API Enabled.",
        "No org to test in? Sign up for a free Developer Edition.",
      ],
      links: [
        { label: "Salesforce: Supported editions and required permissions", url: SF_EDITIONS },
        { label: "Free Developer Edition", url: "https://developer.salesforce.com/signup" },
      ],
      effortMinutes: { min: 2, max: 10, claimId: "c-est-eca" },
      youMust: "Sign in to Salesforce as an admin.",
      ifBlocked: [
        {
          symptom: "API calls fail with API_DISABLED_FOR_ORG.",
          cause: "The org's edition has no API access (for example Professional Edition without the add-on).",
          fix: "Buy the API add-on or move the integration to an edition with API access; build in a Developer Edition org meanwhile.",
          claimIds: ["c-sf-editions"],
        },
      ],
      claimIds: ["c-sf-editions"],
    },
    {
      id: "create-eca-local",
      title: "Create an External Client App in your org",
      actor: "you",
      gate: "none",
      detail:
        "Since Spring '26 orgs cannot create new connected apps without Salesforce Support, so create an External Client App. Distribution State Local keeps it in your own org. There is no Salesforce review.",
      substeps: [
        "In Salesforce, click the gear icon, then Setup. In Quick Find, search App Manager and open it.",
        "Click New External Client App. Enter an External Client App Name (the API Name fills in) and a Contact Email, and keep Distribution State as Local.",
        "Expand API (Enable OAuth Settings) and check Enable OAuth.",
        "Callback URL: paste the redirect URI from your Composio auth config (add your own app's callback too if you run the raw flow below).",
        "OAuth Scopes: add Manage user data via APIs (api), Perform requests at any time (refresh_token, offline_access), Access the identity URL service (id, profile, email, address, phone) and Access unique user identifiers (openid). Composio's default auth config asks for full, refresh_token and openid; select Full access (full) as well, or remove it from the auth config later.",
        "Security: keep Require Secret for Web Server Flow and Require Secret for Refresh Token Flow checked. Leave Require PKCE unchecked unless your own code sends PKCE.",
        "Click Create. On the Settings tab, open OAuth Settings, click Consumer Key and Secret, enter the verification code Salesforce emails you, and copy the Consumer Key and Consumer Secret.",
      ],
      links: [
        { label: "Salesforce DX guide: Create an External Client App", url: SF_CLI_ECA },
        { label: "Composio: Create the Salesforce app", url: COMPOSIO_SF },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-eca" },
      agentCan: "Tell you the smallest scope set for the tools your agent calls.",
      youMust: "Sign in to Salesforce, verify your identity, and paste the consumer secret into Composio yourself. Never paste it into chat.",
      ifBlocked: [
        {
          symptom: "Composio's or an older guide's steps say to click New Connected App, and the option is missing.",
          cause: "Connected app creation is disabled by default since Spring '26.",
          fix: "Create an External Client App instead. Ask Salesforce Support to re-enable connected apps only if you truly need one.",
          claimIds: ["c-sf-ca-restricted", "c-ca-toggle-disagree"],
        },
      ],
      claimIds: ["c-sf-ca-restricted", "c-composio-eca-steps", "c-composio-scopes", "c-sf-eca-cli", "c-sf-eca-distribution"],
    },
    {
      id: "create-eca-packaged",
      title: "Create a packageable External Client App in your Dev Hub org",
      actor: "you",
      gate: "none",
      detail:
        "For other companies' orgs, create the ECA with Distribution State Packaged, in the Dev Hub org that will own your managed package. Settings are the same as for a local app.",
      substeps: [
        "In your Dev Hub org (your Partner Business Org if you are a Salesforce partner), open Setup, then App Manager, then New External Client App.",
        "Enter the name and Contact Email, and set Distribution State to Packaged.",
        "Enable OAuth, paste the Composio redirect URI as the Callback URL, and add the api, refresh_token, id and openid scopes (plus full if you keep Composio's default scopes).",
        "Keep Require Secret for Web Server Flow and Require Secret for Refresh Token Flow checked, then create the app and copy the Consumer Key and Consumer Secret.",
        "Set the default policies you want customers to start from; their admins can change them after install.",
      ],
      links: [
        { label: "Mobile SDK guide: Create an External Client App (Distribution State)", url: SF_MSDK_ECA },
        { label: "Package the External Client App (canvas example)", url: SF_CANVAS_PKG },
      ],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-eca" },
      youMust: "Sign in to the Dev Hub org, verify your identity, and handle the consumer secret yourself.",
      claimIds: ["c-sf-eca-distribution", "c-composio-eca-steps", "c-sf-ca-restricted"],
    },
    {
      id: "package-2gp",
      title: "Put the app in a second-generation managed package and release it",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Customers install your ECA by installing a managed package. A new package version starts as beta; promote one to released before sending the install link to customers: only released versions install in customer orgs. A package that has not been through security review still installs, but customers see a notice that it isn't authorized for distribution and must confirm before installing.",
      substeps: [
        "Enable Dev Hub in your org and register a namespace prefix. The namespace is fixed once the package is created.",
        "Create a Salesforce DX project, retrieve the externalClientApps and extlClntAppOauthSettings metadata, and create the managed 2GP package with Salesforce CLI.",
        "Create a package version and install it in a scratch org to test the connection.",
        "Promote a version to released and copy its install URL for customers.",
      ],
      links: [
        { label: "Package the External Client App (canvas example)", url: SF_CANVAS_PKG },
        { label: "Release a second-generation managed package", url: SF_2GP_RELEASE },
        { label: "Install notifications for unauthorized managed packages", url: SF_2GP_UNAUTHORIZED },
        {
          label: "Salesforce DX: second-generation managed packages",
          url: "https://developer.salesforce.com/docs/atlas.en-us.pkg2_dev.meta/pkg2_dev/sfdx_dev_dev2gp.htm",
        },
      ],
      effortMinutes: { min: 120, max: 240, claimId: "c-est-package" },
      agentCan: "Write the sfdx-project.json and run the Salesforce CLI commands to create, version and test the package.",
      agentPrompt:
        "Set up a Salesforce DX project for a second-generation managed package that contains only our External Client App (Distribution State: Packaged) and its OAuth settings. Our Dev Hub org alias is <alias> and our namespace is <namespace>. Retrieve the externalClientApps and extlClntAppOauthSettings metadata for <app API name>, create the managed package, create a version, install it in a new scratch org, and stop before promoting the version: I will promote it myself. Never print or commit the consumer secret.",
      youMust: "Own the Dev Hub and namespace, and run the promote command yourself.",
      claimIds: ["c-sf-eca-distribution", "c-sf-unreviewed-install", "c-est-package"],
    },
    {
      id: "set-app-policies",
      title: "Set who can use the app and how long its tokens live",
      actor: "you",
      gate: "none",
      detail:
        "Decide who may connect, how long refresh tokens live, and whether IP restrictions apply, before the agent goes live.",
      substeps: [
        "In External Client App Manager, open the app and go to the Policies tab, then OAuth Policies.",
        "Permitted Users: choose Admin approved users are pre-authorized, then pick the profiles or permission sets (for example the integration user's) that may connect.",
        "Refresh token policy: leave Refresh token is valid until revoked for an always-on agent, or set Expire refresh token after a specific time and plan for reconnects.",
        "IP restrictions: if the org uses Login IP Ranges, trusted IPs or a Refresh Token IP Allowlist, add Composio's four outbound IP addresses (or relax IP restrictions for this app) and wait 30 to 45 minutes before turning enforcement on.",
        "Session timeout: a short access-token timeout is fine; the refresh token renews it.",
      ],
      links: [
        { label: "Salesforce DX guide: ECA policies", url: SF_CLI_ECA },
        { label: "Composio: Salesforce IP allowlists", url: COMPOSIO_SF },
      ],
      effortMinutes: { min: 5, max: 15, claimId: "c-est-eca" },
      youMust: "Change the policies as a Salesforce admin.",
      ifBlocked: [
        {
          symptom:
            "Connections fail with invalid_grant and ip restricted by app developer, or existing connections stop when tokens refresh.",
          cause: "The app or org only accepts requests from trusted IPs, and Composio's address is not on the list.",
          fix: "Add all four Composio outbound IPs as single-address ranges, or relax IP restrictions for the app, then have users reconnect: expired connections do not recover on their own.",
          claimIds: ["c-composio-ip"],
        },
        {
          symptom: "A user who should connect gets an error after signing in.",
          cause: "Permitted Users is set to admin-approved and the user has none of the chosen profiles or permission sets.",
          fix: "Assign the profile or permission set you selected in App Policies to that user.",
          claimIds: ["c-sf-eca-cli"],
        },
      ],
      claimIds: ["c-sf-eca-cli", "c-composio-ip", "c-composio-refresh-limits"],
    },
    {
      id: "finish-auth-config",
      title: "Paste the Consumer Key and Secret into Composio",
      actor: "you",
      gate: "none",
      detail:
        "Back in the auth config form, paste the Consumer Key as the client ID and the Consumer Secret as the client secret, and keep the redirect URI identical to the Callback URL you registered.",
      substeps: [
        "Paste the Consumer Key (client ID) and Consumer Secret (client secret).",
        "Check that oauth_redirect_uri is exactly the Callback URL on the Salesforce app.",
        "Keep the scope list to what the app allows: Composio's default is full, refresh_token and openid. If you trim it, keep refresh_token.",
        'Click Create Auth Config and copy its ac_ ID. Pass it when you create each session: authConfigs: { salesforce: "ac_..." } (auth_configs in Python).',
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio: Managed vs custom auth", url: COMPOSIO_MVC },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-composio" },
      youMust: "Paste the consumer secret yourself.",
      claimIds: ["c-composio-scopes", "c-callback-disagree", "c-composio-managed-shared", "c-sf-scopes"],
    },
    {
      id: "customer-admin-install",
      title: "Have each customer's Salesforce admin install your package",
      actor: "you",
      gate: "install-cap",
      detail:
        "Salesforce blocks apps that are not installed in an org, so only orgs whose admin installed your package can connect (admins with Approve Uninstalled Connected Apps can bypass it). Give customers the install link and a short admin checklist as part of onboarding.",
      substeps: [
        "Send the customer's admin your package install URL. Until your package passes the security review, tell them to expect a notice that it isn't authorized for distribution and a box to confirm before installing.",
        "Ask them to set Permitted Users and assign a profile or permission set to the users who may connect, and to add Composio's outbound IPs if they restrict logins by IP.",
        "Check the customer's edition first: Enterprise, Unlimited, Performance and Developer Edition have API access; Professional Edition needs the API add-on, and Group Edition needs the AppExchange path.",
        "If a user is blocked anyway, the admin can find the app under Connected Apps OAuth Usage (Denied Attempts Due to Usage Restriction) and click Install.",
      ],
      links: [
        { label: "Salesforce Admins: Spring '26 security changes", url: SF_SPRING26 },
        { label: "Salesforce: Supported editions", url: SF_EDITIONS },
      ],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-package" },
      agentCan: "Draft the admin install checklist and the onboarding email.",
      youMust: "Get a customer admin to install the package; nobody else in their org can.",
      ifBlocked: [
        {
          symptom:
            "Users see OAUTH_APPROVAL_ERROR_GENERIC, or the callback has error=invalid_client&error_description=app+must+be+installed+into+org.",
          cause: "The app is not installed or approved in that org.",
          fix: "Have the org's admin install your package, or install the app from Connected Apps OAuth Usage or External Client App Settings, then retry the connection.",
          claimIds: ["c-composio-install-error", "c-sf-uninstalled-blocked"],
        },
        {
          symptom: "Every call fails with API_DISABLED_FOR_ORG.",
          cause: "The customer's edition has no API access.",
          fix: "The customer needs the API add-on (Professional Edition) or a higher edition; for Group and Professional Edition at scale, take the AppExchange path.",
          claimIds: ["c-sf-editions", "c-sf-gp-editions"],
        },
      ],
      claimIds: ["c-sf-uninstalled-blocked", "c-composio-install-error", "c-sf-editions", "c-sf-unreviewed-install"],
    },
    {
      id: "enroll-isv-track",
      title: "Join the AgentExchange ISV Track and prepare the security review submission",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Before a security review you must enroll the solution in the AgentExchange (formerly AppExchange) ISV Track, connect your packaging org to the Partner Console, create a provider profile, and gather scans, docs and a Developer Edition test org.",
      substeps: [
        "Enroll the solution in the AgentExchange ISV Track and certify it is Lightning Ready.",
        "In the AgentExchange Partner Console, connect your packaging org and create a provider profile.",
        "Run Salesforce Code Analyzer and the Source Code Scanner from the Partner Security Portal; fix findings or document false positives.",
        "Prepare a Developer Edition org with the version you will distribute installed, plus the solution documentation.",
      ],
      links: [
        { label: "How the AgentExchange security review works", url: SF_SR_HOW },
        { label: "Partner Security Portal", url: "https://security.my.salesforce-sites.com/sourcescanner/" },
      ],
      effortMinutes: { min: 480, max: 2400, claimId: "c-est-sr-prep" },
      agentCan: "Run the scanners, triage findings, and draft the security documentation and false-positive notes.",
      agentPrompt:
        "Prepare our AgentExchange security review submission. Run Salesforce Code Analyzer on our package source and summarize findings by severity. For each finding, propose a fix or draft a false-positive explanation. Draft solution documentation covering: how our service stores and encrypts Salesforce access and refresh tokens, which OAuth scopes we request and why, and our external endpoints. Do not submit anything or pay any fee.",
      youMust: "Enroll the solution, connect the packaging org to the Partner Console and create the provider profile yourself.",
      ifBlocked: [
        {
          symptom: "The submission is sent back before testing starts.",
          cause: "Security Review Operations found it incomplete: missing test org, docs or scan reports.",
          fix: "Supply everything the review needs to test the solution, then resubmit; book office hours with Security Review Operations if unsure.",
          claimIds: ["c-sf-security-review", "c-sf-sr-wait"],
        },
      ],
      claimIds: ["c-sf-security-review"],
    },
    {
      id: "security-review",
      title: "Pass the AgentExchange security review",
      actor: "provider",
      gate: "security-assessment",
      detail:
        "Salesforce's Product Security team tests your solution. Salesforce lists 1 to 2 weeks to verify the submission and 3 to 4 weeks for the first test; a 2023 Salesforce post says the queue alone is 6 to 9 weeks. Paid apps pay per attempt; a single free listing is waived.",
      substeps: [
        "Submit through the security review submission interface and pay the fee unless your solution qualifies as free.",
        "Wait for verification, then testing.",
        "If not approved, fix every instance of each issue type in the report, rerun the scans and resubmit (a resubmission typically takes 2 to 3 weeks).",
      ],
      links: [{ label: "How the AgentExchange security review works", url: SF_SR_HOW }],
      wait: {
        min: { value: 4, unit: "weeks" },
        max: { value: 9, unit: "weeks" },
        known: true,
        claimIds: ["c-sf-sr-wait"],
      },
      ifBlocked: [
        {
          symptom: "The review comes back Not Approved.",
          cause: "Product Security found vulnerabilities; the report lists examples, not every instance.",
          fix: "Find and fix all instances of each issue type across the solution, rerun the required scans, and resubmit with new reports.",
          claimIds: ["c-sf-security-review", "c-sf-sr-wait"],
        },
        {
          symptom: "You are asked to pay although your listing is free.",
          cause: "More than one listing is linked to the package, or the listing is not Free and Business Approved.",
          fix: "Unlink extra listings before submitting; contact Salesforce Partner Support if you still think the fee should be waived.",
          claimIds: ["c-sf-security-review"],
        },
      ],
      claimIds: ["c-sf-security-review", "c-sf-sr-wait"],
    },
    {
      id: "request-pe-api-access",
      title: "Ask Salesforce to allowlist your app for Group and Professional Edition orgs",
      actor: "you",
      gate: "review",
      detail:
        "API access is not normally available in Group and Professional Edition orgs. After the security review you can ask Salesforce to allowlist your app for REST API there. Bulk API 2.0 stays unavailable. Skip this step if all customers have API access.",
      substeps: [
        "After passing the security review, follow Request an API Token for Your Solution in the ISVforce guide.",
        "Ask Salesforce to allowlist your app for REST API in Group and Professional Edition orgs.",
        "Retest in a Group or Professional Edition org from the Environment Hub after access is granted.",
      ],
      links: [
        { label: "API access in Group and Professional Editions", url: SF_GP_API },
        {
          label: "Request an API token for your solution",
          url: "https://developer.salesforce.com/docs/platform/isvforce/guide/appexchange-request-api-token.html",
        },
      ],
      effortMinutes: { min: 15, max: 60, claimId: "c-est-sr-prep" },
      wait: { min: null, max: null, known: false, claimIds: ["c-sf-gp-editions"] },
      ifBlocked: [
        {
          symptom: "Calls from a Professional Edition customer still fail with API_DISABLED_FOR_ORG.",
          cause: "Your app is not allowlisted yet, or the call uses an API that Group and Professional Editions never get (such as Bulk API 2.0).",
          fix: "Confirm the allowlisting with Salesforce and switch those calls to REST API.",
          claimIds: ["c-sf-gp-editions", "c-sf-editions"],
        },
      ],
      claimIds: ["c-sf-gp-editions"],
    },
    {
      id: "publish-listing",
      title: "Publish the AgentExchange listing",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail: "Once approved you can list publicly and distribute right away. Link the listing to the approved package.",
      substeps: [
        "In the Partner Console, create the listing, link the approved package, and set pricing. A single Free and Business Approved listing keeps future reviews free.",
        "Publish the listing and point your onboarding at it or at the install link.",
      ],
      links: [{ label: "How the AgentExchange security review works", url: SF_SR_HOW }],
      effortMinutes: { min: 60, max: 180, claimId: "c-est-sr-prep" },
      agentCan: "Draft the listing copy, feature list and screenshot plan.",
      agentPrompt:
        "Draft an AgentExchange listing for our Salesforce-connected AI agent: a one-line tagline, a 150-word description, five key features, the Salesforce data we access and why, and an FAQ answering how customers install the package and which editions are supported. Do not invent certifications or customer names.",
      youMust: "Publish the listing and set pricing yourself.",
      claimIds: ["c-sf-security-review"],
    },
    {
      id: "connect-test-user",
      title: "Connect a test user and run one read-only call",
      actor: "you",
      gate: "none",
      detail:
        "Connect one Salesforce user through the auth config with the right login subdomain, run a read-only tool, and confirm the connection shows Active.",
      substeps: [
        "In the auth config, click Connect Account. Subdomain: keep login for most orgs, enter your My Domain part (for example acme.my for acme.my.salesforce.com) if the org requires My Domain login, or test for a sandbox. Keep the instance endpoint /services/data/v67.0 unless you need another API version.",
        "Sign in to Salesforce, review the permissions, and click Allow.",
        "Confirm the account shows Active on the Connected Accounts tab, then run one read-only tool, such as a SOQL query on Account with LIMIT 1.",
      ],
      links: [{ label: "Composio Salesforce toolkit page", url: COMPOSIO_SF }],
      effortMinutes: { min: 10, max: 15, claimId: "c-est-composio" },
      agentCan:
        "Write the script that creates a session with authConfigs set to your ac_ ID, starts the connection, waits for it, and runs one read-only query.",
      youMust: "Sign in to Salesforce and click Allow.",
      ifBlocked: [
        {
          symptom: "The connection fails with URL_NOT_RESET.",
          cause: "The org needs its My Domain value and the connection used the generic login default or an incomplete subdomain.",
          fix: "Set the Subdomain to the My Domain part (such as acme.my) and retry on the latest toolkit version.",
          claimIds: ["c-composio-subdomain"],
        },
        {
          symptom:
            "Older connections for the same Salesforce user start failing with token errors, or the consent screen says you already granted access five times.",
          cause: "Salesforce keeps only five active refresh tokens per user per app and revokes the oldest.",
          fix: "Click Deny, revoke an approval you no longer need, then connect again. Reuse one connection per user instead of reconnecting.",
          claimIds: ["c-composio-refresh-limits"],
        },
        {
          symptom: "Salesforce's consent screen shows Composio's app name instead of yours.",
          cause: "The session was created without authConfigs for salesforce, so it used Composio's managed app.",
          fix: 'Pass the ac_ ID in authConfigs when you create the session: authConfigs: { salesforce: "ac_..." }.',
          claimIds: ["c-composio-managed-shared"],
        },
      ],
      claimIds: ["c-composio-subdomain", "c-composio-refresh-limits", "c-composio-managed-shared"],
    },
  ],

  claims: [
    // Composio
    {
      id: "c-composio-managed",
      text: "Composio's Salesforce toolkit supports OAuth2 and server-to-server OAuth2 and has a Composio-managed OAuth app.",
      label: "official",
      sources: [{ url: COMPOSIO_SF, quote: "Auth: OAUTH2, S2S_OAUTH2 ... Composio-managed OAuth available? Yes", fetchedAt: READ }],
    },
    {
      id: "c-composio-eca-steps",
      text: "Composio's steps for an External Client App: keep Distribution State as Local, keep both Require Secret options checked, leave Require PKCE off unless you use PKCE, and copy the Consumer Key and Secret from the app's Settings tab.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "Click **New External Client App**. Enter an **App Name** (the **API Name** fills in), a **Contact Email**, and keep **Distribution State** as **Local**.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote:
            "Under security, keep **Require Secret for Web Server Flow** and **Require Secret for Refresh Token Flow** checked. Uncheck **Require PKCE** unless you plan to use PKCE.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote:
            "Open the app's **Settings** tab → **OAuth Settings** → **Consumer Key and Secret** and copy the **Consumer Key** (client ID) and **Consumer Secret**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-scopes",
      text: "Composio's default Salesforce auth config requests the full, refresh_token and openid scopes.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "The default auth config requests `full`, `refresh_token`, and `openid`, so select **Full access (full)**, **Perform requests at any time (refresh_token, offline_access)**, and **Access unique user identifiers (openid)**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-subdomain",
      text: "Each Composio connection takes a Subdomain: login for most orgs, the My Domain part (such as acme.my) when the org requires My Domain login, or test for a sandbox; URL_NOT_RESET usually means the My Domain value was missing.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "Most orgs can keep the default `login`; Composio detects your instance after you sign in. If your org requires My Domain login, enter the My Domain part, such as `acme.my` for `acme.my.salesforce.com` ... For a sandbox, enter `test`.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote:
            "`URL_NOT_RESET` can happen when the Salesforce org requires a specific My Domain value but the connection is using the generic `login` default or an incomplete subdomain.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-install-error",
      text: "OAUTH_APPROVAL_ERROR_GENERIC or 'app must be installed into org' means the app is not installed or approved in that org, and an org admin has to install or approve it.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "These errors usually mean Salesforce is blocking OAuth because the connected app has not been installed or approved for the org. The user may see `OAUTH_APPROVAL_ERROR_GENERIC`, or the callback URL may include `error=invalid_client&error_description=app+must+be+installed+into+org`.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote:
            "Ask a Salesforce org admin to approve or install the connected app. In Salesforce Setup, search for **External Client App Settings** or **OAuth Connected App Usage**, find the app, and use the install/approval action shown by Salesforce.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-ip",
      text: "If the app or org restricts IPs, add Composio's four outbound IPs (or relax IP restrictions) and wait 30 to 45 minutes before enforcing; otherwise connections fail with ip restricted by app developer, and expired ones need a reconnect.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "Add all four Composio outbound IP addresses to the app's IP allowlist, including its refresh token IP allowlist if it has one. Add each address as its own range, with the same start and end IP. Alternatively, set the app's IP relaxation policy to relax IP restrictions.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote: "Add the addresses and wait 30 to 45 minutes before you turn on enforcement.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote: "After you update the allowlist, ask affected users to reconnect. Connections that expired don't recover on their own.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-refresh-limits",
      text: "Salesforce keeps only five active refresh tokens per user per app and revokes the oldest on a sixth connection; some orgs also expire refresh tokens idle for 30 days.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "Salesforce allows only five active refresh tokens per user per connected app. When the same Salesforce user connects a sixth time, Salesforce can revoke the oldest refresh token, which makes older Composio connected accounts fail with token errors.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SF,
          quote:
            "Some orgs also set **Limit Idle Refresh Token Time-to-Live (TTL)** to 30 days. In those orgs, a connection that isn't used for 30 days expires and has to be reconnected.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-callback-disagree",
      text: "Composio's Salesforce page says to register https://backend.composio.dev/api/v1/auth-apps/add, but its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback; the dashboard shows the value for your own auth config.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "Set **Callback URL** to `https://backend.composio.dev/api/v1/auth-apps/add`. It must exactly match the auth config's `oauth_redirect_uri` field.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_WL,
          quote:
            "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio. Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MVC,
          quote: "For OAuth toolkits, the dashboard shows the redirect URI to add in the provider's developer portal.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-managed-shared",
      text: "Composio's managed app works in production but is shared; a private Salesforce subdomain needs your own app; moving to your own app means users reconnect once; and a session uses your auth config only when you pass its ID in authConfigs.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MVC,
          quote:
            "A Composio-managed app works in production. Its OAuth app is shared with other Composio customers, so you may run into shared provider rate limits as your usage grows.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MVC,
          quote: "Self-hosted or regional variants, such as a private Salesforce subdomain, need their own OAuth app.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MVC,
          quote:
            "Managed connections keep working until you move them, and users reconnect once when you do, so an earlier move means fewer people to reconnect.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MVC,
          quote:
            "Creating the auth config isn't enough on its own. A session uses your config only when you pass its ID to `authConfigs`, keyed by toolkit. Toolkits you leave out keep using Composio managed auth.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ca-toggle-disagree",
      text: "Composio's Connected App option says to turn on Allow creation of Connected Apps yourself, while Salesforce says that since Spring '26 you must contact Salesforce Support to create connected apps.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_SF,
          quote:
            "In Setup, search **External Client App Settings** in **Quick Find** and turn on **Allow creation of Connected Apps**. Then click **New Connected App**.",
          fetchedAt: READ,
        },
        {
          url: SF_SPRING26,
          quote:
            "If you have an absolute business necessity to create a traditional Connected App, you must now contact Salesforce Customer Support to have the permission manually re-enabled.",
          fetchedAt: READ,
        },
        {
          url: SF_REST_OAUTH,
          quote: "If you must continue creating connected apps, contact Salesforce Support.",
          fetchedAt: READ,
        },
      ],
    },

    // Salesforce: app framework and org rules
    {
      id: "c-sf-ca-restricted",
      text: "Since Spring '26, creating new connected apps is disabled by default; existing ones keep working, and Salesforce says to use External Client Apps, which it calls the new generation of connected apps.",
      label: "official",
      sources: [
        {
          url: SF_REST_OAUTH,
          quote:
            "Creating connected apps is restricted as of Spring '26. You can continue to use existing connected apps during and after Spring '26. However, we recommend using external client apps instead.",
          fetchedAt: READ,
        },
        {
          url: SF_SPRING26,
          quote:
            "With Spring ’26, we’re disabling the ability to create new Connected Apps by default, thus closing a common attack vector used by malicious actors. Instead, you should create External Client Apps (ECA)",
          fetchedAt: READ,
        },
        {
          url: SF_MSDK_ECA,
          quote:
            "External client apps are the new generation of connected apps, designed to improve security and solve packaging and distribution issues that affect connected apps.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-uninstalled-blocked",
      text: "Salesforce blocks a connected app that is not installed in an org; an admin can install it from Connected Apps OAuth Usage, and only users with Approve Uninstalled Connected Apps (meant for admins) can bypass the block.",
      label: "official",
      sources: [
        {
          url: SF_SPRING26,
          quote:
            "Salesforce security is “locked by default,” meaning if a connected app isn’t explicitly installed in your org, Salesforce automatically blocks it.",
          fetchedAt: READ,
        },
        {
          url: SF_SPRING26,
          quote:
            "In Setup, go to Connected Apps OAuth Usage, and look at the Denied Attempts Due to Usage Restriction column. Click **Install** if the app is trusted.",
          fetchedAt: READ,
        },
        {
          url: SF_SPRING26,
          quote:
            "The Approve Uninstalled Connected Apps permission allows users to bypass this block. We recommend that you only grant this to your system admins and only those highly trusted users.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-eca-distribution",
      text: "An ECA's Distribution State is Local for your own org or Packaged for distribution; a packaged ECA ships in a second-generation managed package owned by a Dev Hub org with a namespace, and new package versions start as beta.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SF,
          quote: "a **Contact Email**, and keep **Distribution State** as **Local**.",
          fetchedAt: READ,
        },
        {
          url: SF_MSDK_ECA,
          quote:
            "To develop an external client app for your local org, select **Local**. To develop an external client app for packaging and distribution, set the Distribution State to **Packaged**.",
          fetchedAt: READ,
        },
        {
          url: SF_CANVAS_PKG,
          quote:
            "Package an external client app for your canvas integration by creating a second-generation managed package (managed 2GP) using Salesforce CLI commands from a Salesforce DX project.",
          fetchedAt: READ,
        },
        {
          url: SF_CANVAS_PKG,
          quote:
            "The Dev hub org becomes the owner of your managed 2GP. A namespace is assigned to the package at the time that it’s created, and can’t be changed.",
          fetchedAt: READ,
        },
        {
          url: SF_CANVAS_PKG,
          quote: "A new managed 2GP version is marked as beta when you create it.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-unreviewed-install",
      text: "Only released managed 2GP versions install in customer orgs; a managed package that has never been through security review can still be distributed and installed, but customers see a notice that it isn't authorized for distribution and must confirm before installing.",
      label: "official",
      sources: [
        {
          url: SF_2GP_RELEASE,
          quote: "Only released package versions can be listed on AgentExchange and installed in customer orgs.",
          fetchedAt: READ,
        },
        {
          url: SF_2GP_UNAUTHORIZED,
          quote:
            "When you distribute a managed package that ISV Partner Program hasn’t authorized, we notify customers during the installation process. The notification is removed after the package is approved.",
          fetchedAt: READ,
        },
        {
          url: SF_2GP_UNAUTHORIZED,
          quote:
            "Before customers install the package, they must confirm that they understand that the package isn’t authorized for distribution (2).",
          fetchedAt: READ,
        },
        {
          url: SF_2GP_UNAUTHORIZED,
          quote: "Has never been through security review or is under review",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-eca-cli",
      text: "Salesforce's own ECA walkthrough selects the api and refresh_token scopes, sets Permitted Users to admin-approved with chosen profiles or permission sets, can expire refresh tokens after a set time, and shows the consumer key only after an emailed verification code.",
      label: "official",
      sources: [
        {
          url: SF_CLI_ECA,
          quote:
            "In the **OAuth Scopes** section, select these scopes: ... **Manage user data via APIs (api)** ... **Perform requests at any time (refresh_token, offline_access)**",
          fetchedAt: READ,
        },
        {
          url: SF_CLI_ECA,
          quote:
            "In the **Plugin Policies** section, set **Permitted Users** to `Admin approved users are pre-authorized`. ... In the **App Policies** section, select the profiles that are pre-authorized to use this external client app.",
          fetchedAt: READ,
        },
        {
          url: SF_CLI_ECA,
          quote:
            "In the **App Authorization** section, under **OAuth Policies**, click **Expire refresh token after a specific time**.",
          fetchedAt: READ,
        },
        {
          url: SF_CLI_ECA,
          quote:
            "Open **OAuth Settings** and click **Consumer Key and Secret**. ... Check your email for a verification code, and then copy and paste the code",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-scopes",
      text: "api gives API access (REST API, Bulk API 2.0) as the logged-in user; id gives the identity URL; openid gives the user's unique identifier for OpenID Connect apps and a signed ID token; full covers everything but returns no refresh token, so refresh_token (same as offline_access) must be requested explicitly.",
      label: "official",
      sources: [
        {
          url: SF_SCOPES,
          quote:
            "Allows access to the current, logged-in user’s account using APIs, such as REST API and Bulk API 2.0. This scope also includes `chatter_api`, which allows access to Connect REST API resources.",
          fetchedAt: READ,
        },
        {
          url: SF_SCOPES,
          quote:
            "Allows access to the identity URL service. You can request `profile`, `email`, `address`, or `phone` individually to get the same result as using `id` because they’re synonymous.",
          fetchedAt: READ,
        },
        {
          url: SF_SCOPES,
          quote:
            "Allows access to the current, logged in user’s unique identifier for OpenID Connect apps. In the OAuth 2.0 user-agent flow and the OAuth 2.0 web server flow, use the `openid` scope.",
          fetchedAt: READ,
        },
        {
          url: SF_SCOPES,
          quote: "`full` doesn’t return a refresh token. You must explicitly request the `refresh_token` scope to get a refresh token.",
          fetchedAt: READ,
        },
        {
          url: SF_SCOPES,
          quote:
            "Allows a refresh token to be returned when the requesting client is eligible to receive one. With a refresh token, the app can interact with the user’s data while the user is offline. This token is synonymous with requesting `offline_access`.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-editions",
      text: "API access is on by default in Enterprise, Performance, Unlimited and Developer Edition and is an add-on for Professional Edition; without it calls fail with API_DISABLED_FOR_ORG, and the user also needs API Enabled.",
      label: "official",
      sources: [
        {
          url: SF_EDITIONS,
          quote:
            "API access is enabled by default in Enterprise, Performance, Unlimited, and Developer Edition orgs. Professional Edition orgs can add API access as an add-on.",
          fetchedAt: READ,
        },
        {
          url: SF_EDITIONS,
          quote: "If you send an API request to an org without API access, Salesforce returns a `API_DISABLED_FOR_ORG` error.",
          fetchedAt: READ,
        },
        {
          url: SF_EDITIONS,
          quote: "To make any API call, a user must have the API Enabled permission turned on in the user profile they’re assigned.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-gp-editions",
      text: "Group and Professional Edition orgs normally have no API access; after the security review an app can get REST API there through allowlisting, while Bulk API 2.0 stays unavailable. No timeline is given.",
      label: "official",
      sources: [
        {
          url: SF_GP_API,
          quote:
            "API access isn’t normally supported in Group and Professional Edition orgs. However, after your app passes the security review, you’re eligible to use some APIs for building composite applications.",
          fetchedAt: READ,
        },
        {
          url: SF_GP_API,
          quote: "You can also contact Salesforce to allowlist a connected app to use REST API in Group and Professional Edition orgs.",
          fetchedAt: READ,
        },
        {
          url: SF_GP_API,
          quote: "Other APIs, such as the Bulk API 2.0 and Apex methods exposed as SOAP web services, remain unavailable.",
          fetchedAt: READ,
        },
      ],
    },

    // Salesforce: the raw OAuth flow (the oauth block)
    {
      id: "c-sf-oauth-endpoints",
      text: "The web server flow sends the user to https://login.salesforce.com/services/oauth2/authorize with response_type=code and exchanges the code by POST at https://login.salesforce.com/services/oauth2/token; the My Domain login URL or test.salesforce.com (sandbox) can replace login.salesforce.com.",
      label: "official",
      sources: [
        {
          url: SF_AUTHORIZE_EXAMPLE,
          quote:
            "Have your integration direct the user to Salesforce’s OAuth authorization endpoint: ... https://login.salesforce.com/services/oauth2/authorize?response_type=code&client_id=CLIENT_ID&redirect_uri=https://my.example.com/myapp",
          fetchedAt: READ,
        },
        {
          url: SF_WEB_SERVER_FLOW,
          quote:
            "Your app sends an HTTP POST request to the Salesforce token endpoint, `/services/oauth2/token`, with the authorization code and the app’s `client_id`.",
          fetchedAt: READ,
        },
        {
          url: SF_TOKEN_EXAMPLE,
          quote: "the OAuth authorization endpoint, such as `https://login.salesforce.com/services/oauth2/token`.",
          fetchedAt: READ,
        },
        {
          url: SF_TOKEN_EXAMPLE,
          quote:
            "Instead of using login.salesforce.com, you can also use the My Domain login URL, Experience Cloud site URL, or test.salesforce.com (for logging in to a sandbox) as the hostname in these endpoints. All endpoints require secure HTTP (HTTPS).",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-oauth-token-request",
      text: "With Require Secret for Web Server Flow on, the token request carries client_secret as a form parameter next to client_id; PKCE is required only when the app's Require PKCE policy is on.",
      label: "official",
      sources: [
        {
          url: SF_WEB_SERVER_FLOW,
          quote:
            "If your ECA uses the OAuth security policy **Require Secret for Web Server Flow**, the POST request to the token endpoint must also include your app’s `client_secret` as a form parameter alongside the `client_id`.",
          fetchedAt: READ,
        },
        {
          url: SF_WEB_SERVER_FLOW,
          quote:
            "Proof Key for Code Exchange (PKCE) is only required if your External Client App (ECA) has the OAuth security policy **Require Proof Key for Code Exchange (PKCE) extension for Supported Authorization Flows** enabled.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-oauth-instance-url",
      text: "The token response contains access_token and instance_url, and an identity URL on the org's My Domain that returns more about the signed-in user.",
      label: "official",
      sources: [
        {
          url: SF_WEB_SERVER_FLOW,
          quote: "Salesforce responds with a JSON payload containing the `access_token` and `instance_url`.",
          fetchedAt: READ,
        },
        {
          url: SF_IDENTITY_EXAMPLE,
          quote:
            "follows a resource, `https://MyDomainName.my.salesforce.com/id/00Dxxxxxxxxxxxx/005xxxxxxxxxxxx` contained in the first response to get more information about the user.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-userinfo",
      text: "Salesforce's OpenID Connect discovery document lists https://login.salesforce.com/services/oauth2/userinfo as its userinfo endpoint and organization_id and user_id among its supported claims; the sandbox discovery document on test.salesforce.com lists https://test.salesforce.com/services/oauth2/userinfo.",
      label: "official",
      sources: [
        {
          url: SF_OIDC_CONFIG,
          quote: '"userinfo_endpoint": "https://login.salesforce.com/services/oauth2/userinfo"',
          fetchedAt: READ,
        },
        {
          url: SF_OIDC_CONFIG,
          quote: '"organization_id"',
          fetchedAt: READ,
        },
        {
          url: SF_OIDC_CONFIG,
          quote: '"urls", "user_id", "user_type"',
          fetchedAt: READ,
        },
        {
          url: SF_OIDC_CONFIG_SANDBOX,
          quote: '"userinfo_endpoint": "https://test.salesforce.com/services/oauth2/userinfo"',
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-scope-format",
      text: "Salesforce's docs send several scopes as one space-delimited string, shown URL-encoded with + signs (scope=id+api+web); the page that says so covers Salesforce's sign-in URLs, not the authorize endpoint itself.",
      label: "official",
      sources: [
        {
          url: SF_SCOPES,
          quote:
            "For example, the Salesforce default scope is `id`, which gives you the user’s identity. To override default scopes, send scopes in a space-delimited string to the third party.",
          fetchedAt: READ,
        },
        {
          url: SF_SCOPES,
          quote: "https://login.salesforce.com/services/auth/sso/{orgID}/{URLsuffix}?scope=id+api+web",
          fetchedAt: READ,
        },
      ],
    },

    // AppExchange / AgentExchange
    {
      id: "c-sf-security-review",
      text: "Listing on AgentExchange (AppExchange) requires passing the security review after enrolling in the ISV Track; paid solutions pay a fee ($999 per attempt as of a 2023 Salesforce post), free ones do not, and a Not Approved result blocks listing.",
      label: "official",
      sources: [
        {
          url: SF_SR_HOW,
          quote:
            "To distribute managed packages, Salesforce Platform API solutions, or Marketing Cloud Engagement API solutions on AgentExchange, they must pass our security review.",
          fetchedAt: READ,
        },
        {
          url: SF_SR_HOW,
          quote: "Enroll your solution in the AgentExchange ISV Track.",
          fetchedAt: READ,
        },
        {
          url: SF_SR_HOW,
          quote:
            "Use the security review submission interface to share your solution and required materials and to pay the security review fee. If you plan to distribute your solution for free, you don’t pay the fee.",
          fetchedAt: READ,
        },
        {
          url: SF_SR_HOW,
          quote:
            "Not Approved: The security review team detected security issues in your solution. You can’t list your solution on AgentExchange or distribute it to customers.",
          fetchedAt: READ,
        },
        {
          url: SF_SR_BLOG,
          quote: "The security review fee is $999 per attempt for paid apps.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-sf-sr-wait",
      text: "Salesforce's packaging guide gives 1–2 weeks to verify a submission and 3–4 weeks for the first test (2–3 weeks for a resubmission), while a 2023 Salesforce developer post says the queue alone is six to nine weeks.",
      label: "docs-disagree",
      sources: [
        {
          url: SF_SR_HOW,
          quote:
            "A submission is ready to review if it includes everything required to test the security of your solution. | 1–2 weeks | | Product Security tests your solution for the first time. | 3–4 weeks |",
          fetchedAt: READ,
        },
        {
          url: SF_SR_HOW,
          quote:
            "Product Security tests a resubmission of a solution that wasn’t approved previously and that shows progress in fixing security vulnerabilities. | 2–3 weeks |",
          fetchedAt: READ,
        },
        {
          url: SF_SR_BLOG,
          quote:
            "Due to the labor-intensive process of performing the Security Review, there is a queue time of six to nine weeks.",
          fetchedAt: READ,
        },
      ],
    },

    // Estimates
    {
      id: "c-est-eca",
      text: "Checking API access and creating and configuring an External Client App takes about 15–45 minutes in total.",
      label: "estimate",
      estimateReason:
        "One Setup form with name, callback URL, scopes and three security checkboxes, one email verification to see the secret, and one Policies page; nothing to wait for. Not timed by hand.",
    },
    {
      id: "c-est-composio",
      text: "The Composio side (opening the auth config, pasting credentials, one test connection) takes about 20–30 minutes.",
      label: "estimate",
      estimateReason: "Two short dashboard forms, one consent click and one read-only call. Not timed by hand.",
    },
    {
      id: "c-est-package",
      text: "Setting up Dev Hub, a namespace and a first released 2GP managed package with only the ECA takes about 2–4 hours for someone new to Salesforce DX; onboarding one customer admin takes 15–30 minutes of your time.",
      label: "estimate",
      estimateReason:
        "Several CLI commands, a scratch org install test and a promote step, plus first-time Salesforce DX setup; the per-customer time is a short call or email with an install link. Not timed by hand.",
    },
    {
      id: "c-est-sr-prep",
      text: "Preparing a first security review submission (ISV Track enrollment, scans, fixes, documentation, test org) takes about 1–5 working days; requesting Group and Professional Edition access takes up to an hour; drafting and publishing the listing takes 1–3 hours.",
      label: "estimate",
      estimateReason:
        "Salesforce asks for scan reports, fixes or false-positive notes, a Developer Edition test org and solution documentation; the effort depends mostly on how many findings the scanners report. Not timed by hand.",
    },
  ],

  docs: [
    {
      url: COMPOSIO_SF,
      title: "Salesforce (toolkit page)",
      publisher: "Composio",
      summary:
        "Composio's Salesforce setup for External Client Apps and connected apps, connection fields, IP allowlists and common OAuth errors. Open it for Composio's own steps and error fixes.",
    },
    {
      url: COMPOSIO_MVC,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary:
        "What Composio's shared managed app gives you, when you need your own app (including private Salesforce subdomains), and what switching costs.",
    },
    {
      url: SF_REST_OAUTH,
      title: "Authorization Through External Client Apps or Connected Apps and OAuth 2.0",
      publisher: "Salesforce Developers (REST API Developer Guide)",
      summary: "Why new integrations use External Client Apps since Spring '26, and how OAuth fits in front of REST API.",
    },
    {
      url: SF_SPRING26,
      title: "Jen's Top Spring '26 Features for Admins",
      publisher: "Salesforce Admins",
      summary:
        "The admin view of two changes that shape this guide: connected app creation off by default, and uninstalled connected apps blocked unless an admin installs them.",
    },
    {
      url: SF_CLI_ECA,
      title: "Create an External Client App in Your Org",
      publisher: "Salesforce Developers (Salesforce DX Developer Guide)",
      summary:
        "Salesforce's own click-by-click ECA setup, including scopes, Permitted Users, refresh token expiry and where to find the consumer key and secret.",
    },
    {
      url: SF_SCOPES,
      title: "Use the Scope URL Parameter",
      publisher: "Salesforce Developers (Mobile SDK guide)",
      summary: "The table of Salesforce OAuth scopes (api, id, full, refresh_token, openid and more) with what each grants.",
    },
    {
      url: SF_WEB_SERVER_FLOW,
      title: "Generate the Access Token and Frontdoor URL for Tableau Next Embedding",
      publisher: "Salesforce Developers",
      summary:
        "A current, readable summary of the OAuth 2.0 web server flow against an ECA: authorize and token paths, when client_secret and PKCE are required, and the instance_url in the response.",
    },
    {
      url: SF_EDITIONS,
      title: "Supported Editions and Required Permissions",
      publisher: "Salesforce Developers (REST API Developer Guide)",
      summary: "Which Salesforce editions include API access, and the API Enabled user permission. Open it before promising a customer support.",
    },
    {
      url: SF_GP_API,
      title: "API Access in Group and Professional Editions",
      publisher: "Salesforce Developers (ISVforce Guide)",
      summary: "How a security-reviewed app can reach Group and Professional Edition orgs that lack API access, and which APIs stay unavailable.",
    },
    {
      url: SF_SR_HOW,
      title: "How the AgentExchange Security Review Works",
      publisher: "Salesforce Developers (ISVforce Guide)",
      summary:
        "Prerequisites, stages, typical turnaround times and the fee waiver for the security review needed to list on AgentExchange (AppExchange).",
    },
    {
      url: SF_AUTHORIZE_EXAMPLE,
      title: "Account Engagement API Quick Start",
      publisher: "Salesforce Developers (Account Engagement)",
      summary:
        "Where the full authorize URL (login.salesforce.com/services/oauth2/authorize with response_type=code) is printed. Open it to see the authorize request written out.",
    },
    {
      url: SF_TOKEN_EXAMPLE,
      title: "Generate the Access Token (Messaging partner guide)",
      publisher: "Salesforce Developers (Service Cloud)",
      summary:
        "Where the full token URL (login.salesforce.com/services/oauth2/token) is printed, with the rule that My Domain or test.salesforce.com can replace the host.",
    },
    {
      url: SF_IDENTITY_EXAMPLE,
      title: "Set Up Authorization with OAuth 2.0 (Streaming API code sample)",
      publisher: "Salesforce Developers (Streaming API Developer Guide)",
      summary: "Shows the identity URL from the token response being called to learn who signed in.",
    },
    {
      url: SF_OIDC_CONFIG,
      title: "OpenID Connect discovery document (login.salesforce.com)",
      publisher: "Salesforce",
      summary:
        "Salesforce's machine-readable list of its production OAuth endpoints, including the userinfo endpoint, the scopes and the user claims it supports.",
    },
    {
      url: SF_OIDC_CONFIG_SANDBOX,
      title: "OpenID Connect discovery document (test.salesforce.com)",
      publisher: "Salesforce",
      summary: "The same list for sandboxes, where every endpoint, including userinfo, is on test.salesforce.com.",
    },
    {
      url: SF_MSDK_ECA,
      title: "Create an External Client App (Mobile SDK)",
      publisher: "Salesforce Developers (Mobile SDK guide)",
      summary: "Explains Distribution State: Local for your own org, Packaged for apps you ship to other orgs.",
    },
    {
      url: SF_CANVAS_PKG,
      title: "Package the External Client App for Canvas",
      publisher: "Salesforce Developers (Canvas Developer Guide)",
      summary:
        "A worked example of putting an External Client App in a second-generation managed package: Dev Hub ownership, namespace, beta versions.",
    },
    {
      url: SF_2GP_RELEASE,
      title: "Release a Second-Generation Managed Package",
      publisher: "Salesforce Developers (Second-Generation Managed Packaging Guide)",
      summary: "How to promote a beta version to released; only released versions install in customer orgs.",
    },
    {
      url: SF_2GP_UNAUTHORIZED,
      title: "Install Notifications for Unauthorized Managed Packages",
      publisher: "Salesforce Developers (Second-Generation Managed Packaging Guide)",
      summary:
        "What customers see when they install a managed package that has not passed the security review. Read it before sending your install link to a customer.",
    },
    {
      url: SF_SR_BLOG,
      title: "Prepare Your App to Pass the AppExchange Security Review",
      publisher: "Salesforce Developers Blog (2023)",
      summary:
        "An older Salesforce post with the $999 per-attempt fee and a six-to-nine-week queue; check the current packaging guide before relying on either number.",
    },
    {
      url: COMPOSIO_WL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary:
        "Composio's guide to using your own OAuth app; it names the v3 callback URL, which differs from the Salesforce toolkit page.",
    },
  ],

  videos: [
    {
      youtubeId: "XAX4TKlkMFI",
      title: "Create and Configure an External Client App | Build Integrations with External Client | Salesforce",
      channel: "Trailhead Titans",
      official: false,
      note:
        "A community walkthrough (not a Salesforce channel) that, going by its title, follows the Trailhead project Build Integrations Using External Client Apps. Not checked against the current Setup screens or this guide's steps.",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://login.salesforce.com/services/oauth2/authorize",
    tokenUrl: "https://login.salesforce.com/services/oauth2/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: {},
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "optional",
    pkce: "supported",
    firstCall: {
      method: "GET",
      url: "https://login.salesforce.com/services/oauth2/userinfo",
      what: "the signed-in user's profile, including the org ID",
    },
    notes: [
      "First call: GET https://login.salesforce.com/services/oauth2/userinfo with Authorization: Bearer <access_token>, the userinfo endpoint in Salesforce's OpenID Connect discovery document; it returns the signed-in user, including user_id and organization_id. Request the openid scope with id for it. Sandboxes use https://test.salesforce.com/services/oauth2/userinfo. The token response's id field also gives an identity URL on the org's My Domain (https://MyDomainName.my.salesforce.com/id/<orgId>/<userId>) that returns the same user and org.",
      "Use https://login.salesforce.com for production, https://test.salesforce.com for sandboxes, or the org's My Domain (https://MyDomainName.my.salesforce.com) for both the authorize and token URLs when the org requires My Domain login.",
      "The token response includes instance_url. Send every API call there (for example instance_url + /services/data/v67.0/...), never to login.salesforce.com.",
      "Ask for refresh_token explicitly. full alone returns no refresh token, and the app must also allow the Perform requests at any time scope.",
      "Salesforce keeps five active refresh tokens per user per app; a sixth sign-in revokes the oldest. Admins can also expire refresh tokens after a set time or after 30 idle days, so handle invalid_grant by asking the user to reconnect.",
      "client_secret goes in the form body next to client_id when Require Secret for Web Server Flow is on (Composio says to keep it on). PKCE is required only if the app's Require PKCE policy is on.",
      "A user from an org where your app is not installed is blocked unless they have Approve Uninstalled Connected Apps (meant for admins); the callback then carries error=invalid_client and app must be installed into org.",
    ],
    claimIds: [
      "c-sf-oauth-endpoints",
      "c-sf-oauth-token-request",
      "c-sf-oauth-instance-url",
      "c-sf-userinfo",
      "c-sf-scope-format",
      "c-sf-scopes",
      "c-composio-refresh-limits",
      "c-sf-eca-cli",
      "c-sf-uninstalled-blocked",
      "c-composio-install-error",
      "c-composio-eca-steps",
    ],
  },

  composio: {
    toolkitSlug: "SALESFORCE",
    toolkitDocsUrl: COMPOSIO_SF,
    authSchemes: ["OAUTH2", "S2S_OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: [
      "Client ID (Consumer Key)",
      "Client Secret (Consumer Secret)",
      "Redirect URI (oauth_redirect_uri)",
      "Scopes",
      "Subdomain (per connection: login, your My Domain part, or test)",
      "Instance endpoint (per connection, default /services/data/v67.0)",
    ],
    note:
      "Copy the redirect URI from your own Salesforce auth config, register exactly that value as the app's Callback URL, and set oauth_redirect_uri to the same value. Composio's Salesforce page prints /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback. Subdomain and instance endpoint are asked per connection, not per auth config.",
    claimIds: ["c-composio-managed", "c-callback-disagree", "c-composio-subdomain"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "Your own org: there is no Salesforce review, so start on your own External Client App on day one. Use Composio's managed app only to try tools for an afternoon.",
      "Customers' orgs: each customer admin has to install or approve an app either way, so have them install your package from the start rather than Composio's app.",
      "If you did start on the managed app, switch before real users connect, or as soon as you need your name on the consent screen, an org that requires My Domain login, or your own IP and token policies.",
    ],
    switchCost: [
      "Every user who connected through Composio's managed app has to reconnect once",
      "Customer admins who installed or approved Composio's app have to install your package too",
    ],
    claimIds: ["c-composio-managed-shared", "c-composio-install-error", "c-sf-uninstalled-blocked"],
  },

  guidance: [
    {
      title: "External Client App or connected app?",
      items: [
        "Create an External Client App. Since Spring '26 new connected apps need Salesforce Support, and Salesforce recommends External Client Apps instead.",
        "Existing connected apps keep working, so an org that already has one can keep using it.",
        "Distribution State Local is for your own org; Packaged is for apps you ship to other orgs in a managed package.",
      ],
      claimIds: ["c-sf-ca-restricted", "c-ca-toggle-disagree", "c-sf-eca-distribution"],
    },
    {
      title: "Pick scopes on purpose",
      items: [
        "api, refresh_token, id and openid cover most CRM agents (openid lets you call the userinfo endpoint). Composio's default is full, refresh_token and openid.",
        "There is no read-only API scope: api works as the logged-in user. Limit what the agent can touch through that user's profile and permission sets, ideally a dedicated integration user with API Enabled.",
        "full never returns a refresh token on its own; always keep refresh_token.",
      ],
      claimIds: ["c-sf-scopes", "c-composio-scopes", "c-sf-editions", "c-sf-userinfo"],
    },
    {
      title: "Admin policies to agree on before launch",
      items: [
        "Permitted Users: all users may self-authorize, or only admin-approved profiles and permission sets.",
        "Refresh token policy: valid until revoked suits an always-on agent; an expiry means scheduled reconnects.",
        "IP restrictions: add Composio's outbound IPs or relax IP restrictions for the app, and wait 30 to 45 minutes before enforcing.",
        "Five refresh tokens per user per app: reuse one connection per user.",
      ],
      claimIds: ["c-sf-eca-cli", "c-composio-ip", "c-composio-refresh-limits"],
    },
    {
      title: "Checklist before customers connect",
      items: [
        "Customer is on Enterprise, Unlimited, Performance or Developer Edition, or Professional Edition with the API add-on.",
        "Their admin installed a released version of your managed package, not a beta.",
        "Their admin set Permitted Users and assigned a profile or permission set to the users who will connect.",
        "You know whether they log in through My Domain, so the connection uses the right subdomain.",
      ],
      claimIds: ["c-sf-editions", "c-sf-eca-distribution", "c-sf-uninstalled-blocked", "c-composio-subdomain"],
    },
    {
      title: "AppExchange (AgentExchange) is optional",
      items: [
        "Nothing on the customer path needs a listing: customers install from your package link. A listing needs the security review and the ISV Track.",
        "The review is also how you get REST API access in Group and Professional Edition orgs that lack it.",
      ],
      claimIds: ["c-sf-security-review", "c-sf-gp-editions"],
    },
  ],

  gotchas: [
    {
      title: "Composio's Connected App option is out of date",
      detail:
        "Composio's Option B says to turn on Allow creation of Connected Apps in External Client App Settings and click New Connected App. Since Spring '26, Salesforce has disabled connected app creation by default and says to contact Salesforce Support to re-enable it. Use Composio's Option A (External Client App) instead.",
      claimIds: ["c-ca-toggle-disagree", "c-sf-ca-restricted"],
    },
    {
      title: "An app that is not installed is blocked, managed or not",
      detail:
        "Salesforce blocks connected apps that are not installed in the org; only users with Approve Uninstalled Connected Apps (meant for admins) can bypass it. Composio's error notes show the same block for its own app: expect OAUTH_APPROVAL_ERROR_GENERIC or app must be installed into org until an admin installs or approves the app.",
      claimIds: ["c-sf-uninstalled-blocked", "c-composio-install-error"],
    },
    {
      title: "Composio's docs give two different callback URLs",
      detail:
        "The Salesforce toolkit page says to register https://backend.composio.dev/api/v1/auth-apps/add. The white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and calls the v1 path a legacy default. Copy the value from your own auth config, register exactly that, and set oauth_redirect_uri to the same value.",
      claimIds: ["c-callback-disagree"],
    },
    {
      title: "Composio's two pages differ on My Domain orgs",
      detail:
        "The toolkit page says most orgs keep the login subdomain and My Domain orgs enter their My Domain part. The managed-vs-custom page says a private Salesforce subdomain needs your own OAuth app. If a customer's org requires My Domain login, test it on your own app rather than the managed one.",
      claimIds: ["c-composio-subdomain", "c-composio-managed-shared"],
    },
    {
      title: "AppExchange is now called AgentExchange, and its review timeline is quoted two ways",
      detail:
        "Salesforce's packaging guide now says AgentExchange and lists 1–2 weeks of verification plus 3–4 weeks of testing. A 2023 Salesforce post (the source of the $999 per-attempt fee) says the queue alone is six to nine weeks. This guide plans for 4 to 9 weeks.",
      claimIds: ["c-sf-sr-wait", "c-sf-security-review"],
    },
  ],

  couldNotVerify: [
    "Salesforce Help (help.salesforce.com) pages, including the OAuth 2.0 Web Server Flow, OAuth Endpoints, OAuth Tokens and Scopes, the ECA vs connected app comparison and the Spring '26 knowledge article, cannot be read by the site's reader, so their exact wording (code lifetime, error codes, every policy option) was not quoted. Everything here comes from developer.salesforce.com, admin.salesforce.com and Composio.",
    "Whether a Local External Client App refuses users from other orgs. The Distribution State wording implies it, but no readable page says so outright.",
    "Whether the uninstalled-app block (worded for connected apps) applies the same way to a packaged External Client App that is not installed; this guide assumes customers must install the package either way.",
    "Whether 'connected app' allowlisting for Group and Professional Editions also works for External Client Apps, and how long Salesforce takes to grant it.",
    "How Composio's managed Salesforce app is distributed, and whether non-admin users in a fresh org can connect through it.",
    "The current security review fee: $999 per attempt comes from a 2023 Salesforce post; the current packaging guide mentions a fee without an amount.",
    "How long enrolling in the AgentExchange ISV Track takes; no page gives a timeline.",
    "Which scope the userinfo endpoint requires. The discovery document lists the endpoint but no readable Salesforce page says whether a token with only id can call it; this guide requests openid (the OpenID Connect scope) alongside id so the first call works either way.",
    "The userinfo URL for orgs that require My Domain login: only the login.salesforce.com and test.salesforce.com discovery documents were read. For those orgs, the identity URL from the token response (on the org's My Domain) is the backed alternative.",
    "Whether a released managed package that has not passed security review installs in a customer's production org exactly as in a test org. Salesforce's pages say released versions install in customer orgs and unreviewed packages install with a not-authorized notice; not tried by hand.",
    "The scope separator for the authorize URL: the readable page that says space-delimited describes Salesforce's sign-in URLs, not the OAuth authorize endpoint.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
