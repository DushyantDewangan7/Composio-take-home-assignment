import type { GuideInput } from "../../lib/guide-schema";

/**
 * Notion: hand-checked library guide. Built from Notion's developer docs and release
 * notes and Composio's NOTION toolkit docs, read on 2026-12-06. No hands-on run yet.
 */

const READ = "2026-12-06";

const COMPOSIO_NOTION = "https://docs.composio.dev/toolkits/notion.md";
const COMPOSIO_MANAGED_VS_CUSTOM = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const COMPOSIO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const COMPOSIO_SESSION_ACCOUNT = "https://docs.composio.dev/docs/authentication/session-cant-find-account.md";
const NOTION_PUBLIC = "https://developers.notion.com/guides/connections-and-tokens/public-integrations/overview";
const NOTION_INTERNAL = "https://developers.notion.com/guides/connections-and-tokens/internal-connections";
const NOTION_AUTH = "https://developers.notion.com/guides/authorization/overview";
const NOTION_CAPABILITIES = "https://developers.notion.com/reference/capabilities";
const NOTION_MARKETPLACE =
  "https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing";
const NOTION_CHANGELOG = "https://developers.notion.com/page/changelog";
const NOTION_RELEASE_MAY = "https://www.notion.com/releases/2026-05-13";
const NOTION_RELEASE_AUG = "https://www.notion.com/releases/2026-08-19";
const NOTION_REQUEST_LIMITS = "https://developers.notion.com/reference/request-limits";
const NOTION_HELP_CONNECTIONS = "https://www.notion.com/help/add-and-manage-connections-with-the-api";
const NOTION_HELP_ENTERPRISE = "https://www.notion.com/help/enterprise-connection-settings";
const NOTION_CREATE_TOKEN = "https://developers.notion.com/reference/create-a-token";
const NOTION_REFRESH_TOKEN = "https://developers.notion.com/reference/refresh-a-token";
const NOTION_GET_SELF = "https://developers.notion.com/reference/get-self";
const NOTION_VERSIONING = "https://developers.notion.com/reference/versioning";

const PORTAL = "https://app.notion.com/developers/connections";
const COMPOSIO_AUTH_CONFIGS = "https://dashboard.composio.dev/~/project/auth-configs";

