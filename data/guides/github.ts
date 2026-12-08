import type { GuideInput } from "../../lib/guide-schema";

/**
 * GitHub: the easy baseline. No GitHub review on either path; the traps are the
 * 8-hour expiring tokens that new OAuth apps get by default (Composio's steps
 * don't mention them) and Composio's two different callback URLs.
 * Built from official pages read on 2026-12-06. OAuth app path set up by hand on 2026-12-07
 * (evidence/setup-agent-github-2026-12-07.md); the GitHub App path is not tested.
 */

const READ = "2026-12-06";

const COMPOSIO_GITHUB = "https://docs.composio.dev/toolkits/github.md";
const COMPOSIO_MANAGED_VS_CUSTOM = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const COMPOSIO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const GH_CHANGELOG =
  "https://blog.github.com/changelog/2026-08-14-multiple-redirect-uris-and-token-refresh-for-oauth-apps/";
const GH_CREATE_OAUTH = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app";
const GH_DIFFERENCES =
  "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps";
const GH_APP_PUBLIC =
  "https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/making-a-github-app-public-or-private";
const GH_REGISTER_APP =
  "https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/registering-a-github-app";
const GH_SETUP_URL = "https://docs.github.com/en/apps/creating-github-apps/registering-a-github-app/about-the-setup-url";
const GH_SHARE_APP = "https://docs.github.com/en/apps/sharing-github-apps/sharing-your-github-app";
const GH_ORG_RESTRICT =
  "https://docs.github.com/en/organizations/managing-oauth-access-to-your-organizations-data/about-oauth-app-access-restrictions";
const GH_SCOPES = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps";
const GH_AUTHORIZING = "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps";
const GH_TOKEN_ERRORS =
  "https://docs.github.com/en/apps/oauth-apps/maintaining-oauth-apps/troubleshooting-oauth-app-access-token-request-errors";
const GH_APP_USER_TOKEN =
  "https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-user-access-token-for-a-github-app";
const GH_APP_LOGIN_TUTORIAL =
  "https://docs.github.com/en/apps/creating-github-apps/writing-code-for-a-github-app/building-a-login-with-github-button-with-a-github-app";
const GH_REST_USERS = "https://docs.github.com/en/rest/users/users";