const guide = {
  id: "notion",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Notion",
    provider: "Notion",
    homepage: "https://www.notion.com",
    developerPortal: PORTAL,
    docsHome: "https://developers.notion.com",
  },
  oneLiner:
    "No Notion review stands between you and launch: an internal token for your own workspace or a public OAuth connection for customers works as soon as you create it, though an Enterprise customer's workspace owner may need to allow it. The Marketplace listing is optional.",
  lastChecked: READ,

  useCases: [
    {
      id: "own-workspace",
      label: "Read and write pages in my own team's Notion workspace",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "Create an internal connection in your workspace and give Composio its API token. The connection sees nothing until you share pages with it; there is no OAuth flow and no review.",
      scopes: [
        {
          name: "Read content",
          purpose: "Search for and read the pages and databases you shared with the connection.",
          claimIds: ["c-capabilities"],
        },
        {
          name: "Update content",
          purpose: "Edit existing pages, page properties and database rows.",
          claimIds: ["c-capabilities"],
        },
        {
          name: "Insert content",
          purpose: "Create new pages, database rows and blocks.",
          claimIds: ["c-capabilities"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio has a managed Notion OAuth app, and Notion has no OAuth scopes, so you could connect your workspace through it and pick pages. Composio does not say which capabilities its app requests. If you try it, check the capabilities on Notion's consent screen and run one write action.",
        claimIds: ["c-composio-auth"],
      },
      stepIds: ["create-internal", "share-pages", "composio-api-key", "test-internal"],
      keywords: [
        "my workspace",
        "our workspace",
        "own workspace",
        "team workspace",
        "internal",
        "api key",
        "token",
        "wiki",
        "notes",
        "meeting notes",
        "tasks",
        "internal tool",
        "our docs",
      ],
    },
    {
      id: "customers",
      label: "Let my customers connect their own Notion workspaces",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Create a public connection (OAuth, Installable in: Any workspace) and plug its client ID and secret into a Composio auth config. Each customer signs in and picks the pages to share in Notion's page picker; on Enterprise plans their workspace owner may first need to allow your connection. You can launch without any Notion review.",
      scopes: [
        {
          name: "Read content",
          purpose: "Search for and read the pages and databases each customer picked during consent.",
          claimIds: ["c-capabilities"],
        },
        {
          name: "Update content",
          purpose: "Edit existing pages, page properties and database rows in the customer's shared pages.",
          claimIds: ["c-capabilities"],
        },
        {
          name: "Insert content",
          purpose: "Create new pages, database rows and blocks under the customer's shared pages.",
          claimIds: ["c-capabilities"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio has a managed Notion OAuth app and Notion has no OAuth scopes, but Composio does not publish which capabilities (read, update, insert, comments, user info) its app requests. Connect once with managed auth and check the capabilities on Notion's consent screen. Composio itself recommends your own Notion app for production.",
        claimIds: ["c-composio-auth", "c-why-own-app"],
      },
      stepIds: [
        "composio-oauth-start",
        "create-public",
        "capabilities-secret",
        "composio-oauth-finish",
        "first-connect",
        "wire-agent",
      ],
      keywords: [
        "customers",
        "my users",
        "their workspace",
        "their notion",
        "each user",
        "oauth",
        "public",
        "saas",
        "product",
        "multi-tenant",
        "any workspace",
        "connect notion",
      ],
    },
  ],
  defaultUseCase: "customers",

  steps: [
    // ---- own-workspace ----
    {
      id: "create-internal",
      title: "Create an internal connection and copy its API token",
      actor: "you",
      gate: "none",
      detail:
        "An internal connection is a bot for one workspace with a static API token. Create it in Notion's Developer portal, not on the integrations page Composio's docs still link to.",
      substeps: [
        "Switch to the workspace the agent should work in first. The connection belongs to the workspace you are in and can't be moved later.",
        "Open the Developer portal at app.notion.com/developers/connections. Since August 2026 it is also the Developer section of your workspace sidebar (turn it on in Settings > Developer > Enable developer features).",
        "On the Developer connections tab, select New connection.",
        "Enter a connection name. Under Authentication method, choose API token, then select Create connection.",
        "Open the Configuration tab and set capabilities: Read content, plus Update content and Insert content if the agent writes. Pick the lowest user-information level the agent needs.",
        "Copy the API token from the Configuration tab into your secret manager. Never commit it.",
      ],
      links: [
        { label: "Notion Developer portal", url: PORTAL },
        { label: "Notion: Create an internal connection", url: NOTION_INTERNAL },
        { label: "Notion: Connection capabilities", url: NOTION_CAPABILITIES },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort" },
      youMust: "Sign in to Notion and handle the API token yourself.",
      ifBlocked: [
        {
          symptom: "You can't find New connection, or Notion says you don't have permission.",
          cause:
            "Your workspace's creation permission (Settings > Connections > Manage workspace connections) is set to Workspace owners only, or to owners and groups you're not in. Notion's internal-connection guide still says only Workspace Owners can create a connection; the May 2026 release notes say any member can.",
          fix: "Ask a Workspace Owner to change that creation permission to Any member or to add a group you're in. Otherwise ask them to create the connection and send you the API token through your secret manager. The same setting also controls who can be added as a connection owner, so asking them to share it with you may not work.",
          claimIds: ["c-who-can-create"],
        },
        {
          symptom: "Composio's steps (New integration, set type to Internal) don't match the screen.",
          cause: "Composio's Notion page still describes the old integrations page.",
          fix: "Use the Developer portal flow above: New connection, then Authentication method: API token.",
          claimIds: ["c-portal-moved"],
        },
      ],
      claimIds: ["c-create-internal", "c-capabilities"],
    },
    {
      id: "share-pages",
      title: "Give the connection access to pages",
      actor: "you",
      gate: "none",
      detail:
        "A new connection can see nothing. Share the pages and databases the agent needs; sharing a parent page also shares its child pages.",
      substeps: [
        "In the Developer portal, open the connection, click the Content access tab, click Edit access and select the pages and databases.",
        "Or, in Notion, open a page, click the ••• menu, select Connections, click + Add connection and pick your connection.",
      ],
      links: [{ label: "Notion: Granting page access", url: `${NOTION_INTERNAL}#granting-page-access` }],
      effortMinutes: { min: 2, max: 10, claimId: "c-effort" },
      ifBlocked: [
        {
          symptom: "API calls return 404 or object-not-found for a page you can see in Notion.",
          cause: "The page was never shared with the connection.",
          fix: "Add the connection to that page, or to a parent page, then retry.",
          claimIds: ["c-page-access"],
        },
      ],
      claimIds: ["c-page-access"],
    },
    {
      id: "composio-api-key",
      title: "Add the token to Composio as an API key connection",
      actor: "you",
      gate: "none",
      detail:
        "Composio accepts an internal connection's token as an API key. API keys only work with internal connections; public connections must use OAuth.",
      substeps: [
        "In the Composio dashboard, go to Auth Configs, click Create Auth Config and select Notion.",
        "Choose the API Key auth type and create the config.",
        "Click Connect Account. For the user ID, enter the stable user id your app will pass when it creates a session (the same id from your database), not a throwaway test id: accounts connected from the dashboard are the most common reason a session can't find its account.",
        "Paste the API token and confirm the account shows as Active.",
        "Copy the auth config id (it starts with ac_) for your code. A session uses this config only when you pass it in authConfigs; otherwise Notion falls back to Composio's managed OAuth.",
      ],
      links: [
        { label: "Composio auth configs", url: COMPOSIO_AUTH_CONFIGS },
        { label: "Composio: Notion toolkit", url: COMPOSIO_NOTION },
        { label: "Composio: When a session can't find a connected account", url: COMPOSIO_SESSION_ACCOUNT },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-effort" },
      claimIds: ["c-composio-auth", "c-session-match"],
    },
    {
      id: "test-internal",
      title: "Run one search through Composio",
      actor: "agent",
      gate: "none",
      detail: "Prove the connection sees the shared pages before you build on it.",
      agentCan: "Call a Notion search tool through Composio and report which pages and databases come back.",
      agentPrompt:
        "Using @composio/core, create a session for user id '<the user ID I entered at Connect Account>' with authConfigs { notion: '<my ac_ id>' }. Call NOTION_SEARCH_NOTION_PAGE twice with an empty query, once with filter_value 'page' and once with filter_value 'database', with page_size 100, and pass each response's next_cursor back as start_cursor until there are no more results. List the titles and ids returned. Search indexing can lag, so if a page or database I expect is missing, fetch it by id with NOTION_RETRIEVE_PAGE or NOTION_FETCH_DATABASE, and only tell me to share it with the connection if that call returns 404 / object_not_found. If the session can't find my Notion account at all, check the user id and the auth config id first; if both are right, set is_enabled_for_tool_router to true on the auth config.",
      ifBlocked: [
        {
          symptom: "A page or database you shared is missing from the search results.",
          cause:
            "Composio's search tool returns only pages unless filter_value is 'database', returns 25 items per call by default, and Notion's search index can lag behind a new share.",
          fix: "Search again with filter_value 'database', page_size 100 and next_cursor, or fetch the item by id (NOTION_RETRIEVE_PAGE or NOTION_FETCH_DATABASE). Only a 404 from that call means it isn't shared.",
          claimIds: ["c-search-results", "c-page-access"],
        },
        {
          symptom: "The session says no Notion account is connected, though the dashboard shows it as Active.",
          cause:
            "The session's user id differs from the one entered at Connect Account, the session doesn't pass this auth config in authConfigs, or the dashboard-made auth config isn't enabled for Tool Router.",
          fix: "Create the session with the same user id and authConfigs { notion: '<ac_ id>' }. If it still can't find the account, set is_enabled_for_tool_router to true on the auth config, or pin connectedAccounts to the account's id.",
          claimIds: ["c-session-match"],
        },
      ],
      claimIds: ["c-page-access", "c-search-results", "c-session-match"],
    },

    // ---- customers ----
    {
      id: "composio-oauth-start",
      title: "Start a Notion OAuth auth config in Composio and copy its redirect URI",
      actor: "you",
      gate: "none",
      detail:
        "Get the redirect URI from your own auth config before you create the Notion connection. Composio's docs print two different callback URLs, so trust the form, not the docs.",
      substeps: [
        "In the Composio dashboard, go to Auth Configs, click Create Auth Config and select Notion.",
        "Set the authentication type to OAuth2 and turn on Use your own developer credentials.",
        "Copy the Redirect URI the form shows. Composio's Notion page prints https://backend.composio.dev/api/v1/auth-apps/add; its white-labeling guide says to use https://backend.composio.dev/api/v3/toolkits/auth/callback. Whichever you register in Notion, set oauth_redirect_uri in Composio to exactly the same value.",
        "Leave the tab open; you paste the client ID and secret here later.",
      ],
      links: [
        { label: "Composio auth configs", url: COMPOSIO_AUTH_CONFIGS },
        { label: "Composio: Using your own OAuth apps", url: COMPOSIO_WHITE_LABEL },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-effort" },
      ifBlocked: [
        {
          symptom: "Notion returns an invalid redirect_uri error after a user clicks Allow access.",
          cause:
            "The URI registered in Notion and oauth_redirect_uri in Composio differ (for example v1 in one place and v3 in the other).",
          fix: "Make the Notion connection's redirect URI and Composio's oauth_redirect_uri the same string, character for character.",
          claimIds: ["c-redirect-uri"],
        },
      ],
      claimIds: ["c-composio-auth"],
    },
    {
      id: "create-public",
      title: "Create a public connection (OAuth, Installable in: Any workspace)",
      actor: "you",
      gate: "none",
      detail:
        "A public connection is an OAuth app any Notion workspace can install. Two choices are permanent: the workspace you create it in, and Installable in. Get both right the first time.",
      substeps: [
        "Switch to the workspace that should own the connection before you start. It becomes the development workspace, can't be changed, and the connection only shows in the portal while you are in it.",
        "Open the Developer portal at app.notion.com/developers/connections. On the Developer connections tab, select New connection.",
        "Enter a connection name; your users see it when they approve access. Under Authentication method, choose OAuth.",
        "Add one redirect URI: the one you copied from your Composio auth config.",
        "Set Installable in to Any workspace. The other option, Or select 1 or more workspaces, can never be listed on the Marketplace.",
        "Select Create connection.",
      ],
      links: [
        { label: "Notion Developer portal", url: PORTAL },
        { label: "Notion: Create a public Notion integration", url: NOTION_PUBLIC },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort" },
      youMust: "Sign in to Notion and choose the workspace and installation scope.",
      ifBlocked: [
        {
          symptom:
            "Composio's steps (notion.so/profile/integrations, New integration, type Public, OAuth domains & URIs) don't match the screen.",
          cause: "Composio's Notion page predates Notion's Developer portal.",
          fix: "Follow Notion's flow: New connection, Authentication method: OAuth, redirect URI, Installable in: Any workspace.",
          claimIds: ["c-portal-moved"],
        },
        {
          symptom: "You created the connection in the wrong workspace or with Or select 1 or more workspaces.",
          cause: "The development workspace and the installation scope are fixed at creation.",
          fix: "Create a new connection from the right workspace with Any workspace, and point Composio at the new client ID and secret.",
          claimIds: ["c-fixed-at-creation"],
        },
        {
          symptom: "You can't find New connection, or Notion says you don't have permission.",
          cause:
            "Notion's internal-connection guide says only Workspace Owners can create a connection; the May 2026 release notes say any member can. Notion's Help Center describes a creation-permission setting for internal connections and tokens only, so what governs public connections is not documented.",
          fix: "Ask a Workspace Owner to create the connection and share it with you so you can help manage it.",
          claimIds: ["c-who-can-create", "c-share-public"],
        },
      ],
      claimIds: ["c-create-public", "c-fixed-at-creation", "c-one-redirect"],
    },
    {
      id: "capabilities-secret",
      title: "Set capabilities and copy the client ID and secret",
      actor: "you",
      gate: "none",
      detail:
        "Capabilities are Notion's version of scopes. Choose them before customers connect: changing them later makes every user re-authenticate.",
      substeps: [
        "Open the connection's Configuration tab.",
        "Choose capabilities: Read content, plus Update content and Insert content if the agent writes; comment capabilities only if it reads or posts comments; the lowest user-information level that works.",
        "Copy the OAuth client ID and OAuth client secret from the same tab. Keep the secret on your server or in your secret manager.",
      ],
      links: [
        { label: "Notion: Connection capabilities", url: NOTION_CAPABILITIES },
        { label: "Notion: Create a public Notion integration", url: `${NOTION_PUBLIC}#create-a-public-integration` },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-effort" },
      youMust: "Handle the client secret yourself.",
      claimIds: ["c-create-public", "c-capabilities"],
    },
    {
      id: "composio-oauth-finish",
      title: "Paste the credentials into Composio and create the auth config",
      actor: "you",
      gate: "none",
      detail: "Notion has no OAuth scopes, so the auth config needs only the client ID, the secret and a matching redirect URI.",
      substeps: [
        "Back in the Composio auth config form, paste the Client ID and Client Secret.",
        "Check that oauth_redirect_uri is exactly the redirect URI you registered in Notion.",
        "Leave scopes empty and click Create Notion Auth Config.",
        "Copy the auth config id (it starts with ac_) for your code.",
      ],
      links: [{ label: "Composio: Notion toolkit", url: COMPOSIO_NOTION }],
      effortMinutes: { min: 2, max: 5, claimId: "c-effort" },
      youMust: "Paste the client secret yourself.",
      claimIds: ["c-composio-auth"],
    },
    {
      id: "first-connect",
      title: "Connect once yourself and pick pages",
      actor: "you",
      gate: "none",
      detail:
        "Do the customer's flow once to prove it works. Notion needs no Marketplace submission or review before users authorize.",
      substeps: [
        "In the auth config, click Connect Account and sign in to Notion.",
        "Read the capabilities on the consent screen, pick a test page in the page picker and click Allow access.",
        "Confirm the connected account shows as Active in Composio.",
        "Run one search (NOTION_SEARCH_NOTION_PAGE, empty query) and check the test page comes back. A just-shared page can take a moment to appear in search, so if it is missing, retry shortly or fetch it by id with NOTION_RETRIEVE_PAGE before assuming it was not shared.",
      ],
      links: [{ label: "Notion: Authorization guide", url: NOTION_AUTH }],
      effortMinutes: { min: 3, max: 5, claimId: "c-effort" },
      youMust: "Sign in to Notion and approve the consent screen.",
      ifBlocked: [
        {
          symptom: "The token exchange fails with a redirect_uri error even though the URIs look the same.",
          cause:
            "Notion's token request must repeat redirect_uri when it was in the authorize URL (Notion marks it required there, so in practice always) or when more than one redirect URI is registered. A redirect_uri error at this stage means the value sent does not exactly match the URI registered in Notion.",
          fix: "Make the Notion connection's redirect URI and Composio's oauth_redirect_uri the same string, character for character (v1 vs v3 path, trailing slash, https). Keeping only one redirect URI registered is a precaution, not the cure.",
          claimIds: ["c-one-redirect", "c-redirect-uri"],
        },
      ],
      claimIds: ["c-page-access", "c-no-review", "c-search-results"],
    },
    {
      id: "wire-agent",
      title: "Send each customer through Composio's connect link",
      actor: "agent",
      gate: "none",
      detail:
        "Your app starts the OAuth flow per user with your auth config. Keep one Notion connection per user: every new authorization can issue a new token pair and break the older one.",
      agentCan:
        "Write the server code that starts the Composio connect flow, waits for ACTIVE and reuses existing connections.",
      agentPrompt:
        "In my app, add a 'Connect Notion' flow using @composio/core. Create a session for the signed-in user's stable database id with authConfigs { notion: '<my ac_ id>' }, call authorize for the notion toolkit with my callback URL, redirect the user, then wait for the connection to become ACTIVE. Before starting the flow, look up the user's existing ACTIVE Notion connected account and reuse it instead of creating a new one. Tell users they will pick which Notion pages to share on Notion's screen.",
      ifBlocked: [
        {
          symptom: "A customer sees a lock on your connection or can't install it.",
          cause:
            "Their workspace is on an Enterprise plan, and its owner restricts which connections members may install (for example, a policy that allows only approved connections) or has blocked yours.",
          fix: "Ask the customer's workspace owner to allow your connection under Settings > Connections > Manage workspace connections > Workspace connections. Request only the capabilities you need, so admins are more likely to approve it.",
          claimIds: ["c-enterprise-restrict", "c-capabilities"],
        },
      ],
      claimIds: ["c-token-pair", "c-enterprise-restrict"],
    },
  ],

  claims: [
    {
      id: "c-create-public",
      text:
        "Notion's public connection is created in the Developer portal: New connection, Authentication method OAuth, redirect URIs, Installable in Any workspace; capabilities and the OAuth client ID and secret are on the Configuration tab.",
      label: "official",
      sources: [
        {
          url: NOTION_PUBLIC,
          quote:
            "Enter a connection name. Under **Authentication method**, choose **OAuth**. Add your [redirect URIs](https://www.oauth.com/oauth2-servers/redirect-uris/), set **Installable in** to **Any workspace**, and select **Create connection**.",
          fetchedAt: READ,
        },
        {
          url: NOTION_PUBLIC,
          quote:
            "After creation, choose the connection’s [capabilities](https://developers.notion.com/reference/capabilities) on the **Configuration** tab. Then copy your **OAuth client ID** and **OAuth client secret** from the same tab.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-fixed-at-creation",
      text:
        "A Notion connection's development workspace and its installation scope are both fixed when you create it; to change either, you create a new connection.",
      label: "official",
      sources: [
        {
          url: NOTION_PUBLIC,
          quote: "Installation scope is set once, at creation time, and can’t be changed afterward.",
          fetchedAt: READ,
        },
        {
          url: NOTION_PUBLIC,
          quote:
            "It can’t be changed later, and the connection appears in the Developer portal only when you’re in that workspace. To use a different development workspace, switch workspaces in the sidebar before you select",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-create-internal",
      text:
        "An internal connection is created in the Developer portal with Authentication method API token; it belongs to the workspace you are in, and its API token is on the Configuration tab.",
      label: "official",
      sources: [
        {
          url: NOTION_INTERNAL,
          quote:
            "Enter a connection name. Under **Authentication method**, choose **API token**, then select **Create connection**.",
          fetchedAt: READ,
        },
        {
          url: NOTION_INTERNAL,
          quote:
            "The connection belongs to the workspace you’re in when you create it, and it can’t be moved to another workspace.",
          fetchedAt: READ,
        },
        {
          url: NOTION_INTERNAL,
          quote: "After creation, open the **Configuration** tab to copy your **API token**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-page-access",
      text:
        "A Notion connection only sees pages it is given: an internal connection starts with no page access, and a public connection's users choose pages in a page picker while authorizing.",
      label: "official",
      sources: [
        {
          url: NOTION_INTERNAL,
          quote:
            "A newly created connection has no page access by default. If you skip this step, any API request will return an error.",
          fetchedAt: READ,
        },
        {
          url: NOTION_PUBLIC,
          quote:
            "Public connections use the OAuth page picker, where users choose which pages to grant access to during the authorization flow.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-capabilities",
      text:
        "Capabilities (read, update and insert content, comments, user information) decide what a Notion connection can do; request the minimum, because users of a public connection must re-authenticate after capabilities change, and fewer capabilities make a workspace admin more likely to allow the install.",
      label: "official",
      sources: [
        {
          url: NOTION_CAPABILITIES,
          quote:
            "For public connections, users will need to re-authenticate with a connection if the capabilities are changed in the time since the user last authenticated with the connection.",
          fetchedAt: READ,
        },
        {
          url: NOTION_CAPABILITIES,
          quote:
            "In general, you want to request minimum capabilities that your connection needs in order to function. The fewer capabilities you request, the more likely a workspace admin will be able to install your connection.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-no-review",
      text:
        "Users can authorize a public connection as soon as its client credentials and redirect URI are set; no Marketplace submission or review is needed.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote:
            "You can start authorization as soon as you configure the integration’s client credentials and redirect URI; Marketplace submission or review is not required.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-one-redirect",
      text:
        "Notion marks redirect_uri as required in the authorize URL, and its token request must repeat redirect_uri when it was in the authorize URL or when the connection has more than one redirect URI; otherwise it is not allowed.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote: "`redirect_uri` | The URL where the user should return after granting access. | ✅",
          fetchedAt: READ,
        },
        {
          url: NOTION_AUTH,
          quote:
            "If the redirect URI was supplied as a query param in the Authorization URL, this field is required. If there are more than one redirect URIs included in your connection settings, this field is required. Otherwise, it is not allowed.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-token-pair",
      text:
        "Every successful authorization, including a repeat by the same user, can return a new token pair; Composio warns this can invalidate the older refresh token, so keep one connection per user.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote:
            "Store the token pair from each successful authorization response. This includes re-authorization of the same connection, where Notion may return a new `access_token` and `refresh_token`.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "If the same user connects to the same Notion app again, whether it is Composio-managed or custom, Notion can issue a new token pair and invalidate the older `refresh_token`.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "To avoid this, keep one active Notion connection per real user for a given Notion app, reuse that existing connection in your product, and avoid asking users to reconnect repeatedly.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-auth",
      text:
        "Composio's NOTION toolkit supports OAuth2, with a Composio-managed app, and API keys from internal connections only; Notion has no OAuth scopes, so the auth config's scopes stay empty.",
      label: "official",
      sources: [
        { url: COMPOSIO_NOTION, quote: "**Auth:** OAUTH2, API_KEY", fetchedAt: READ },
        { url: COMPOSIO_NOTION, quote: "**Composio-managed OAuth available?** Yes", fetchedAt: READ },
        {
          url: COMPOSIO_NOTION,
          quote: "API keys only work with internal integrations; public integrations must use OAuth.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "No. Notion controls access by granting integrations access to specific pages and databases, not through scopes. You don't need to pass scopes when creating an auth config.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "Paste the **Client ID** and **Client Secret** and click **Create Notion Auth Config**. Leave scopes empty.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-why-own-app",
      text:
        "Composio recommends your own Notion app for production: it puts your name and logo on the consent screen and keeps your users' tokens isolated to your product.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_NOTION,
          quote:
            "Use your own Notion integration when you want your own name and logo on the consent screen and in Notion's activity, or to keep your users' tokens isolated to your product.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "For production Notion integrations, we strongly recommend using your own Notion app so your users' tokens are isolated to your product.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-managed-rate-limits",
      text:
        "Composio's general advice, written for all toolkits rather than for Notion, says its managed OAuth app is shared with other Composio customers, so you may hit shared provider rate limits as usage grows.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "A Composio-managed app works in production. Its OAuth app is shared with other Composio customers, so you may run into shared provider rate limits as your usage grows.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-request-limits",
      text:
        "Notion gives each connection a request budget per 60-second window set by the workspace's plan (600 per minute on Business and Enterprise, 180 on other plans), plus a separate limit shared by all of a workspace's connections; a 429's rate_limit_reason says which one was hit.",
      label: "official",
      sources: [
        {
          url: NOTION_REQUEST_LIMITS,
          quote: "Each connection has a fixed budget of requests per 60-second window, based on the workspace’s plan:",
          fetchedAt: READ,
        },
        {
          url: NOTION_REQUEST_LIMITS,
          quote:
            "| Business and Enterprise | 600 requests per minute (an average of 10 per second) |\n| All other plans | 180 requests per minute (an average of 3 per second) |",
          fetchedAt: READ,
        },
        {
          url: NOTION_REQUEST_LIMITS,
          quote:
            "A separate limit is shared across all of the workspace’s connections and scaled to the workspace’s plan. Because it’s shared, requests can be rate limited even when each individual connection is within its per-connection limit.",
          fetchedAt: READ,
        },
        {
          url: NOTION_REQUEST_LIMITS,
          quote: "`public_api_space_request_rate_limit` | The workspace’s shared budget is used up. Wait for `Retry-After`.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-switch-reconnect",
      text: "Moving a toolkit from Composio's managed app to your own app means every existing user reconnects once.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "Managed connections keep working until you move them, and users reconnect once when you do, so an earlier move means fewer people to reconnect.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-portal-moved",
      text:
        "Composio's Notion steps still send you to notion.so/profile/integrations (New integration, type Public or Internal), while Notion's own guides use the Developer portal at app.notion.com/developers/connections, launched in May 2026 and since August 2026 also a Developer section in the workspace sidebar.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_NOTION,
          quote:
            "Go to [Notion integrations](https://www.notion.so/profile/integrations) and click **New integration**.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote: "Set the integration type to **Public**. Composio's OAuth flow requires a public integration.",
          fetchedAt: READ,
        },
        {
          url: NOTION_PUBLIC,
          quote: "Navigate to the [Developer portal](https://app.notion.com/developers/connections).",
          fetchedAt: READ,
        },
        {
          url: NOTION_CHANGELOG,
          quote:
            "The new [Developer portal](https://www.notion.so/developers) is now available as a single place to manage developer tools for Notion, including connections, Workers, and personal access tokens.",
          fetchedAt: READ,
        },
        {
          url: NOTION_RELEASE_AUG,
          quote:
            "Manage your Workers, connections, and personal access tokens from the new **Developer** section of your Notion workspace.",
          fetchedAt: READ,
        },
        {
          url: NOTION_RELEASE_AUG,
          quote: "Get started from `Settings` → `Developer` → `Enable developer features`.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-who-can-create",
      text:
        "Notion's internal-connection guide says you must be a Workspace Owner to create a connection, while Notion's May 2026 release notes say any member can build connections. Notion's Help Center explains the gap: on Business and Enterprise plans a Workspace Owner chooses who can create internal connections and tokens (Any member, Workspace owners only, or owners and selected groups), and the same setting controls who can be added as a connection owner.",
      label: "docs-disagree",
      sources: [
        {
          url: NOTION_INTERNAL,
          quote:
            "You must be a [Workspace Owner](https://www.notion.com/help/add-members-admins-guests-and-groups) to create a connection.",
          fetchedAt: READ,
        },
        {
          url: NOTION_RELEASE_MAY,
          quote: "Any member can build connections (not just Workspace Owners).",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_ENTERPRISE,
          quote:
            "Business and Enterprise workspace owners can control who can create internal connections, personal access tokens and custom MCP servers. Go to `Settings` → `Connections` → `Manage workspace connections` and choose the relevant creation permission.",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_ENTERPRISE,
          quote:
            "Depending on the setting, owners can choose all members, workspace owners only, or workspace owners and selected groups. For internal connections and tokens, the setting also controls who can be added as an owner of a connection.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-share-public",
      text:
        "Workspace owners don't manage a public connection by default; to let teammates help manage it, the connection is shared with them.",
      label: "official",
      sources: [
        {
          url: NOTION_PUBLIC,
          quote:
            "Workspace owners don’t manage a public integration by default. To let teammates help manage it, [share the connection](https://developers.notion.com/guides/connections-and-tokens/share-a-connection).",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-enterprise-restrict",
      text:
        "On Enterprise plans, a workspace owner can restrict which connections members may install, set a workspace access policy, and allow or block connections in the workspace connections list (Settings > Connections > Manage workspace connections > Workspace connections); a blocked connection shows a lock. Business workspaces can't restrict access this way.",
      label: "official",
      sources: [
        {
          url: NOTION_HELP_CONNECTIONS,
          quote:
            "On Enterprise plans, workspace owners can restrict which connections members are allowed to install. If a connection you're looking for isn't available, contact your workspace owner.",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_CONNECTIONS,
          quote: "If your workspace owner blocks a connection, you'll see a lock and won't be able to use it.",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_ENTERPRISE,
          quote:
            "Enterprise owners can set a workspace access policy and allow or block supported connections. Business workspaces cannot restrict connection access through these controls.",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_ENTERPRISE,
          quote:
            "For someone in your workspace to install a connection, both have to allow it. Your workspace has to be on the developer's list, and your approval settings have to allow the connection.",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_ENTERPRISE,
          quote:
            "Go to `Settings` → `Connections` → `Manage workspace connections` → `Workspace connections`.",
          fetchedAt: READ,
        },
        {
          url: NOTION_HELP_ENTERPRISE,
          quote:
            "For supported connections, owners can allow or block a third party app or an individual connection type within an app in the workspace connections list.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-search-results",
      text:
        "Composio's NOTION_SEARCH_NOTION_PAGE returns pages unless you filter for databases, returns 25 items per call by default (up to 100, with a cursor for more), and can miss recently shared items because Notion's search indexing lags; a page that isn't shared returns a 404.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_NOTION,
          quote:
            "Search Notion pages and databases by title, with an object-type filter that defaults to pages. Search indexing can lag and results may be incomplete",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "The number of items to include in the response. Must be an integer between 1 and 100, inclusive. Defaults to 25.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote:
            "Note: Notion's search has known limitations - indexing is not immediate and recently shared items may not appear.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote: "An opaque cursor value from a previous response's `next_cursor` field.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_NOTION,
          quote: "The page must be shared with your integration, otherwise you'll receive a 404 error.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-session-match",
      text:
        "A Composio session uses your own auth config only when you pass its id in authConfigs, and only finds connected accounts made under the same user_id; dashboard connections are the most common mismatch, and an auth config made in the dashboard needs is_enabled_for_tool_router for sessions to match its accounts by user_id.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "Creating the auth config isn't enough on its own. A session uses your config only when you pass its ID to `authConfigs`, keyed by toolkit. Toolkits you leave out keep using Composio managed auth.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SESSION_ACCOUNT,
          quote:
            "If the `user_id` isn't the one your session uses, the session won't find the account. This happens most often with accounts connected outside your app, such as from the dashboard or a developer tool.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SESSION_ACCOUNT,
          quote:
            "If you created the auth config yourself, in the dashboard or the API, set `is_enabled_for_tool_router` to `true` so sessions can match its accounts by `user_id`.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_SESSION_ACCOUNT,
          quote:
            "If the session passes `connectedAccounts` for the toolkit, it uses exactly that account and never falls back to another one.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-security-review",
      text:
        "Notion requires a security review before a public connection is listed on the Marketplace. The listing page says the Notion team reviews every submission and replies by email within 5–10 business days, but does not say whether that includes the security review or how long the security review takes.",
      label: "official",
      sources: [
        {
          url: NOTION_PUBLIC,
          quote:
            "Public connections must undergo a Notion security review before being [listed on the Marketplace](https://developers.notion.com/guides/connections-and-tokens/public-integrations/marketplace-listing). You can create and use a public connection without listing it.",
          fetchedAt: READ,
        },
        {
          url: NOTION_MARKETPLACE,
          quote: "The Notion team reviews every listing submission.",
          fetchedAt: READ,
        },
        {
          url: NOTION_MARKETPLACE,
          quote: "After submission, expect to hear back from our team within 5-10 business days via email.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-redirect-uri",
      text:
        "Composio's Notion page tells you to register the v1 callback /api/v1/auth-apps/add, while its white-labeling guide says to register the v3 callback /api/v3/toolkits/auth/callback and set the same value as oauth_redirect_uri; the dashboard form shows the URI to use.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_NOTION,
          quote:
            "add the redirect URI `https://backend.composio.dev/api/v1/auth-apps/add`. Use it exactly as shown: HTTPS, no trailing slash, no fragments or wildcards. It must exactly match the `oauth_redirect_uri` field in your Composio auth config.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_WHITE_LABEL,
          quote:
            "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_WHITE_LABEL,
          quote:
            "Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`; don't rely on a default that differs from your provider registration.",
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
      id: "c-oauth-authorize",
      text:
        "Notion's authorization URL is https://api.notion.com/v1/oauth/authorize with client_id, redirect_uri, response_type=code and owner=user (all required) plus an optional state; the connection's Configuration tab also shows the ready-made URL. Notion's docs list no scope parameter.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote:
            "The URL begins with `https://api.notion.com/v1/oauth/authorize` and has the following parameters:",
          fetchedAt: READ,
        },
        { url: NOTION_AUTH, quote: "`response_type` | Always use `code`. | ✅", fetchedAt: READ },
        { url: NOTION_AUTH, quote: "`owner` | Always use `user`. | ✅", fetchedAt: READ },
        {
          url: NOTION_AUTH,
          quote: "The Configuration tab provides the authorization URL for your OAuth integration",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-oauth-token",
      text:
        "The code is exchanged with a POST to https://api.notion.com/v1/oauth/token, authorized with HTTP Basic auth (client ID and secret, base64-encoded) and a JSON body of grant_type=authorization_code, code and redirect_uri.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote:
            "send the `code` as part of a `POST` request to Notion’s token endpoint: [https://api.notion.com/v1/oauth/token](https://api.notion.com/v1/oauth/token).",
          fetchedAt: READ,
        },
        {
          url: NOTION_AUTH,
          quote:
            "The request is authorized using HTTP Basic Authentication. The credential is a colon-delimited combination of the connection’s `CLIENT_ID` and `CLIENT_SECRET`, like so:",
          fetchedAt: READ,
        },
        {
          url: NOTION_AUTH,
          quote: "The body of the request contains the following JSON-encoded fields:",
          fetchedAt: READ,
        },
        {
          url: NOTION_CREATE_TOKEN,
          quote: "Creates an access token that a third-party service can use to authenticate with Notion.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-oauth-refresh",
      text:
        "Notion issues a refresh token with every authorization. Refreshing is a POST to the same token endpoint with grant_type=refresh_token, and it returns a new access token and a new refresh token, so store both each time.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote:
            "Notion responds to the request with an `access_token`, `refresh_token`, and additional information.",
          fetchedAt: READ,
        },
        {
          url: NOTION_AUTH,
          quote: "Refreshing an access token will generate a new access token and a new refresh token.",
          fetchedAt: READ,
        },
        {
          url: NOTION_AUTH,
          quote: "`\"grant_type\"` | `string` | Always use `\"refresh_token\"`.",
          fetchedAt: READ,
        },
        {
          url: NOTION_REFRESH_TOKEN,
          quote: "Refreshes an access token, generating a new access token and new refresh token",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-oauth-response",
      text:
        "Besides the tokens, Notion's token response carries bot_id, which identifies the authorization, and workspace_id, the workspace it took place in; store them with the tokens.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote: "`\"bot_id\"` | `string` | An identifier for this authorization. | ✅",
          fetchedAt: READ,
        },
        {
          url: NOTION_AUTH,
          quote:
            "`\"workspace_id\"` | `string` | The ID of the workspace where this authorization took place. | ✅",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-notion-version",
      text:
        "Every Notion REST API request must carry a Notion-Version header (Notion's own examples use 2026-12-01); the token endpoint's reference examples send it too.",
      label: "official",
      sources: [
        {
          url: NOTION_VERSIONING,
          quote: "Set the version by including a `Notion-Version` header. Setting this header is **required**.",
          fetchedAt: READ,
        },
        {
          url: NOTION_VERSIONING,
          quote: "The `Notion-Version` header must be included in all REST API requests.",
          fetchedAt: READ,
        },
        { url: NOTION_VERSIONING, quote: '-H "Notion-Version: 2026-12-01"', fetchedAt: READ },
        {
          url: NOTION_CREATE_TOKEN,
          quote: "--header 'Notion-Version: <notion-version>'",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-first-call",
      text:
        "GET https://api.notion.com/v1/users/me returns the bot user tied to the token in the Authorization header: a cheap read-only check that a new token works.",
      label: "official",
      sources: [
        {
          url: NOTION_GET_SELF,
          quote:
            "Retrieves the [User](https://developers.notion.com/reference/user) associated with the token provided in the authorization header.",
          fetchedAt: READ,
        },
        { url: NOTION_GET_SELF, quote: "--url https://api.notion.com/v1/users/me", fetchedAt: READ },
      ],
    },
    {
      id: "c-internal-static-token",
      text:
        "Internal connections use a static API token and no OAuth flow; only OAuth (public or scoped) integrations go through authorize and token exchange.",
      label: "official",
      sources: [
        {
          url: NOTION_AUTH,
          quote:
            "[Internal connections](https://developers.notion.com/guides/connections-and-tokens/internal-connections) use a static credential called an internal connection API token",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-effort",
      text:
        "Each setup step on these paths takes a few minutes of hands-on time: a short form in Notion's Developer portal or in Composio's dashboard.",
      label: "estimate",
      estimateReason:
        "Notion's guides list only a few fields per form (name, authentication method, redirect URI, installation scope, capabilities) and Composio's form needs two pasted values. The ranges add time for a first-timer finding menus that moved in 2026 and for sharing more than a handful of pages. Not timed by hand.",
    },
  ],

  docs: [
    {
      url: NOTION_PUBLIC,
      title: "Create a public Notion integration",
      publisher: "Notion",
      summary:
        "How to create a public (OAuth, Any workspace) connection in the Developer portal; read it before you create the connection, because two settings are permanent.",
    },
    {
      url: NOTION_INTERNAL,
      title: "Create an internal Notion connection",
      publisher: "Notion",
      summary: "How to create an internal connection for one workspace, copy its API token and share pages with it.",
    },
    {
      url: NOTION_AUTH,
      title: "Notion API authorization",
      publisher: "Notion",
      summary:
        "The full OAuth flow for public connections, including the redirect_uri rules for the token request and how to store tokens.",
    },
    {
      url: NOTION_CAPABILITIES,
      title: "Connection capabilities",
      publisher: "Notion",
      summary:
        "What each capability allows; Notion's equivalent of OAuth scopes. Open it when choosing what your agent may do.",
    },
    {
      url: COMPOSIO_NOTION,
      title: "Notion toolkit",
      publisher: "Composio",
      summary:
        "Composio's auth options for Notion (managed OAuth, your own OAuth app, API key), the redirect URI it prints and the reasons a connection expires.",
    },
    {
      url: COMPOSIO_MANAGED_VS_CUSTOM,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary: "Trade-offs between Composio's managed OAuth apps and your own, and what switching costs your users.",
    },
    {
      url: COMPOSIO_SESSION_ACCOUNT,
      title: "When a session can't find a connected account",
      publisher: "Composio",
      summary:
        "Why a session misses an account the dashboard shows as Active (user id, authConfigs, the Tool Router flag) and how to fix it; open it if your test search finds no Notion account.",
    },
    {
      url: NOTION_HELP_CONNECTIONS,
      title: "Add & manage connections",
      publisher: "Notion",
      summary:
        "Notion Help Center page on how members install connections and how Enterprise workspace owners restrict them; open it when a customer sees a lock on your connection.",
    },
    {
      url: NOTION_HELP_ENTERPRISE,
      title: "Enterprise connection settings",
      publisher: "Notion",
      summary:
        "How workspace owners set an access policy, allow or block connections, and choose who can create internal connections and tokens; open it when you or a customer is blocked by a workspace setting.",
    },
    {
      url: NOTION_REQUEST_LIMITS,
      title: "Request limits",
      publisher: "Notion",
      summary:
        "Notion's per-connection and per-workspace rate limits, both set by the workspace's plan, and what each 429 rate_limit_reason means.",
    },
    {
      url: NOTION_CREATE_TOKEN,
      title: "Create a token",
      publisher: "Notion",
      summary:
        "API reference for POST /v1/oauth/token with grant_type authorization_code: the Basic auth header, JSON body and response fields; open it when you write the code exchange.",
    },
    {
      url: NOTION_REFRESH_TOKEN,
      title: "Refresh a token",
      publisher: "Notion",
      summary: "API reference for refreshing an access token on the same endpoint; each refresh returns a new refresh token too.",
    },
    {
      url: NOTION_GET_SELF,
      title: "Retrieve your token's bot user",
      publisher: "Notion",
      summary: "GET /v1/users/me: the cheapest call to prove a new token works.",
    },
    {
      url: NOTION_VERSIONING,
      title: "Versioning",
      publisher: "Notion",
      summary:
        "Why every request needs a Notion-Version header and what changes between versions; open it if a call fails with a missing-version error.",
    },
  ],

  videos: [
    {
      youtubeId: "Hk7Vk_v4yfo",
      title: "Create Your First Notion Integration for the API",
      channel: "Brian Morrison",
      official: false,
      note:
        "Independent creator, January 2022, about 7 minutes. Per its description it creates a first Notion integration and queries a database to test it, which matches the own-workspace path. Recorded before the May 2026 Developer portal: today you choose New connection > API token in the portal, and 'integration' is now called 'connection'.",
      checkedOn: READ,
    },
    {
      youtubeId: "st5tG1XqZbk",
      title: "Integrating Notion API (OAuth) With NextJs Applications (Ep. 86)",
      channel: "Level Up With Conrad",
      official: false,
      note:
        "Independent creator, May 2022, about 22 minutes. Per its description it adds Notion OAuth to a Next.js app so users can connect their own Notion databases, the customer side of the flow. Composio now does the code exchange for you, and creating the app moved to the Developer portal (New connection > OAuth > Installable in) in May 2026.",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://api.notion.com/v1/oauth/authorize",
    tokenUrl: "https://api.notion.com/v1/oauth/token",
    extraAuthorizeParams: { owner: "user" },
    headers: { "Notion-Version": "2026-12-01" },
    clientAuth: "basic",
    tokenRequest: "json",
    refresh: "yes",
    pkce: "unknown",
    firstCall: {
      method: "GET",
      url: "https://api.notion.com/v1/users/me",
      what: "the bot user tied to the token (a Notion User object)",
    },
    notes: [
      "Notion has no OAuth scopes: what the token can do is set by the capabilities on the connection's Configuration tab, and which pages it sees is chosen by the user in the page picker. Send no scope parameter.",
      "Add the header Notion-Version: 2026-12-01 to every request, next to Authorization: the users/me call and the token and refresh requests too. Notion requires it on all REST requests, and its token-endpoint examples send it. Check the code below for it before you run it.",
      "Every refresh returns a new refresh token as well as a new access token. Save both each time, or the next refresh uses a stale token.",
      "Notion's docs give no access-token lifetime, and the token response documents no expires_in. Our advice, not Notion's: refresh when a call returns 401 rather than on a timer.",
      "Store bot_id and workspace_id from the token response with the tokens; a user who reconnects can get a new token pair.",
      "Internal connections skip this flow entirely: use the connection's API token as the Bearer token.",
    ],
    claimIds: [
      "c-oauth-authorize",
      "c-oauth-token",
      "c-oauth-refresh",
      "c-oauth-response",
      "c-notion-version",
      "c-first-call",
      "c-internal-static-token",
      "c-token-pair",
      "c-capabilities",
      "c-page-access",
      "c-composio-auth",
    ],
  },

  composio: {
    toolkitSlug: "NOTION",
    toolkitDocsUrl: COMPOSIO_NOTION,
    authSchemes: ["OAUTH2", "API_KEY"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: [
      "Client ID",
      "Client Secret",
      "oauth_redirect_uri (the exact URI you registered in Notion)",
      "Scopes: leave empty",
    ],
    note:
      "The Notion toolkit page prints only the v1 callback; Composio's white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback instead. Copy the Redirect URI your own auth config shows, register exactly that one in Notion, and set oauth_redirect_uri to the same value. For the API key scheme, paste an internal connection's API token.",
    claimIds: ["c-composio-auth", "c-redirect-uri"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "You started on Composio's managed app for a demo and now want your own name and logo on Notion's consent screen and in page activity.",
      "You want your users' tokens isolated to your product, as Composio recommends for production.",
    ],
    switchCost: [
      "Every user who connected through Composio's managed app must connect again through the new app and pick their pages again.",
      "Choose capabilities before users connect: changing them later also makes every user re-authenticate.",
    ],
    claimIds: ["c-why-own-app", "c-switch-reconnect", "c-capabilities", "c-page-access"],
  },

  guidance: [
    {
      title: "Managed app or your own?",
      items: [
        "Composio's managed Notion app needs no setup, which is fine for a demo.",
        "Your own connection shows your name on the consent screen and keeps your users' tokens apart from other Composio customers.",
        "Notion has no review on the path to launch, so there is little reason to wait: start on your own app and skip the reconnect later.",
        "On Enterprise plans a customer's workspace owner can block any connection, Composio's managed app included, so this doesn't change which app you pick. It may mean a customer has to ask their owner to allow yours.",
      ],
      claimIds: ["c-why-own-app", "c-composio-auth", "c-no-review", "c-switch-reconnect", "c-enterprise-restrict"],
    },
    {
      title: "Keep one Notion connection per user",
      items: [
        "Every successful authorization, even a repeat by the same user, can return a new token pair and break the older connection's refresh.",
        "Before sending a user to Connect, look up their existing ACTIVE Notion account in Composio and reuse it.",
        "Use a stable user id from your database, so a user's connection is always found again.",
      ],
      claimIds: ["c-token-pair"],
    },
    {
      title: "Optional, later: list on the Notion Marketplace",
      items: [
        "You don't need a listing to launch: a public connection works for any workspace through OAuth without review.",
        "Only connections created with Installable in: Any workspace can be listed, and that setting can't be changed later.",
        "Notion says it replies to a listing submission by email within 5–10 business days. Listing also needs a Notion security review, and no Notion page says how long that takes or whether the 5–10 days include it, so ask Notion before you plan around a date.",
      ],
      claimIds: ["c-no-review", "c-fixed-at-creation", "c-security-review"],
    },
  ],

  gotchas: [
    {
      title: "Composio's Notion steps point to the old integrations page",
      detail:
        "Composio says to open notion.so/profile/integrations, click New integration and set the type to Public (or Internal), then add the redirect URI under OAuth domains & URIs. Notion's own guides now use the Developer portal at app.notion.com/developers/connections, launched in May 2026: Developer connections > New connection > Authentication method (OAuth or API token) > Installable in. Since August 2026 the portal is also the Developer section of the workspace sidebar. Same idea, new names: an integration is now a connection.",
      claimIds: ["c-portal-moved", "c-create-public", "c-create-internal"],
    },
    {
      title: "The workspace and Installable in are permanent",
      detail:
        "The workspace you are in when you click New connection becomes the development workspace and can't be changed; Installable in can't be changed either. Pick the right workspace and Any workspace up front, or you will rebuild the connection and swap the client ID and secret in Composio.",
      claimIds: ["c-fixed-at-creation"],
    },
    {
      title: "Who can create a connection depends on a workspace setting",
      detail:
        "The internal-connection guide says you must be a Workspace Owner; the May 2026 release notes say any member can build connections. Notion's Help Center explains the gap: on Business and Enterprise plans, a Workspace Owner chooses who can create internal connections and tokens under Settings > Connections > Manage workspace connections (Any member, Workspace owners only, or owners and selected groups), and that setting also decides who can be added as a connection owner. If the portal blocks you, ask an owner to change the setting or to create the connection for you.",
      claimIds: ["c-who-can-create"],
    },
    {
      title: "Listing needs a security review; Notion gives no timeline for it",
      detail:
        "The public-integration guide says public connections must pass a Notion security review before being listed on the Marketplace. The Marketplace listing page says the Notion team reviews every submission and replies within 5–10 business days, but doesn't say whether that includes the security review. Neither affects launch: an unlisted public connection works without review.",
      claimIds: ["c-security-review", "c-no-review"],
    },
    {
      title: "Composio's docs show two redirect URIs; register only one",
      detail:
        "The Notion toolkit page prints https://backend.composio.dev/api/v1/auth-apps/add; the white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and set oauth_redirect_uri to match. Copy the URI from your own auth config and set oauth_redirect_uri to the same value. Register only the one URI your auth config shows, so the value Composio sends always matches; whether Composio works with two registered URIs has not been tested.",
      claimIds: ["c-redirect-uri", "c-one-redirect"],
    },
    {
      title: "Your own app doesn't lift Notion's rate limits",
      detail:
        "Composio's general advice says a managed app can hit shared provider rate limits, but Notion sets limits per workspace: each connection gets a budget per 60-second window based on the workspace's plan (600 per minute on Business and Enterprise, 180 on other plans), and a separate limit is shared by all of the workspace's connections. Moving off Composio's managed app neither raises the per-connection budget nor gets around the workspace limit (rate_limit_reason public_api_space_request_rate_limit). On a 429, read rate_limit_reason and wait for Retry-After.",
      claimIds: ["c-managed-rate-limits", "c-request-limits"],
    },
  ],

  couldNotVerify: [
    "Whether Composio's link, notion.so/profile/integrations, still opens a working create flow for a signed-in user. Logged out, it only redirects to notion.com/profile/integrations.",
    "Whether the Developer portal asks for a privacy policy, terms of use, website or support email when you create a public connection. No current Notion page mentions these fields.",
    "Which capabilities Composio's managed Notion app requests. Composio does not publish them.",
    "How long Notion public-connection access and refresh tokens last. Notion's authorization guide does not say, and the token response it documents has no expires_in field.",
    "Whether Notion's REST OAuth flow accepts PKCE (code_challenge). Its authorization guide and token reference list no PKCE parameters, so the generated code leaves PKCE out.",
    "Whether Notion caps installs or shows an unverified-app warning for an unlisted public connection. No Notion page fetched says either way.",
    "Which redirect URI (v1 or v3) the Composio dashboard puts in a new Notion auth config, and whether both work.",
    "How long Notion's security review for Marketplace listing takes, and whether the 5–10 business-day listing reply includes it.",
    "Who can create a public connection when a workspace restricts creation: Notion's Help Center setting names only internal connections, personal access tokens and custom MCP servers.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