const guide = {
  id: "github",
  kind: "library",
  status: "tested",
  app: {
    name: "GitHub",
    provider: "GitHub",
    homepage: "https://github.com",
    developerPortal: "https://github.com/settings/developers",
    docsHome: "https://docs.github.com/en/apps",
  },
  oneLiner:
    "Easy: GitHub reviews neither OAuth apps nor GitHub Apps, but customer organizations restrict OAuth apps by default and need an owner to approve yours. The traps are the 8-hour expiring tokens new OAuth apps get by default and Composio's two different callback URLs.",
  lastChecked: READ,

  useCases: [
    {
      id: "act-as-user",
      label: "Act as each user on their GitHub repositories",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "A GitHub OAuth app. Each user signs in once, and the agent can do whatever the granted scopes allow in every repository that user can reach. Calls count against that user's own 5,000 requests per hour. GitHub does not review the app, but new GitHub organizations restrict OAuth apps by default, so most customer organizations need an owner to approve your app (or Composio's managed app) before the agent can reach their private repositories. The user's personal repositories work at once.",
      scopes: [
        {
          name: "repo",
          purpose:
            "Full access to every public and private repository the user can reach: code, commit statuses, collaborators, invitations, deployment statuses and webhooks. It can also manage organization-owned projects, invitations, team memberships and webhooks.",
          claimIds: ["c-gh-scope-repo", "c-composio-scopes"],
        },
        {
          name: "user",
          purpose:
            "Read and write the user's profile; includes user:email (read their email addresses) and user:follow (follow or unfollow users). In Composio's default set. A token with no scope can already read public profile info, so use read:user or user:email instead unless a tool edits the profile or follows people.",
          claimIds: ["c-gh-scope-user", "c-composio-scopes"],
        },
      ],
      managedCovers: {
        value: "yes",
        note:
          "Composio's GitHub toolkit has its own managed OAuth app, and its default scope set includes repo. On it, users see Composio's name on GitHub's consent screen, and because new organizations restrict OAuth apps by default, most customer organizations must approve Composio's app instead of yours.",
        claimIds: ["c-composio-managed", "c-composio-scopes", "c-gh-org-restrict-default"],
      },
      stepIds: ["start-auth-config", "create-oauth-app", "finish-auth-config", "connect-test-user"],
      keywords: [
        "act as the user",
        "open pull requests",
        "review pull requests",
        "comment on PRs",
        "create issues",
        "triage issues",
        "commit files",
        "read private repos",
        "sign in with github",
        "github oauth app",
      ],
    },
    {
      id: "bot-on-selected-repos",
      label: "Work only in the repositories each customer picks (GitHub App)",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "A GitHub App that customers install on the repositories they choose, with a permission level per resource instead of broad scopes. It takes more setup than an OAuth app, and Composio leaves the install step to you. Composio takes only the app's client ID and secret, so expect the agent to act as the user inside those repositories, not as a bot account.",
      scopes: [
        // GitHub Apps take no OAuth scopes: these are repository permissions set on the app's settings page.
        // The names carry a space on purpose, so the generated code leaves them out of the scope parameter.
        {
          name: "Contents (repository permission)",
          tier: "Read & write",
          purpose: "Read files and push commits or branches in the selected repositories.",
          claimIds: ["c-gh-app-tokens", "c-composio-github-app", "c-gh-app-no-scopes"],
        },
        {
          name: "Pull requests (repository permission)",
          tier: "Read & write",
          purpose: "Open, comment on and update pull requests.",
          claimIds: ["c-gh-app-tokens", "c-composio-github-app", "c-gh-app-no-scopes"],
        },
        {
          name: "Issues (repository permission)",
          tier: "Read & write",
          purpose: "Create, label and comment on issues.",
          claimIds: ["c-gh-app-tokens", "c-composio-github-app", "c-gh-app-no-scopes"],
        },
      ],
      managedCovers: {
        value: "no",
        note:
          "Composio's managed GitHub app is an OAuth app with broad scopes. A GitHub App limited to the repositories each customer picks is bring-your-own only.",
        claimIds: ["c-composio-github-app", "c-composio-managed"],
      },
      stepIds: [
        "start-auth-config",
        "register-github-app",
        "finish-auth-config",
        "share-install-link",
        "connect-test-user",
      ],
      keywords: [
        "github app",
        "selected repositories",
        "only some repos",
        "fine-grained permissions",
        "least privilege",
        "install on organization",
        "bot",
        "pr review bot",
        "installation token",
        "per-repo access",
      ],
    },
  ],
  defaultUseCase: "act-as-user",

  steps: [
    {
      id: "start-auth-config",
      title: "Start a GitHub auth config in Composio and copy its redirect URI",
      actor: "you",
      gate: "none",
      detail:
        "Open a new GitHub auth config with your own credentials turned on and copy the redirect URI the form shows. Composio's pages print two different callback URLs, so the value in your own form is the one to register on GitHub.",
      substeps: [
        "In the Composio dashboard, go to Auth Configs and click Create Auth Config.",
        "Select GitHub and confirm the authentication method is OAuth2.",
        "Turn on Use your own developer credentials.",
        "Copy the redirect URI the form shows. Keep the tab open: you paste the Client ID and Client Secret here in a later step.",
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio GitHub toolkit page", url: COMPOSIO_GITHUB },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-est-composio-setup" },
      youMust: "Sign in to Composio.",
      ifBlocked: [
        {
          symptom: "You are not sure which callback URL to register on GitHub.",
          cause: "Composio's GitHub page shows the v1 URL, while its white-labeling guide says to use the v3 URL.",
          fix:
            "Register exactly the value your auth config shows and set oauth_redirect_uri to the same value. An OAuth app can hold up to 10 callback URLs, so you can register both while you test.",
          claimIds: ["c-callback-disagree", "c-gh-redirect-limit"],
        },
      ],
      claimIds: ["c-callback-disagree"],
    },
    {
      id: "create-oauth-app",
      title: "Register a GitHub OAuth app",
      actor: "you",
      gate: "none",
      detail:
        "Create the OAuth app your users will see on GitHub's consent screen. There is no GitHub review. New OAuth apps issue tokens that expire after 8 hours by default: leave that on, and prove in the last step that the connection survives it.",
      substeps: [
        "On GitHub, click your profile picture, then Settings > Developer settings > OAuth Apps > New OAuth App (it says Register a new application if this is your first app). To keep the app with your team, create it from your organization's settings instead.",
        "Application name: the name users will recognize on the consent screen. Homepage URL: your product's public site. Application description: optional. These fields are public, so keep internal URLs out.",
        "Authorization callback URL: paste the redirect URI you copied from your Composio auth config. Use Add callback URL only if you need a second one (up to 10). If an Allow wildcard matching box is shown next to the callback URL, clear it unless you know you need it: Composio sends back exactly the redirect URI you registered. Run the test connection afterwards to confirm it still works.",
        "Leave Enable Device Flow off.",
        "If Expire user access tokens is shown, leave it selected. It is on by default for new apps.",
        "Click Register application. Copy the Client ID, then click Generate a new client secret and paste it straight into Composio: GitHub shows it only once.",
      ],
      links: [
        { label: "GitHub Developer settings", url: "https://github.com/settings/developers" },
        { label: "GitHub Docs: Creating an OAuth app", url: GH_CREATE_OAUTH },
        { label: "GitHub changelog: token refresh for OAuth apps", url: GH_CHANGELOG },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-oauth-app" },
      agentCan: "Draft the application name, description and homepage URL.",
      youMust:
        "Sign in to GitHub, generate the client secret and paste it into Composio yourself. Never paste it into chat or a coding agent.",
      ifBlocked: [
        {
          symptom: "You closed the page before copying the client secret.",
          cause: "GitHub shows a client secret only once.",
          fix: "On the app's page, click Generate a new client secret, paste it into Composio, then delete the old secret.",
          claimIds: ["c-composio-oauth-steps"],
        },
      ],
      claimIds: ["c-composio-oauth-steps", "c-gh-expiring-default", "c-gh-redirect-limit", "c-gh-wildcard"],
    },
    {
      id: "register-github-app",
      title: "Register a GitHub App with only the permissions the agent needs",
      actor: "you",
      gate: "none",
      detail:
        "A GitHub App lets each customer choose which repositories it can reach and gives it one permission level per resource instead of broad scopes. There is no GitHub review, but the form is longer, and the app must be installable by any account or customers cannot install it.",
      substeps: [
        "On GitHub, click your profile picture, then Settings > Developer settings > GitHub Apps > New GitHub App. For an app owned by an organization, go to Your organizations, then Settings next to that organization, first.",
        "GitHub App name: unique on GitHub and at most 34 characters. Homepage URL: your product's site.",
        "Callback URL: paste the redirect URI from your Composio auth config. If an Allow wildcard matching box is shown next to it, clear it unless you know you need it, and run the test connection afterwards. Leave Expire user authorization tokens selected.",
        "Leave Request user authorization (OAuth) during installation unselected: with it, GitHub sends users to the Callback URL, which is Composio's, and you cannot set a Setup URL.",
        "Setup URL: the page in your product where customers land after installing. It checks the state value and continues to the Composio connect step. Optionally select Redirect on update.",
        "Webhook: deselect Active unless your own backend will receive GitHub events.",
        "Permissions: for each resource the agent uses (for example Contents, Issues, Pull requests) choose Read-only or Read & write. Leave the rest at No access.",
        "Where can this GitHub App be installed?: choose Any account. Only on this account limits installs to the account that owns the app.",
        "Click Create GitHub App. On the app's page, copy the Client ID, generate a client secret, and paste both into Composio.",
      ],
      links: [
        { label: "GitHub Apps settings", url: "https://github.com/settings/apps" },
        { label: "GitHub Docs: Registering a GitHub App", url: GH_REGISTER_APP },
        { label: "GitHub Docs: About the setup URL", url: GH_SETUP_URL },
        { label: "GitHub Docs: Making a GitHub App public or private", url: GH_APP_PUBLIC },
      ],
      effortMinutes: { min: 20, max: 40, claimId: "c-est-github-app" },
      agentCan: "Suggest the smallest permission set for the tools your agent calls.",
      youMust: "Sign in to GitHub, generate the client secret and paste it into Composio yourself.",
      ifBlocked: [
        {
          symptom: "Customers see no Install button, or only your own account can install the app.",
          cause: "The app is private (Only on this account).",
          fix: "In the app's settings, make it public so any account can install it.",
          claimIds: ["c-gh-app-public"],
        },
      ],
      claimIds: [
        "c-gh-app-public",
        "c-gh-app-tokens",
        "c-composio-github-app",
        "c-gh-setup-url",
        "c-gh-app-expiring",
        "c-gh-wildcard",
      ],
    },
    {
      id: "finish-auth-config",
      title: "Paste the credentials into Composio and narrow the scopes",
      actor: "you",
      gate: "none",
      detail:
        "Back in the auth config form, paste the Client ID and Client Secret, make sure the redirect URI is exactly the one you registered on GitHub, and drop scopes the agent does not use. For a GitHub App the scope list does not set access: the app's GitHub permissions do.",
      substeps: [
        "Paste the Client ID and Client Secret from GitHub.",
        "Check that the redirect URI (oauth_redirect_uri) is exactly the callback URL you registered on GitHub.",
        "OAuth app: start from Composio's defaults (repo, user, gist, notifications, project, workflow, codespace) and remove the ones your tools don't need. Make a separate auth config for each permission level you offer.",
        'Create the auth config and copy its ac_ ID. In your code, pass it when you create each session: authConfigs: { github: "ac_..." } (auth_configs in Python). Toolkits you leave out keep using Composio\'s managed app.',
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio: Managed vs custom auth", url: COMPOSIO_MANAGED_VS_CUSTOM },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-composio-setup" },
      youMust: "Paste the client secret yourself.",
      ifBlocked: [
        {
          symptom: "GitHub shows a redirect URI error instead of the consent screen.",
          cause: "The auth config's oauth_redirect_uri differs from the callback URL registered on GitHub.",
          fix: "Make both values identical, character for character, or add the auth config's value as another callback URL on GitHub.",
          claimIds: ["c-callback-disagree", "c-gh-redirect-limit"],
        },
      ],
      claimIds: ["c-composio-scopes", "c-composio-github-app", "c-callback-disagree", "c-composio-session-authconfigs"],
    },
    {
      id: "share-install-link",
      title: "Send customers to your app's install page before they connect",
      actor: "agent",
      gate: "none",
      detail:
        "Composio does not send users to your GitHub App's install page, so your product has to. Customers install the app on their account or organization, pick the repositories, then connect through Composio.",
      substeps: [
        "Find the install URL: in the app's settings click Public page, then Install. It looks like https://github.com/apps/APP-NAME/installations/new.",
        "Add an onboarding step that opens that URL before the Composio connect step. You can add a state query parameter to match the install to your user; GitHub sends the user back to your Setup URL after the install.",
        "Tell customers that installing on an organization needs an organization owner or a repository admin.",
      ],
      links: [
        { label: "GitHub Docs: Sharing your GitHub App", url: GH_SHARE_APP },
        { label: "GitHub Docs: About the setup URL", url: GH_SETUP_URL },
      ],
      agentCan: "Add the install step, with a state value tied to the signed-in user, to your onboarding flow.",
      agentPrompt:
        "In our onboarding flow, before the GitHub connect button that starts the Composio connection, add a step that opens https://github.com/apps/<our-app-slug>/installations/new?state=<a fresh value tied to the signed-in user>. After the install, GitHub redirects the user to our GitHub App's Setup URL with installation_id and state query parameters. Build that Setup URL page: check that state matches the signed-in user, then continue to the Composio connect step. Do not trust installation_id on its own: anyone can call this URL with a spoofed value. Keep all client secrets and API keys on the server.",
      ifBlocked: [
        {
          symptom: "After installing, customers stay on GitHub and never come back to your product.",
          cause:
            "The GitHub App has no Setup URL, or Request user authorization (OAuth) during installation is selected, which sends them to Composio's Callback URL instead.",
          fix: "In the app's settings, clear Request user authorization (OAuth) during installation and set the Setup URL to your onboarding page.",
          claimIds: ["c-gh-setup-url"],
        },
      ],
      claimIds: ["c-composio-github-app", "c-org-approval", "c-gh-setup-url", "c-gh-install-state"],
    },
    {
      id: "connect-test-user",
      title: "Connect a test account and check it is still active 8 hours later",
      actor: "you",
      gate: "none",
      detail:
        "Connect one GitHub account through the new auth config and run one read-only tool. Then run it again after the 8-hour access token has expired: no source confirms that Composio refreshes GitHub's expiring user tokens, so this check is the proof.",
      substeps: [
        "GitHub App path only: first install the app on a test account or organization from its install URL, and pick only the repositories you want to test with.",
        "In the auth config, click Connect Account, enter a user ID, and click Authorize on GitHub's consent screen.",
        "Confirm the account shows as Active, then run one read-only tool, such as listing the user's repositories.",
        "At least 8 hours later, run the same tool again. If the account is no longer Active or the call fails, see If blocked.",
      ],
      links: [{ label: "Composio GitHub toolkit page", url: COMPOSIO_GITHUB }],
      effortMinutes: { min: 10, max: 15, claimId: "c-est-composio-setup" },
      agentCan:
        "Write the script that creates a session with authConfigs set to your ac_ ID, starts the connection, waits for it, and runs one read-only tool.",
      youMust: "Click Authorize on GitHub's consent screen.",
      ifBlocked: [
        {
          symptom:
            "The consent screen lists an organization with a Request button, or the agent cannot see an organization's private repositories.",
          cause:
            "The organization restricts OAuth apps (new organizations do by default), so an owner has to approve yours.",
          fix:
            "Have the user click Request and ask an organization owner to approve the app. A GitHub App is not subject to this policy, but an owner or repository admin still has to install it.",
          claimIds: ["c-org-approval", "c-gh-org-restrict-default"],
        },
        {
          symptom: "GitHub's consent screen shows Composio's app name instead of yours.",
          cause: "The session was created without authConfigs for github, so it fell back to Composio's managed app.",
          fix: 'Pass the ac_ ID in authConfigs when you create the session: authConfigs: { github: "ac_..." }.',
          claimIds: ["c-composio-session-authconfigs"],
        },
        {
          symptom: "Calls work at first, then fail about 8 hours after connecting.",
          cause: "GitHub's 8-hour access token expired and was not refreshed.",
          fix:
            "Check the connected account's status in Composio and reconnect. If it happens again, raise it with Composio. As a stopgap, turn off token expiry in your app's settings and have users reconnect: Expire user access tokens for an OAuth app, Expire user authorization tokens for a GitHub App (GitHub strongly recommends leaving it on). Apps registered from 5 January 2027 cannot turn it off.",
          claimIds: ["c-gh-expiring-default", "c-gh-app-expiring", "c-cnv-github-refresh"],
        },
      ],
      claimIds: ["c-gh-expiring-default", "c-composio-managed-shared", "c-composio-session-authconfigs"],
    },
  ],

  claims: [
    // Composio
    {
      id: "c-composio-managed",
      text: "Composio's GitHub toolkit uses OAuth2 and has a Composio-managed OAuth app.",
      label: "official",
      sources: [{ url: COMPOSIO_GITHUB, quote: "Auth: OAUTH2 ... Composio-managed OAuth available? Yes", fetchedAt: READ }],
    },
    {
      id: "c-composio-oauth-steps",
      text: "Composio's OAuth app steps say to leave Device Flow off and to copy the client secret at once, because GitHub shows it only once.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_GITHUB,
          quote:
            "Leave Enable Device Flow off; the browser flow doesn't need it. ... click Generate a new client secret and copy it right away. GitHub shows it only once.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-scopes",
      text: "Composio's default GitHub auth config requests repo, user, gist, notifications, project, workflow and codespace, and Composio says to remove the ones your tools don't need.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_GITHUB,
          quote:
            "The default auth config requests `repo`, `user`, `gist`, `notifications`, `project`, `workflow`, and `codespace`. Remove any your tools don't need. If you support several permission levels, create a separate auth config for each.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-github-app",
      text: "Composio accepts your own GitHub App's client ID and secret, takes its permissions from the app's GitHub settings, and does not give users the app's install link.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_GITHUB,
          quote:
            "You can bring your own GitHub App by configuring its client ID and client secret in the GitHub auth config. ... GitHub App permissions come from the app's GitHub settings and installation grant, not from auth config scopes.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_GITHUB,
          quote:
            "Composio does not currently provide the GitHub App installation link automatically during this flow. Provide your GitHub App installation link to the user, have them install the app, then complete the connection.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-managed-shared",
      text: "Composio's managed app works in production but is shared with other Composio customers; Composio stores and refreshes tokens on managed and own apps alike, and moving to your own app means each user reconnects once.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "A Composio-managed app works in production. Its OAuth app is shared with other Composio customers, so you may run into shared provider rate limits as your usage grows. ... Both options use Composio to store and refresh connected-account credentials.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote: "Managed connections keep working until you move them, and users reconnect once when you do, so an earlier move means fewer people to reconnect.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-managed-scopes",
      text: "On a managed config you can adjust scopes only within what Composio's app requests; a scope outside that set needs your own app.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "You can adjust scopes on a managed config, but only within what Composio's app is set up to request. A scope outside that set needs your own app.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-session-authconfigs",
      text: "A Composio session uses your own auth config only when you pass its ID in authConfigs; toolkits you leave out keep using Composio's managed app.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "Creating the auth config isn't enough on its own. A session uses your config only when you pass its ID to `authConfigs`, keyed by toolkit. Toolkits you leave out keep using Composio managed auth.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-callback-disagree",
      text: "Composio's GitHub page says to register https://backend.composio.dev/api/v1/auth-apps/add, but its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback; the dashboard shows the value for your own auth config.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_GITHUB,
          quote:
            "**Authorization callback URL**: `https://backend.composio.dev/api/v1/auth-apps/add`. It must exactly match the `oauth_redirect_uri` field in your Composio auth config.",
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

    // GitHub
    {
      id: "c-gh-expiring-default",
      text: "New GitHub OAuth apps issue 8-hour access tokens with 6-month refresh tokens by default; you can turn this off for now, but apps registered from 5 January 2027 will only support expiring tokens.",
      label: "official",
      sources: [
        {
          url: GH_CHANGELOG,
          quote:
            "If an app opts in, they get an access token that lives for eight hours and a refresh token that's valid for six months. ... Short-lived tokens are enabled by default for all new applications. If your authentication SDK doesn't support the refresh token flow, you can disable this while updating the SDK.",
          fetchedAt: READ,
        },
        {
          url: GH_CREATE_OAUTH,
          quote:
            "Starting January 5, 2027, newly registered GitHub Apps and OAuth apps on GitHub.com will only support expiring user access tokens. ... If Expire user access tokens is available, it is enabled by default.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-redirect-limit",
      text: "A GitHub OAuth app can have up to 10 callback (redirect) URLs since August 2026.",
      label: "official",
      sources: [
        { url: GH_CHANGELOG, quote: "OAuth apps can now register up to 10 redirect URIs", fetchedAt: READ },
        { url: GH_CREATE_OAUTH, quote: "You can enter up to 10 callback URLs.", fetchedAt: READ },
      ],
    },
    {
      id: "c-gh-rate-limit",
      text: "Calls made with an OAuth app token count against the user's own limit of 5,000 requests per hour.",
      label: "official",
      sources: [
        { url: GH_DIFFERENCES, quote: "OAuth tokens use the user's rate limit of 5,000 requests per hour.", fetchedAt: READ },
      ],
    },
    {
      id: "c-org-approval",
      text: "Organization owners control org access: new organizations restrict OAuth apps by default, and while they do an owner must approve yours; only an owner or repository admin can install a GitHub App on an organization.",
      label: "official",
      sources: [
        {
          url: GH_ORG_RESTRICT,
          quote: "When you create a new organization, OAuth app access restrictions are enabled by default.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_GITHUB,
          quote:
            "If the consent screen shows an organization with a Request button, the user can still authorize for their personal account, but an organization owner may need to approve the app before it can reach the organization's private resources.",
          fetchedAt: READ,
        },
        {
          url: GH_DIFFERENCES,
          quote: "If an organization application policy is active, only an organization owner can authorize the installation of an OAuth app.",
          fetchedAt: READ,
        },
        {
          url: GH_DIFFERENCES,
          quote: "You must be an organization owner or have admin permissions in a repository to install a GitHub App on an organization.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-app-tokens",
      text: "A GitHub App's installation tokens need the app's private key, last 1 hour and reach only the chosen repositories with the chosen permissions; a GitHub App can also act for a user through the same flow as an OAuth app.",
      label: "official",
      sources: [
        {
          url: GH_DIFFERENCES,
          quote: "Installation access tokens are limited to specified repositories with the permissions chosen by the creator of the app.",
          fetchedAt: READ,
        },
        {
          url: GH_DIFFERENCES,
          quote:
            "A GitHub App can request an installation access token by using a private key with a JSON web token format out-of-band. ... Installation access tokens expire after a predefined amount of time (currently 1 hour).",
          fetchedAt: READ,
        },
        {
          url: GH_DIFFERENCES,
          quote: "GitHub Apps can authenticate on behalf of the user. The flow to authorize is the same as the OAuth app authorization flow.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-app-public",
      text: "Only a public GitHub App can be installed by other accounts; a public app may also be listed on GitHub Marketplace, which is optional.",
      label: "official",
      sources: [
        {
          url: GH_APP_PUBLIC,
          quote:
            "If you set your GitHub App registration to public, any user on GitHub can install it and authorize it. If you set your GitHub App registration to private, it can only be installed on the account that owns the app.",
          fetchedAt: READ,
        },
        {
          url: GH_APP_PUBLIC,
          quote: "If your GitHub App is public to all users on GitHub, you can also choose to publish it to GitHub Marketplace.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-org-restrict-default",
      text: "New GitHub organizations have OAuth app access restrictions on by default, and while they are on, members cannot authorize OAuth apps to reach the organization's resources.",
      label: "official",
      sources: [
        {
          url: GH_ORG_RESTRICT,
          quote: "When you create a new organization, OAuth app access restrictions are enabled by default.",
          fetchedAt: READ,
        },
        {
          url: GH_ORG_RESTRICT,
          quote:
            "When OAuth app access restrictions are enabled, organization members and outside collaborators cannot authorize OAuth app access to organization resources.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-scope-repo",
      text: "The repo scope gives full access to public and private repositories, including collaborators, invitations and webhooks, and also lets the app manage organization-owned projects, invitations, team memberships and webhooks.",
      label: "official",
      sources: [
        {
          url: GH_SCOPES,
          quote:
            "Grants full access to public and private repositories including read and write access to code, commit statuses, repository invitations, collaborators, deployment statuses, and repository webhooks.",
          fetchedAt: READ,
        },
        {
          url: GH_SCOPES,
          quote:
            "In addition to repository related resources, the `repo` scope also grants access to manage organization-owned resources including projects, invitations, team memberships and webhooks.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-scope-user",
      text: "The user scope reads and writes the profile and includes user:email and user:follow; read:user only reads the profile, and a token with no scope can already read public profile info.",
      label: "official",
      sources: [
        {
          url: GH_SCOPES,
          quote: "Grants read/write access to profile info only. Note that this scope includes `user:email` and `user:follow`.",
          fetchedAt: READ,
        },
        {
          url: GH_SCOPES,
          quote: "`read:user` | Grants access to read a user's profile data.",
          fetchedAt: READ,
        },
        {
          url: GH_SCOPES,
          quote: "`user:follow` | Grants access to follow or unfollow other users.",
          fetchedAt: READ,
        },
        {
          url: GH_SCOPES,
          quote: "Grants read-only access to public information (including user profile info, repository info, and gists)",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-wildcard",
      text: "OAuth apps and GitHub Apps with a single redirect URI have wildcard matching on as a legacy behavior, which can send the authorization code to any subdomain or extra path of that URI; GitHub asks you to turn it off if you do not need it.",
      label: "official",
      sources: [
        {
          url: GH_CHANGELOG,
          quote:
            "Apps with only one redirect URI have wildcard matching enabled. This is a legacy behavior of GitHub that is now visible and controllable. Please review your apps and disable wildcard matching if you do not need it.",
          fetchedAt: READ,
        },
        {
          url: GH_CHANGELOG,
          quote:
            "When enabled, wildcard matching allows an authorization code (and user) to be sent from GitHub to any URL that matches a subdomain or additional path off of the redirect URI.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-setup-url",
      text: "After someone installs a GitHub App, GitHub redirects them to the app's Setup URL with an installation_id that can be spoofed; if Request user authorization (OAuth) during installation is selected, there is no Setup URL and users go to the Callback URL instead.",
      label: "official",
      sources: [
        {
          url: GH_SETUP_URL,
          quote: "When users install your GitHub App, they are redirected to the setup URL.",
          fetchedAt: READ,
        },
        {
          url: GH_SETUP_URL,
          quote:
            "When GitHub redirects users to the setup URL, it includes an `installation_id` query parameter. Bad actors can hit this URL with a spoofed `installation_id`. Therefore, you should not rely on the validity of the `installation_id` parameter.",
          fetchedAt: READ,
        },
        {
          url: GH_REGISTER_APP,
          quote:
            "If you selected Request user authorization (OAuth) during installation in an earlier step, you will not be able to enter a URL here. Users will instead be redirected to the Callback URL as part of the authorization flow",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-install-state",
      text: "You can add a state query parameter to a GitHub App's install URL, and GitHub returns people to that state after they install, for example to tie the install to your user.",
      label: "official",
      sources: [
        {
          url: GH_SHARE_APP,
          quote:
            "you can include a `state` query parameter in the installation URL to preserve the state of the application page and return people back to that state after they install, authenticate, or accept updates to your GitHub App. For example, you could use the `state` to correlate an installation to a user or account.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-app-expiring",
      text: "A GitHub App's Expire user authorization tokens setting can be turned off when it is shown, but GitHub strongly recommends leaving it on.",
      label: "official",
      sources: [
        {
          url: GH_REGISTER_APP,
          quote:
            "If Expire user authorization tokens is available, you can optionally deselect it to prevent user access tokens from expiring. GitHub strongly recommends that you leave this option selected.",
          fetchedAt: READ,
        },
      ],
    },

    // GitHub's own OAuth flow (the oauth block)
    {
      id: "c-gh-oauth-endpoints",
      text: "The web flow sends users to GET https://github.com/login/oauth/authorize and exchanges the returned code at POST https://github.com/login/oauth/access_token; the code expires after 10 minutes, and GitHub Apps use the same two URLs.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote: "1. Request a user's GitHub identity ... GET https://github.com/login/oauth/authorize",
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote:
            "The temporary code will expire after 10 minutes. If the states don't match, then a third party created the request, and you should abort the process. Exchange this code for an access token: POST https://github.com/login/oauth/access_token",
          fetchedAt: READ,
        },
        {
          url: GH_APP_USER_TOKEN,
          quote:
            "Direct the user to this URL, and add any necessary query parameters from the following list of parameters: https://github.com/login/oauth/authorize",
          fetchedAt: READ,
        },
        {
          url: GH_APP_USER_TOKEN,
          quote:
            "Exchange the code from the previous step for a user access token by making a POST request to this URL, along with the following query parameters: https://github.com/login/oauth/access_token",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-scope-format",
      text: "The authorize URL's scope parameter is a space-separated list (%20 in the URL), while the token response reports the granted scopes separated by commas.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote: "scope | string | Context dependent | A space-delimited list of scopes.",
          fetchedAt: READ,
        },
        {
          url: GH_SCOPES,
          quote: "You can specify multiple scopes by separating them with a space using %20",
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote: 'Accept: application/json { "access_token":"... "scope":"repo,gist",',
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-client-body",
      text: "The token request carries client_id, client_secret and code as form parameters in the POST body (GitHub's own example form-encodes them); there is no HTTP Basic option on the page.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote:
            "client_id | string | Required | The client ID you received from GitHub for your OAuth app. | | client_secret | string | Required | The client secret you received from GitHub for your OAuth app.",
          fetchedAt: READ,
        },
        {
          url: GH_APP_LOGIN_TUTORIAL,
          quote:
            'URI("https://github.com/login/oauth/access_token"), URI.encode_www_form(params), {"Accept" => "application/json"}',
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-accept",
      text: "GitHub's token endpoint answers in form-encoded text unless the request sends Accept: application/json.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote:
            "By default, the response takes the following form: ... You can also receive the response in different formats if you provide the format in the Accept header. For example, Accept: application/json or Accept: application/xml",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-pkce",
      text: "GitHub supports PKCE with S256 only and calls it strongly recommended, not required.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote:
            "code_challenge | string | Strongly recommended | Used to secure the authentication flow with PKCE (Proof Key for Code Exchange).",
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote: "Must be S256 - the plain code challenge method is not supported.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-refresh",
      text: "With expiring tokens, access tokens last 8 hours and refresh tokens 6 months without use; refreshing is a POST to the same token URL with grant_type=refresh_token and the client secret, and it returns a new refresh token while the old refresh token and access token stop working.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote:
            "The access token expires after eight hours, and the refresh token expires after six months without use. You can use the refresh token to generate a new access token and a new refresh token.",
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote:
            "Once you use a refresh token, that refresh token and the old access token will no longer work. ... To refresh an access token, make a POST request to the following URL, along with the input parameters below. POST https://github.com/login/oauth/access_token",
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote:
            "client_secret | string | Required unless the token was generated using the device flow | The client secret you received from GitHub for your OAuth app. | | grant_type | string | Required | The value must be refresh_token.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-offline-access",
      text: "An app with token expiry turned off gets no refresh token, but adding the offline_access scope to one sign-in returns an expiring token and a refresh token anyway.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote:
            "When you request the offline_access scope, you will receive an expiring access token and a refresh token even if your app is not configured to use expiring tokens.",
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote:
            "If your OAuth app uses expiring access tokens, or if you requested the offline_access scope, the response also includes a refresh_token ... along with the expires_in and refresh_token_expires_in values",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-first-call",
      text: "GET https://api.github.com/user with the token as a Bearer header returns the signed-in user; GitHub says to call it after every sign-in to recheck who the user is, and GitHub App user tokens need no permission for it.",
      label: "official",
      sources: [
        {
          url: GH_AUTHORIZING,
          quote: 'curl -H "Authorization: Bearer OAUTH-TOKEN" https://api.github.com/user',
          fetchedAt: READ,
        },
        {
          url: GH_AUTHORIZING,
          quote:
            "Every time you receive an access token, you should use the token to revalidate the user's identity. A user can change which account they are signed into when you send them to authorize your app",
          fetchedAt: READ,
        },
        {
          url: GH_REST_USERS,
          quote:
            "This endpoint works with the following fine-grained token types: ... GitHub App user access tokens ... The fine-grained token does not require any permissions.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-oauth-errors",
      text: "A failed code exchange comes back as a JSON body with an error field, for example incorrect_client_credentials, redirect_uri_mismatch or bad_verification_code (the code is wrong, expired or already used).",
      label: "official",
      sources: [
        {
          url: GH_TOKEN_ERRORS,
          quote: '"error": "redirect_uri_mismatch", "error_description": "The redirect_uri MUST match the registered callback URL for this application."',
          fetchedAt: READ,
        },
        {
          url: GH_TOKEN_ERRORS,
          quote:
            "If the verification code you pass is incorrect, expired, or doesn't match what you received in the first request for authorization you will receive this error.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-gh-app-no-scopes",
      text: "GitHub Apps do not use OAuth scopes: access comes from the permissions set on the app, and the only scope value the authorize URL accepts is offline_access.",
      label: "official",
      sources: [
        {
          url: GH_APP_USER_TOKEN,
          quote:
            "Unlike OAuth apps, GitHub Apps do not request scopes during authorization to decide which resources the resulting token can access. Instead, they use fine-grained permissions set on the application registration.",
          fetchedAt: READ,
        },
        {
          url: GH_APP_USER_TOKEN,
          quote:
            "To receive an expiring user access token and a refresh token for this authorization, set this value to offline_access ... No other scopes are supported for GitHub Apps.",
          fetchedAt: READ,
        },
      ],
    },

    // Estimates and gaps
    {
      id: "c-est-oauth-app",
      text: "Registering the OAuth app and generating its secret takes about 5–10 minutes.",
      label: "estimate",
      estimateReason:
        "One GitHub form with four text fields and two checkboxes, then one click to generate the secret; nothing to wait for. Not timed by hand.",
    },
    {
      id: "c-est-github-app",
      text: "Registering a GitHub App with a chosen permission set takes about 20–40 minutes.",
      label: "estimate",
      estimateReason:
        "The form has about 20 settings, and picking the smallest permission level for each resource the agent touches takes thought; then the app is made public and a secret generated. Not timed by hand.",
    },
    {
      id: "c-est-composio-setup",
      text: "The Composio side (opening the auth config, pasting credentials, one test connection) takes about 20–30 minutes in total.",
      label: "estimate",
      estimateReason:
        "Two short dashboard forms and one consent click, plus one read-only tool call; the later 8-hour re-check is a single repeat call. Not timed by hand.",
    },
    {
      id: "c-cnv-github-refresh",
      text: "No source confirms that Composio refreshes GitHub's 8-hour user access tokens (OAuth app or GitHub App) before they expire.",
      label: "could-not-verify",
    },
  ],

  docs: [
    {
      url: COMPOSIO_GITHUB,
      title: "GitHub (toolkit page)",
      publisher: "Composio",
      summary:
        "Composio's GitHub toolkit page: auth scheme, managed app, and a FAQ for bringing your own OAuth app or GitHub App. Open it for Composio's own setup steps.",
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
      summary:
        "Explains the provider callback (v3) versus your app's own callbackUrl. Open it when you are unsure which redirect URI to register.",
    },
    {
      url: GH_CHANGELOG,
      title: "Multiple redirect URIs and token refresh for OAuth apps (14 Aug 2026)",
      publisher: "GitHub Changelog",
      summary: "The change that gave OAuth apps expiring tokens by default and up to 10 callback URLs.",
    },
    {
      url: GH_CREATE_OAUTH,
      title: "Creating an OAuth app",
      publisher: "GitHub Docs",
      summary: "GitHub's step-by-step form for registering an OAuth app, including the Expire user access tokens checkbox.",
    },
    {
      url: GH_DIFFERENCES,
      title: "Differences between GitHub Apps and OAuth apps",
      publisher: "GitHub Docs",
      summary: "Side-by-side comparison of tokens, permissions, rate limits and organization rules. Open it to choose between the two.",
    },
    {
      url: GH_APP_PUBLIC,
      title: "Making a GitHub App public or private",
      publisher: "GitHub Docs",
      summary: "Who can install a public or private GitHub App, and where Marketplace fits in.",
    },
    {
      url: GH_REGISTER_APP,
      title: "Registering a GitHub App",
      publisher: "GitHub Docs",
      summary:
        "GitHub's field-by-field form for a new GitHub App: callback URL, token expiry, OAuth during installation, setup URL and permissions.",
    },
    {
      url: GH_SETUP_URL,
      title: "About the setup URL",
      publisher: "GitHub Docs",
      summary:
        "Where GitHub sends people after they install your GitHub App, and why the installation_id it adds cannot be trusted on its own.",
    },
    {
      url: GH_SHARE_APP,
      title: "Sharing your GitHub App",
      publisher: "GitHub Docs",
      summary: "How to find and share your app's install URL, and how to add a state parameter to it.",
    },
    {
      url: GH_ORG_RESTRICT,
      title: "About OAuth app access restrictions",
      publisher: "GitHub Docs",
      summary:
        "Why most organizations must approve an OAuth app before it reaches their resources. Open it when a customer's organization repositories are missing.",
    },
    {
      url: GH_SCOPES,
      title: "Scopes for OAuth apps",
      publisher: "GitHub Docs",
      summary: "What each OAuth app scope grants. Open it before you trim Composio's default scope list.",
    },
    {
      url: GH_AUTHORIZING,
      title: "Authorizing OAuth apps",
      publisher: "GitHub Docs",
      summary:
        "GitHub's reference for the raw web flow: authorize and token URLs, every parameter, PKCE, expiring tokens and refresh. Open it when you write the OAuth flow yourself.",
    },
    {
      url: GH_APP_USER_TOKEN,
      title: "Generating a user access token for a GitHub App",
      publisher: "GitHub Docs",
      summary:
        "The same web flow for a GitHub App, and why it takes no scopes. Open it on the GitHub App path.",
    },
    {
      url: GH_APP_LOGIN_TUTORIAL,
      title: "Building a \"Login with GitHub\" button with a GitHub App",
      publisher: "GitHub Docs",
      summary: "GitHub's worked example of the code exchange in Ruby, showing the form-encoded POST and the Accept header.",
    },
    {
      url: GH_TOKEN_ERRORS,
      title: "Troubleshooting OAuth app access token request errors",
      publisher: "GitHub Docs",
      summary: "The error bodies the token URL returns and what each one means. Open it when the code exchange fails.",
    },
    {
      url: GH_REST_USERS,
      title: "REST API endpoints for users",
      publisher: "GitHub Docs",
      summary: "Includes Get the authenticated user (GET /user), the cheap call that proves a new token works.",
    },
  ],

  videos: [
    {
      youtubeId: "k7VtVpvwIvM",
      title: "GitHub OAuth apps now support refresh tokens and multiple callback URLs",
      channel: "GitHub",
      official: true,
      note:
        "A short from GitHub on the August 2026 change this guide warns about: 8-hour access tokens with refresh tokens, and several callback URLs per OAuth app. Current as of this guide.",
      checkedOn: READ,
    },
    {
      youtubeId: "-lqwIjvWdyA",
      title: "From millions of OAuth tokens to GitHub Apps - GitHub Universe 2018",
      channel: "GitHub",
      official: true,
      note:
        "A 2018 conference talk on why teams moved from OAuth app tokens to GitHub Apps. The reasoning still holds, but the screens are old, and OAuth apps have since gained expiring tokens and up to 10 callback URLs.",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://github.com/login/oauth/authorize",
    tokenUrl: "https://github.com/login/oauth/access_token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: {},
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "yes",
    pkce: "supported",
    firstCall: {
      method: "GET",
      url: "https://api.github.com/user",
      what: "the signed-in user's profile (login, id, name); check it matches the user you expected",
    },
    notes: [
      "Send Accept: application/json to the token URL. Without it GitHub answers in form-encoded text, not JSON.",
      "Access tokens last 8 hours and refresh tokens 6 months without use. Each refresh returns a new refresh token and kills the old refresh token and access token at once, so save the new pair before anything else.",
      "An older OAuth app with Expire user access tokens turned off gets no refresh token. Add offline_access to the scopes to get one for that sign-in.",
      "The code from the callback expires after 10 minutes. A failed exchange returns JSON with an error field (bad_verification_code, redirect_uri_mismatch, incorrect_client_credentials): check for it before reading access_token.",
      "GitHub App path: leave the scope parameter out (offline_access is the only value it accepts). Access comes from the app's permissions and the repositories the user installed it on.",
      "Scopes go into the authorize URL separated by spaces, but the token response lists the granted scopes separated by commas.",
    ],
    claimIds: [
      "c-gh-oauth-endpoints",
      "c-gh-oauth-scope-format",
      "c-gh-oauth-client-body",
      "c-gh-oauth-accept",
      "c-gh-oauth-pkce",
      "c-gh-oauth-refresh",
      "c-gh-oauth-offline-access",
      "c-gh-oauth-first-call",
      "c-gh-oauth-errors",
      "c-gh-app-no-scopes",
      "c-gh-expiring-default",
    ],
  },

  composio: {
    toolkitSlug: "GITHUB",
    toolkitDocsUrl: COMPOSIO_GITHUB,
    authSchemes: ["OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: ["Client ID", "Client Secret", "Scopes (OAuth app only)", "Redirect URI (oauth_redirect_uri)"],
    note:
      "Copy the redirect URI from your own GitHub auth config, register exactly that value on GitHub, and set oauth_redirect_uri to the same value. Composio's GitHub page prints /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback. A GitHub App uses the same client ID and secret fields; its permissions come from GitHub, not from the scope list.",
    claimIds: ["c-composio-managed", "c-callback-disagree", "c-composio-github-app"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "There is no GitHub review, so you can start on your own app on day one. Use Composio's managed app only to try tools for an afternoon.",
      "If you did start on the managed app, switch before real users connect, or as soon as you need your name on the consent screen, a scope outside Composio's default set, or a GitHub App limited to selected repositories.",
    ],
    switchCost: [
      "Every user who connected through Composio's managed app has to reconnect once",
      "Organizations that restrict OAuth apps and approved Composio's app have to approve yours too",
    ],
    claimIds: ["c-composio-managed-shared", "c-org-approval", "c-composio-scopes", "c-composio-managed-scopes"],
  },

  guidance: [
    {
      title: "OAuth app or GitHub App?",
      items: [
        "OAuth app: the agent acts as the user everywhere that user can go, limited only by scopes. Least setup.",
        "GitHub App: each customer picks the repositories, and you pick a permission level per resource. The app's own installation tokens last 1 hour, but through Composio expect user tokens (see Gotchas).",
        "OAuth app calls count against each user's own 5,000 requests per hour, shared with anything else that user runs, so a busy agent on one account can run out.",
        "New GitHub organizations restrict OAuth apps by default, so most customer organizations must approve yours before the agent reaches their private repositories. A GitHub App skips that policy but needs an owner or repository admin to install it.",
        "If most customers keep their code in organizations, prefer the GitHub App path: an owner or repository admin installs it once on the repositories they pick, instead of approving an OAuth app on request.",
      ],
      claimIds: ["c-gh-app-tokens", "c-gh-rate-limit", "c-org-approval", "c-gh-org-restrict-default"],
    },
    {
      title: "Keep the scope list short",
      items: [
        "Composio's defaults are repo, user, gist, notifications, project, workflow and codespace. Remove what your tools don't call.",
        "Offer read-only and read-write agents? Make one auth config per permission level.",
        "For a GitHub App, set permissions on GitHub; the auth config's scope list does not change them.",
      ],
      claimIds: ["c-composio-scopes", "c-composio-github-app"],
    },
    {
      title: "Callback URLs",
      items: [
        "An OAuth app can hold up to 10 callback URLs, so staging and production can share one app.",
        "Register exactly the redirect URI your Composio auth config shows, and set oauth_redirect_uri to the same value.",
      ],
      claimIds: ["c-gh-redirect-limit", "c-callback-disagree"],
    },
    {
      title: "GitHub Marketplace is optional",
      items: [
        "A public GitHub App can also be listed on GitHub Marketplace, but nothing on these paths needs it: customers install from your install link.",
      ],
      claimIds: ["c-gh-app-public"],
    },
  ],

  gotchas: [
    {
      title: "New OAuth apps expire tokens after 8 hours, and Composio's steps don't say so",
      detail:
        "Since GitHub's August 2026 change, new OAuth apps issue 8-hour access tokens with 6-month refresh tokens by default (the Expire user access tokens checkbox). Composio's GitHub steps cover the callback URL, Device Flow and the client secret but never mention this setting. Composio says it refreshes credentials for managed and own apps alike, but no page confirms it for GitHub's new tokens, so check a test connection after 8 hours. Turning expiry off is only a stopgap: apps registered from 5 January 2027 will only support expiring tokens.",
      claimIds: ["c-gh-expiring-default", "c-composio-oauth-steps", "c-composio-managed-shared", "c-cnv-github-refresh"],
    },
    {
      title: "Composio's docs give two different callback URLs",
      detail:
        "The GitHub toolkit page says to register https://backend.composio.dev/api/v1/auth-apps/add. The white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and calls the v1 path a legacy default. Copy the value from your own auth config, register exactly that on GitHub, and set oauth_redirect_uri to the same value.",
      claimIds: ["c-callback-disagree"],
    },
    {
      title: "A GitHub App through Composio is probably not a bot",
      detail:
        "Composio's GitHub App support takes only the app's client ID and client secret, and it does not hand users the install link. GitHub's bot identity and 1-hour installation tokens need the app's private key, which Composio's GitHub page never asks for. Expect the agent to act as the user who connected, and send customers to the install page yourself. Test which repositories a connection can reach.",
      claimIds: ["c-composio-github-app", "c-gh-app-tokens"],
    },
  ],

  couldNotVerify: [
    "Whether Composio refreshes GitHub's 8-hour user access tokens (OAuth app or GitHub App). Composio says it stores and refreshes credentials for any app, but no page says so for GitHub's expiring tokens, and nobody has tested it for this guide.",
    "Which callback URL the Composio dashboard shows today for a new GitHub auth config (v1 or v3). The docs disagree and the dashboard was not checked.",
    "Whether a GitHub App connected through Composio acts as the user or as the app's bot account. Composio asks only for the client ID and secret, which points to user tokens; not tested.",
  ],

  handsOn: {
    status: "partial",
    summary:
      "The OAuth app path was set up for real on the developer's own GitHub account with the OAuth Setup Agent. The GitHub App path and a full Composio connection were not tested.",
    entries: [
      {
        date: "2026-12-07",
        what: "Registered an OAuth app with Composio's v3 callback (https://backend.composio.dev/api/v3/toolkits/auth/callback); the agent filled the four fields, the person pressed Register application",
        result: "Client ID issued; GitHub's authorize URL with that client ID and callback showed the sign-in screen, so both were accepted",
        evidenceFile: "evidence/setup-agent-github-2026-12-07.md",
      },
    ],
  },
} satisfies GuideInput;

export default guide;
