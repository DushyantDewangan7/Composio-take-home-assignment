import type { GuideInput } from "../../lib/guide-schema";

/**
 * Slack: hand-checked library guide. Built from Slack's and Composio's own pages on 2026-12-06.
 * Every official / docs-disagree quote is checked by `npm run verify:library -- slack`.
 */

const F = "2026-12-06";

const SLACK_CHANGELOG_RATE =
  "https://docs.slack.dev/changelog/2025/05/29/rate-limit-changes-for-non-marketplace-apps";
const SLACK_HISTORY = "https://docs.slack.dev/reference/methods/conversations.history";
const SLACK_REPLIES = "https://docs.slack.dev/reference/methods/conversations.replies";
const SLACK_TERMS = "https://slack.com/terms-of-service/api";
const SLACK_REVIEW = "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide";
const SLACK_GUIDELINES = "https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements";
const SLACK_DISTRIBUTION = "https://docs.slack.dev/app-management/distribution";
const SLACK_OAUTH = "https://docs.slack.dev/authentication/installing-with-oauth";
const SLACK_OAUTH_ACCESS = "https://docs.slack.dev/reference/methods/oauth.v2.access";
const SLACK_OAUTH_USER_ACCESS = "https://docs.slack.dev/reference/methods/oauth.v2.user.access";
const SLACK_MCP = "https://docs.slack.dev/ai/slack-mcp-server";
const SLACK_MCP_AS_META = "https://mcp.slack.com/.well-known/oauth-authorization-server";
const SLACK_TOKEN_ROTATION = "https://docs.slack.dev/authentication/using-token-rotation";
const SLACK_PKCE = "https://docs.slack.dev/authentication/using-pkce";
const SLACK_AUTH_TEST = "https://docs.slack.dev/reference/methods/auth.test";
const SLACK_CL_INSTALL = "https://docs.slack.dev/changelog/2026/09/01/slack-marketplace-install-requirement";
const SLACK_CL_LOWUSAGE = "https://docs.slack.dev/changelog/2026/11/02/slack-marketplace-submission-criteria";
const SLACK_RTS = "https://docs.slack.dev/apis/web-api/real-time-search-api";
const SLACK_CL_RTS = "https://docs.slack.dev/changelog/2026/02/17/slack-mcp";
const COMPOSIO_SLACK = "https://docs.composio.dev/toolkits/slack.md";
const COMPOSIO_WEBHOOKS = "https://docs.composio.dev/docs/setting-up-triggers/custom-oauth-webhooks.md";
const COMPOSIO_WHITELABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const COMPOSIO_MANAGED_VS_CUSTOM = "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app.md";
const COMPOSIO_MIGRATE = "https://docs.composio.dev/docs/migration-guide/managed-to-own-app.md";

const guide = {
  id: "slack",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Slack",
    provider: "Slack",
    homepage: "https://slack.com",
    developerPortal: "https://api.slack.com/apps",
    docsHome: "https://docs.slack.dev",
  },
  oneLiner:
    "Easy inside your own workspace. For other companies' workspaces, Slack's terms require a Marketplace agreement, and reading their message history is capped at 1 request a minute until your app is listed.",
  lastChecked: F,

  useCases: [
    {
      id: "own-workspace",
      label: "Read and post in my own team's Slack",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "Your agent works only in the workspace where you create the Slack app. Nothing needs Slack's approval, and an internal app keeps Slack's normal rate limits for reading message history.",
      scopes: [
        { name: "channels:history", purpose: "Read messages in public channels the connected user can see", claimIds: ["c-composio-user-scopes"] },
        { name: "channels:read", purpose: "List channels so the agent can find the right channel ID" },
        { name: "chat:write", purpose: "Post messages as the connected user", claimIds: ["c-composio-user-scopes"] },
        { name: "users:read", purpose: "Turn user IDs in messages into names", claimIds: ["c-composio-user-scopes"] },
      ],
      managedCovers: {
        value: "yes",
        note:
          "Composio's managed Slack auth needs no setup and its default scopes cover channels, chat and users. Pick the Standard managed app unless you need the four message triggers. No source says whether Standard gets the full history rate limit; for heavy history reads, your own internal app is the safe choice.",
        claimIds: ["c-composio-managed-apps"],
      },
      stepIds: ["create-app", "copy-redirect", "add-user-scopes", "finish-auth-config", "connect-test"],
      keywords: [
        "my workspace",
        "our slack",
        "internal",
        "team",
        "summarize our channels",
        "standup",
        "post updates",
        "internal bot",
        "read and reply",
      ],
    },
    {
      id: "post-for-customers",
      label: "Post messages in my customers' Slack workspaces",
      whoConnects: "customers",
      access: "write",
      summary:
        "Technically this works once you turn on public distribution. But Slack's API Terms forbid commercially distributing a Slack app without a separate agreement, which for most apps means the Marketplace Agreement. Posting is not affected by the history rate cap. For alerts and notifications, post as a bot with Composio's Slackbot toolkit instead: with this user-token path every message looks like it came from the employee who connected, and Slack returns Marketplace submissions that use user-token scopes unnecessarily.",
      scopes: [
        {
          name: "chat:write",
          purpose: "Post messages as the connected user in channels they belong to",
          claimIds: ["c-composio-user-scopes", "c-scope-rules"],
        },
        { name: "channels:read", purpose: "List channels so the agent can pick where to post" },
      ],
      managedCovers: {
        value: "yes",
        note:
          "Slack has approved Composio's Standard managed app, so customers do not see the 'not listed in the Marketplace' warning, and chat is in its default scopes. Messages then post through Composio's app, not yours.",
        claimIds: ["c-composio-managed-apps"],
      },
      stepIds: [
        "create-app",
        "copy-redirect",
        "add-user-scopes",
        "finish-auth-config",
        "connect-test",
        "activate-distribution",
        "commercial-terms",
      ],
      keywords: [
        "customers' slack",
        "customer workspaces",
        "send notifications",
        "alerts",
        "post to slack",
        "notify",
        "multi-tenant",
        "saas",
        "other companies",
      ],
    },
    {
      id: "read-on-demand-for-customers",
      label: "Read a thread or recent messages on demand in my customers' Slack",
      whoConnects: "customers",
      access: "read",
      summary:
        "This works with your own app once public distribution is on. An app that is not listed in the Slack Marketplace gets 1 request per minute and 15 messages per call on conversations.history and conversations.replies in new customer installs: enough for an agent that reads one thread or a few recent messages when asked. A Marketplace listing lifts the cap later; selling the app still needs Slack's permission to distribute commercially.",
      scopes: [
        { name: "channels:history", purpose: "Read a thread or recent messages in a public channel when asked", claimIds: ["c-composio-user-scopes", "c-scope-rules"] },
        { name: "channels:read", purpose: "List channels to read from" },
        { name: "users:read", purpose: "Turn user IDs in messages into names", claimIds: ["c-composio-user-scopes"] },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio says Slack approved its Standard managed app and gives it higher rate limits, but no source says whether that lifts the 1 request per minute cap on conversations.history in your customers' workspaces. Test it before you rely on it.",
        claimIds: ["c-composio-managed-apps"],
      },
      stepIds: [
        "create-app",
        "copy-redirect",
        "add-user-scopes",
        "finish-auth-config",
        "connect-test",
        "activate-distribution",
        "history-rate-cap",
        "commercial-terms",
      ],
      keywords: [
        "read messages",
        "read a thread",
        "summarize slack",
        "summarize a thread",
        "threads",
        "recent messages",
        "conversations.history",
        "conversations.replies",
        "customers' slack",
      ],
    },
    {
      id: "read-history-for-customers",
      label: "Search or read at volume in my customers' Slack (RAG, knowledge base)",
      whoConnects: "customers",
      access: "read",
      summary:
        "Reading past 1 request per minute, or searching across a customer's Slack, needs a Marketplace listing: 10 active workspaces first, then two rounds of review. Do not copy customers' history into your own index or vector store: Slack lists apps that export or back up message data as unsuitable for the Marketplace, and the API Terms forbid bulk-exporting customers' Slack data or using it to train a large language model. Slack's intended read path for agents is query-time search with the Real-time Search API (SLACK_ASSISTANT_SEARCH_CONTEXT in Composio), which only listed or internal apps can use and whose results must not be stored.",
      scopes: [
        {
          name: "search:read.public",
          purpose: "Search public channels at query time with assistant.search.context (Real-time Search); add search:read.private, .im or .mpim only if users must search those",
          claimIds: ["c-rts", "c-composio-rts-tool"],
        },
        { name: "channels:history", purpose: "Read the thread or channel around a search result", claimIds: ["c-composio-user-scopes", "c-scope-rules"] },
        { name: "channels:read", purpose: "List channels to read from" },
        { name: "users:read", purpose: "Turn user IDs in messages into names", claimIds: ["c-composio-user-scopes"] },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio says Slack approved its Standard managed app and gives it higher rate limits, but no source says whether that lifts the 1 request per minute cap on conversations.history in your customers' workspaces, or whether it requests the search:read.* scopes Real-time Search needs. Test it before you rely on it.",
        test:
          "Connect a workspace other than the one you build in through Composio's Standard managed app, call conversations.history 3 or 4 times within one minute on a channel with more than 15 messages, and look for ratelimited (HTTP 429) errors or pages capped at 15 messages. Then run SLACK_ASSISTANT_SEARCH_CONTEXT once and check it does not fail for a missing search:read.public scope.",
        claimIds: ["c-composio-managed-apps"],
      },
      stepIds: [
        "create-app",
        "copy-redirect",
        "add-user-scopes",
        "finish-auth-config",
        "connect-test",
        "activate-distribution",
        "history-rate-cap",
        "commercial-terms",
        "reach-10-workspaces",
        "prepare-listing",
        "submit-listing",
        "preliminary-review",
        "functional-review",
      ],
      keywords: [
        "message history",
        "search slack",
        "search messages",
        "real-time search",
        "knowledge base",
        "rag",
        "index slack",
        "vector",
        "embeddings",
        "sync slack",
        "all messages",
        "customers' slack",
      ],
    },
  ],
  defaultUseCase: "read-on-demand-for-customers",

  steps: [
    {
      id: "create-app",
      title: "Create the Slack app",
      actor: "you",
      gate: "none",
      detail:
        "Create a new app from scratch in the workspace you develop in. A new app can only be installed in that one workspace until you turn on public distribution.",
      substeps: [
        "Open https://api.slack.com/apps and sign in.",
        "Click Create New App, then From scratch.",
        "Enter an App Name, select your workspace, and click Create App.",
      ],
      links: [
        { label: "Slack: Your Apps", url: "https://api.slack.com/apps" },
        { label: "Composio: Slack toolkit setup", url: "https://docs.composio.dev/toolkits/slack" },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort-setup" },
      claimIds: ["c-public-distribution"],
    },
    {
      id: "copy-redirect",
      title: "Add Composio's redirect URL to the Slack app",
      actor: "you",
      gate: "none",
      detail:
        "Slack only sends users back to a Redirect URL you have saved, and it must use HTTPS. Composio's docs print two different callback URLs, so copy the one your own auth config shows and use that exact value in both places.",
      substeps: [
        "In the Composio dashboard, open Auth Configs, click Create and select Slack (not Slackbot).",
        "Under Credentials choose Your Own Credentials and copy the redirect URI the form shows. Composio's Slack page prints https://backend.composio.dev/api/v1/auth-apps/add; its white-labeling page says to use https://backend.composio.dev/api/v3/toolkits/auth/callback.",
        "In Slack, open OAuth & Permissions. Under Redirect URLs click Add New Redirect URL, paste the URL, click Add, then Save URLs.",
        "Make sure the auth config's oauth_redirect_uri is exactly the same URL you saved in Slack.",
      ],
      links: [
        { label: "Slack: Installing with OAuth (redirect rules)", url: SLACK_OAUTH },
        { label: "Composio: Using your own OAuth apps", url: "https://docs.composio.dev/docs/authentication/white-labeling-authentication#using-your-own-oauth-apps" },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort-setup" },
      ifBlocked: [
        {
          symptom: "Slack shows a redirect URI mismatch or bad_redirect_uri error when you connect.",
          cause: "The URL saved in Slack differs from the auth config's oauth_redirect_uri (often v1 in one place and v3 in the other).",
          fix: "Copy the redirect URI from your auth config again, save exactly that URL under OAuth & Permissions → Redirect URLs, and set oauth_redirect_uri to the same value.",
          claimIds: ["c-composio-redirect-disagree", "c-redirect-rules"],
        },
      ],
      claimIds: ["c-composio-redirect-disagree", "c-redirect-rules"],
    },
    {
      id: "add-user-scopes",
      title: "Add the scopes under User Token Scopes",
      actor: "you",
      gate: "none",
      detail:
        "Composio's Slack toolkit acts as the connecting user, so its scopes go under User Token Scopes, not Bot Token Scopes. Add only what your agent uses, and add the identical list in the Composio auth config.",
      substeps: [
        "In Slack, stay on OAuth & Permissions and scroll to Scopes → User Token Scopes.",
        "Click Add an OAuth Scope for each scope your agent needs (for example chat:write to post, channels:history to read).",
        "Write the list down: you will select the same scopes in Composio.",
        "If you want the agent to post as a bot instead of the user, use Composio's Slackbot toolkit and Bot Token Scopes.",
      ],
      links: [
        { label: "Slack: scopes reference", url: "https://docs.slack.dev/reference/scopes" },
        { label: "Composio: Slack toolkit setup", url: "https://docs.composio.dev/toolkits/slack" },
      ],
      effortMinutes: { min: 5, max: 15, claimId: "c-effort-setup" },
      agentPrompt:
        "List the Slack Web API methods my agent calls through Composio's SLACK toolkit, and for each one give the smallest user-token scope it needs from https://docs.slack.dev/reference/scopes. Return one deduplicated scope list with a one-line reason per scope. Do not include the legacy search:read scope, admin.*, identity.* or other legacy scopes unless a method truly needs them. The granular search:read.public, search:read.private, search:read.im and search:read.mpim scopes used by the Real-time Search API (assistant.search.context) are separate scopes, not legacy search:read.",
      claimIds: ["c-composio-user-scopes"],
    },
    {
      id: "finish-auth-config",
      title: "Paste the app credentials into Composio",
      actor: "you",
      gate: "none",
      detail:
        "Copy the Client ID and Client Secret from the Slack app into the Composio auth config you started, choose the same scopes, and create it. Composio's Slack triggers on your own app also need the Signing Secret and an App-Level Token, saved on a Composio webhook endpoint rather than in this form.",
      substeps: [
        "In Slack, open Basic Information and scroll to App Credentials.",
        "Copy the Client ID and Client Secret. Composio's form also has a Verification Token field for triggers; that token is Slack's deprecated request check and is not what Composio verifies events with. For triggers on your own app, set up a Composio webhook endpoint with your Signing Secret and an App-Level Token (see Custom OAuth webhooks).",
        "In Composio, paste them under Your Own Credentials, keep the redirect URI you saved in Slack, and select exactly the scopes you added in Slack.",
        "Click Create Auth Config and copy the auth config ID (ac_...). Pass it in authConfigs when you create a session.",
      ],
      links: [
        { label: "Composio dashboard: Auth Configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio: Managed vs custom auth", url: "https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app" },
        { label: "Composio: Custom OAuth webhooks (triggers on your own app)", url: "https://docs.composio.dev/docs/setting-up-triggers/custom-oauth-webhooks" },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort-setup" },
      ifBlocked: [
        {
          symptom: "Connected users get scope errors or 'Insufficient scopes'.",
          cause: "The auth config requests a scope that is not added to the Slack app.",
          fix: "Add every scope from the auth config under User Token Scopes in Slack, then have the user reconnect.",
          claimIds: ["c-composio-own-app-flow"],
        },
      ],
      claimIds: [
        "c-composio-own-app-flow",
        "c-composio-trigger-credentials",
        "c-composio-own-app-triggers",
        "c-verification-token-deprecated",
      ],
    },
    {
      id: "connect-test",
      title: "Connect your own workspace and make one call",
      actor: "you",
      gate: "none",
      detail:
        "Connect your own Slack account through the new auth config, approve the consent screen, and run one tool call to prove the setup works before you touch distribution.",
      substeps: [
        "In the auth config, click Connect Account, pick your workspace on the Slack page, review the permissions and click Allow.",
        "Check that the account shows Active on the auth config's Accounts tab.",
        "Run one harmless tool call, for example list channels.",
      ],
      links: [{ label: "Composio: Slack toolkit setup", url: "https://docs.composio.dev/toolkits/slack" }],
      effortMinutes: { min: 5, max: 10, claimId: "c-effort-setup" },
      ifBlocked: [
        {
          symptom: "Slack asks you to submit a request instead of installing.",
          cause: "The workspace only lets admins approve app installs, or only allows Marketplace apps.",
          fix: "Ask a workspace owner or admin to approve the app, or to relax Require approved apps under Settings → Apps & Workflows → App Management Settings.",
          claimIds: ["c-public-distribution"],
        },
      ],
      claimIds: ["c-composio-own-app-flow"],
    },
    {
      id: "activate-distribution",
      title: "Turn on public distribution",
      actor: "you",
      gate: "none",
      detail:
        "Until you do this, only your own workspace can install the app. Slack presents unlisted distribution as suited to pilots, and says apps meant for commercial distribution should be listed in the Marketplace. Customers still connect through your product's Composio connect flow, not through the install link Slack gives you here.",
      substeps: [
        "In your app's settings, open Manage Distribution.",
        "Scroll to Share Your App with Other Workspaces and complete every item in the checklist.",
        "Click Activate Public Distribution. Slack then shows an Add to Slack button and a shareable install URL; do not hand these out, because installs through them do not create a Composio connection.",
        "Send each customer through your Composio connect flow for this auth config instead: session.authorize, or connectedAccounts.link with your ac_ ID.",
      ],
      links: [
        { label: "Slack: App lifecycle & distribution", url: SLACK_DISTRIBUTION },
        { label: "Composio: Using your own OAuth apps (connect link)", url: "https://docs.composio.dev/docs/authentication/white-labeling-authentication#using-your-own-oauth-apps" },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-effort-setup" },
      ifBlocked: [
        {
          symptom: "A customer's workspace refuses to install your app.",
          cause: "Some workspaces only let admins install apps, and some only allow apps listed in the Slack Marketplace.",
          fix: "Ask the customer's admin to approve your app. If they only allow Marketplace apps, connect them on Composio's Standard managed app (approved by Slack) until your own app is listed. Those workspaces do not count toward your 10 installs, and they must reconnect, with their triggers re-created, when they move to your own app.",
          claimIds: ["c-public-distribution", "c-composio-managed-apps", "c-composio-switch-cost"],
        },
        {
          symptom: "A customer installed the app from the Add to Slack button or shareable URL, but no connected account appears in Composio.",
          cause: "Slack's install link starts the OAuth flow without a Composio connection request behind it, so the code that reaches Composio's callback has no pending request or user to attach to.",
          fix: "Don't share Slack's button or URL. Start the connection from your product with session.authorize (or connectedAccounts.link with your ac_ ID), send the user to the returned redirect URL, and check that the account shows Active.",
          claimIds: ["c-composio-connect-link", "c-composio-own-app-flow"],
          estimateReason:
            "No Composio page says what happens to an install that did not start from a Composio connection request. Composio's docs only describe connections created by session.authorize or connectedAccounts.link, and Slack's bare install URL carries no state for Composio to match.",
        },
      ],
      claimIds: ["c-public-distribution", "c-composio-connect-link"],
    },
    {
      id: "history-rate-cap",
      title: "Live with the history rate cap until you are listed",
      actor: "provider",
      gate: "rate-cap",
      detail:
        "In new installs of an unlisted app, Slack limits conversations.history and conversations.replies to 1 request per minute and 15 messages per call. Slack exempts internal customer-built apps, but does not say whether the install in your own workspace still counts as internal after you activate public distribution, so test history reads from a second workspace.",
      substeps: [
        "Expect HTTP 429 ratelimited errors and pages of at most 15 messages in customer workspaces.",
        "Receive new messages as events (Slack's Events API, or Composio's message triggers with your own app) instead of re-reading history.",
        "For Composio's triggers on your own app, create a Composio webhook endpoint, save your app's Signing Secret and an App-Level Token (xapp-..., authorizations:read) on it, then paste its webhook_url in Slack under Event Subscriptions → Request URL.",
        "If you will search with Real-time Search (the search path), treat message events as a stopgap for unlisted pilots: Slack says an app that requests user-token *:history scopes for Real-time Search should not subscribe to user-level message events (message.channels, message.groups, message.im, message.mpim). Remove them under Event Subscriptions before you submit for listing.",
        "Keep paging slow and honour Retry-After when you must read history.",
      ],
      links: [
        { label: "Slack changelog: rate limit changes for non-Marketplace apps", url: SLACK_CHANGELOG_RATE },
        { label: "Slack: rate limits", url: "https://docs.slack.dev/apis/web-api/rate-limits" },
        { label: "Composio: Custom OAuth webhooks (triggers on your own app)", url: "https://docs.composio.dev/docs/setting-up-triggers/custom-oauth-webhooks" },
      ],
      ifBlocked: [
        {
          symptom: "Reads work in your workspace but customers' workspaces return ratelimited errors or only 15 messages per page.",
          cause: "Your app is unlisted and these are new installs, so the 1 request per minute cap applies. Internal apps are exempt; Slack does not say whether that covers your own workspace once distribution is on.",
          fix: "Switch to events for new messages and read history only when needed. To lift the cap for good, get listed in the Slack Marketplace. If that listing uses Real-time Search with user-token *:history scopes, drop user-level message events before you submit.",
          claimIds: ["c-unlisted-history-cap", "c-rts-no-message-events"],
        },
        {
          symptom: "The conversations.history page says Tier 3 (50+ per minute), but you get far less.",
          cause: "The method pages were not updated for the May 2025 change; the changelog sets unlisted apps to 1 request per minute.",
          fix: "Plan with the changelog's numbers for customer workspaces, not the method page's tier.",
          claimIds: ["c-history-tier-disagree"],
        },
        {
          symptom: "Slack disables your Request URL, or Composio's own-app message triggers never fire.",
          cause: "The Composio webhook endpoint has no Signing Secret saved, so Composio rejects every Slack event with 400; Slack can auto-disable the URL after about 36 hours of failures.",
          fix: "Save the Signing Secret (and the App-Level Token, needed for DMs, private channels and reactions) on the webhook endpoint before you paste its URL into Event Subscriptions.",
          claimIds: ["c-composio-own-app-triggers"],
        },
      ],
      claimIds: ["c-unlisted-history-cap", "c-history-tier-disagree", "c-composio-own-app-triggers", "c-rts-no-message-events"],
    },
    {
      id: "commercial-terms",
      title: "Get Slack's permission to distribute commercially",
      actor: "you",
      gate: "terms-agreement",
      detail:
        "Slack's API Terms forbid commercially distributing a Slack app without a separate agreement; for most apps that means submitting to the Marketplace and agreeing to the Marketplace Agreement, which takes effect when you submit. If you intend to list, Slack lets you charge before approval while you work toward the install minimum.",
      substeps: [
        "Read the Commercial Distribution section of Slack's API Terms.",
        "Decide whether your agent counts: users could pay for your product, a freemium plan gates features, or a free app connects to a paid product. An app built for a single customer only is exempt.",
        "If it counts, commit to a Marketplace listing (or ask Slack or Salesforce about a partner agreement) before you sell to other workspaces.",
        "Have someone who can accept legal terms for your company sign off.",
      ],
      links: [
        { label: "Slack API Terms of Service", url: SLACK_TERMS },
        { label: "Slack Marketplace Agreement", url: "https://slack.com/terms-of-service/slack-marketplace" },
      ],
      effortMinutes: { min: 30, max: 120, claimId: "c-effort-terms" },
      ifBlocked: [
        {
          symptom: "You can't tell whether your agent is 'commercially distributed'.",
          cause: "The rate-limit changelog uses the phrase without defining it; the API Terms define it broadly.",
          fix: "If any user could pay for your product, including through a free Slack app tied to a paid service, treat it as commercial distribution. Ask Slack or your lawyer if you are unsure.",
          claimIds: ["c-terms-commercial", "c-commercial-judgment"],
        },
        {
          symptom: "You need to charge customers before your listing is approved.",
          cause: "The Marketplace Agreement only takes effect when you submit, and you can't submit before you reach the install minimum.",
          fix: "Slack's guidelines allow charging and paid plans before approval if you intend to list, including while you work toward the minimum installation requirement.",
          claimIds: ["c-list-intent-grace"],
        },
        {
          symptom: "Your agent is built for one customer only.",
          cause: "The commercial distribution rules are written for apps offered to many organisations.",
          fix: "The API Terms say the restrictions do not apply when the app and its connected services were created for use only by a single third party. Keep the app limited to that customer.",
          claimIds: ["c-terms-commercial"],
        },
      ],
      claimIds: ["c-terms-commercial", "c-list-intent-grace", "c-commercial-judgment"],
    },
    {
      id: "reach-10-workspaces",
      title: "Get installed on 10 active workspaces",
      actor: "you",
      gate: "marketplace-gate",
      detail:
        "Slack blocks Marketplace submissions from apps installed on fewer than 10 active workspaces (used in the past 28 days), and the app must stay at 10 or more for the whole review. How long this takes depends on your sales, so there is no official timeline.",
      substeps: [
        "Onboard pilots through your own product's Composio connect flow for this auth config (session.authorize, or connectedAccounts.link with your ac_ ID), not through Slack's shareable install URL.",
        "Count only workspaces used in the past 28 days; Slack's guidelines exclude sandboxes.",
        "Test install, onboarding, use and uninstall on a workspace that is not your development workspace.",
      ],
      links: [
        { label: "Slack: Marketplace review guide (prerequisites)", url: SLACK_REVIEW },
        { label: "Slack changelog: updated installation requirement", url: SLACK_CL_INSTALL },
      ],
      wait: { min: null, max: null, known: false, claimIds: ["c-min-workspaces"] },
      ifBlocked: [
        {
          symptom: "The submission form blocks you, or your submission is returned as low-usage.",
          cause: "Fewer than 10 active workspaces. Slack's pages state the threshold differently (10 workspaces; or under 10 workspaces and under 20 monthly active users), and a low-usage submission cannot be resubmitted for 30 days.",
          fix: "Reach 10 or more active, non-sandbox workspaces before you submit and keep them active through the review.",
          claimIds: ["c-min-workspaces", "c-install-threshold-disagree"],
        },
        {
          symptom: "Pilot customers complain that history reads are slow.",
          cause: "Pilot installs of an unlisted app get the 1 request per minute cap.",
          fix: "Receive new messages as events (Slack's Events API, or Composio's message triggers on your own app) and read history only when needed. These events are for the pilot only: this path will use Real-time Search with user-token *:history scopes, and Slack says such an app should not subscribe to user-level message events (message.channels, message.groups, message.im, message.mpim), so remove them, and any Composio message trigger that depends on them, before you submit. Keep pilots on your own app so they count toward the 10. Use Composio's Standard managed app only as a stopgap for a workspace that cannot install an unlisted app: that workspace does not count toward the 10 and must reconnect, with its triggers re-created, when it moves to your app.",
          claimIds: [
            "c-unlisted-history-cap",
            "c-composio-own-app-triggers",
            "c-rts-no-message-events",
            "c-composio-managed-apps",
            "c-composio-switch-cost",
          ],
        },
      ],
      claimIds: ["c-min-workspaces", "c-install-threshold-disagree", "c-composio-connect-link"],
    },
    {
      id: "prepare-listing",
      title: "Prepare the Marketplace listing",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Reviewers check your listing, landing page, privacy policy, support page and a reason for every scope. An agent can draft the text; you publish the pages and decide what your company commits to.",
      substeps: [
        "Trim scopes to what the agent uses. Remove the legacy search:read, admin.*, identity.* and other legacy scopes, and justify any user-token *:history scope with a clear use case such as Real-time Search. The granular search:read.public, .private, .im and .mpim scopes that Real-time Search uses are not legacy search:read.",
        "If the app uses Real-time Search with user-token *:history scopes (such as channels:history on the search path), open Event Subscriptions and remove the user-level message events message.channels, message.groups, message.im and message.mpim: Slack says such an app should not subscribe to them. Fetch context with Real-time Search when a user asks instead.",
        "Write one sentence per scope saying how your app uses it.",
        "Publish a public landing page (not behind a login) with an install path that starts your Composio connect flow, and a link to the privacy policy.",
        "Publish a privacy policy that says what data you collect, how you use it, how long you keep it, and how people can access or delete it.",
        "Publish a support page that needs no extra account; answer support requests within Slack's expected time.",
        "Fill in the AI disclosures: model, data retention, data tenancy and data residency, plus a disclaimer that answers may be inaccurate.",
      ],
      links: [
        { label: "Slack: Marketplace guidelines and requirements", url: SLACK_GUIDELINES },
        { label: "Slack: Marketplace review guide", url: SLACK_REVIEW },
      ],
      effortMinutes: { min: 240, max: 960, claimId: "c-effort-listing" },
      agentPrompt:
        "Draft a Slack Marketplace submission for my agent app using https://docs.slack.dev/slack-marketplace/slack-marketplace-app-guidelines-and-requirements and https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide. Produce: a short description of 10 words or fewer, a long description with an AI accuracy disclaimer, one sentence per scope explaining how the app uses it (flag any scope Slack lists as legacy/restricted, such as search:read or admin.*; the granular search:read.public, search:read.private, search:read.im and search:read.mpim scopes used by the Real-time Search API are not legacy search:read, so keep them if the app uses Real-time Search; and if the app requests user-token *:history scopes for Real-time Search, list any user-level message event subscriptions to remove: message.channels, message.groups, message.im, message.mpim), a landing page outline, a privacy policy draft covering data collected, use, retention period, access/deletion requests and a contact email, a support page draft, and the AI disclosures (model, retention, tenancy, residency). Mark every place where I must confirm a fact about my company.",
      claimIds: ["c-listing-checklist", "c-scope-rules", "c-ai-rules", "c-rts", "c-rts-no-message-events", "c-composio-connect-link"],
    },
    {
      id: "submit-listing",
      title: "Record the review demo and submit",
      actor: "you",
      gate: "none",
      detail:
        "New submissions need a demo video for the reviewers and a way for them to install the app themselves. The Marketplace Agreement takes effect when you press submit.",
      substeps: [
        "Record a demo of the full install and OAuth flow, setup, end-to-end use and uninstall. No code editors or marketing intros.",
        "Create test accounts reviewers can use. They cannot log in to your Slack workspaces, so give them a way to install the app.",
        "Fill in Testing Information, check the estimated review time shown on the submission page, and submit from your app settings.",
      ],
      links: [
        { label: "Slack: Marketplace review guide", url: SLACK_REVIEW },
        { label: "Slack: Your Apps (submission page)", url: "https://api.slack.com/apps" },
      ],
      effortMinutes: { min: 60, max: 180, claimId: "c-effort-listing" },
      claimIds: ["c-listing-checklist", "c-list-intent-grace"],
    },
    {
      id: "preliminary-review",
      title: "Slack preliminary review",
      actor: "provider",
      gate: "review",
      detail:
        "Slack checks your listing information, links and scope reasons, and may install the app to see that OAuth works. Every requested change must be made before the functional review starts.",
      substeps: [
        "Wait for feedback.",
        "Fix everything Slack asks for in one go: each resubmission at this stage resets your place in the queue.",
      ],
      links: [{ label: "Slack: The preliminary review", url: "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide#preliminary" }],
      wait: {
        min: null,
        max: { value: 10, unit: "business-days" },
        known: true,
        claimIds: ["c-review-timeline"],
      },
      ifBlocked: [
        {
          symptom: "Your submission comes back with feedback or missing information.",
          cause: "Listing, links, scope reasons or install access did not meet the guidelines.",
          fix: "Address all feedback before resubmitting; each resubmission in this stage restarts your place in the queue.",
          claimIds: ["c-review-timeline", "c-listing-checklist"],
        },
      ],
      claimIds: ["c-review-timeline"],
    },
    {
      id: "functional-review",
      title: "Slack functional review",
      actor: "provider",
      gate: "review",
      detail:
        "A reviewer installs and tests the app and gives feedback on its functionality and scopes. Slack says it cannot skip or speed up review to match your launch date.",
      substeps: [
        "Answer reviewer feedback; your place in the queue is kept when you resubmit at this stage.",
        "Once approved, publish when you choose. The live version is then locked until you submit changes for review.",
      ],
      links: [{ label: "Slack: The functional review", url: "https://docs.slack.dev/slack-marketplace/slack-marketplace-review-guide#functional" }],
      wait: {
        min: null,
        max: { value: 10, unit: "weeks" },
        known: true,
        claimIds: ["c-review-timeline"],
      },
      ifBlocked: [
        {
          symptom: "The reviewer rejects a scope.",
          cause: "Slack is unlikely to approve broad message-history access through user tokens, or legacy scopes such as search:read, without a clear use case.",
          fix: "Remove the scope or explain the specific feature that needs it, and show it in the demo video.",
          claimIds: ["c-scope-rules"],
        },
        {
          symptom: "Your launch date is before the review will finish.",
          cause: "Slack does not expedite reviews.",
          fix: "Submit as early as you can and launch before approval: posting and capped history reads (1 request per minute, 15 messages per call) work on your unlisted app while the review runs, and you may charge while you intend to list. Don't add user-level message events back while the review runs if your submission uses Real-time Search with user-token *:history scopes.",
          claimIds: ["c-review-timeline", "c-unlisted-history-cap", "c-list-intent-grace", "c-rts-no-message-events"],
        },
      ],
      claimIds: ["c-review-timeline", "c-scope-rules"],
    },
  ],

  claims: [
    // ---- Slack: rate limits ----
    {
      id: "c-unlisted-history-cap",
      text:
        "Since 29 May 2025, new installs of commercially distributed apps that are not in the Slack Marketplace get 1 request per minute and at most 15 objects per call on conversations.history and conversations.replies, while internal apps keep 50+ requests per minute and 1,000 messages per call.",
      label: "official",
      sources: [
        {
          url: SLACK_CHANGELOG_RATE,
          quote:
            "This rate limit reduction will apply only to applications that are commercially distributed outside of the Marketplace (also called “unlisted” apps). It will immediately impact affect new unlisted applications and new installations of existing unlisted non-Marketplace applications.",
          fetchedAt: F,
        },
        {
          url: SLACK_CHANGELOG_RATE,
          quote: "The new rate limits will be updated to allow 1 request per minute and will return a maximum of 15 objects per request.",
          fetchedAt: F,
        },
        {
          url: SLACK_CHANGELOG_RATE,
          quote:
            "Internal customer-built applications are not impacted by these changes and continue to have a rate limit of 1,000 messages per request at 50+ requests per minute.",
          fetchedAt: F,
        },
        {
          url: SLACK_CHANGELOG_RATE,
          quote: "such as the Events API or the forthcoming Real-time Search API",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-history-tier-disagree",
      text:
        "The conversations.history and conversations.replies reference pages still list Tier 3 (50+ per minute), while the 2025 changelog moves both to Tier 1 (1 request per minute, 15 objects) for unlisted commercially distributed apps.",
      label: "docs-disagree",
      sources: [
        { url: SLACK_HISTORY, quote: "Tier 3: 50+ per minute ... Maximum of 999", fetchedAt: F },
        { url: SLACK_REPLIES, quote: "Tier 3: 50+ per minute", fetchedAt: F },
        {
          url: SLACK_CHANGELOG_RATE,
          quote:
            "The rate limits for both the conversations.history and conversations.replies API methods are changing from Tier 3 to Tier 1 for commercially distributed apps that are not approved for the Slack Marketplace",
          fetchedAt: F,
        },
      ],
    },

    // ---- Slack: terms ----
    {
      id: "c-terms-commercial",
      text:
        "Slack's API Terms (effective 10 October 2025) forbid commercially distributing a Slack app without a separate agreement, which for most apps means submitting to the Marketplace and agreeing to the Marketplace Agreement; they define commercial distribution broadly and exempt apps built for a single third party.",
      label: "official",
      sources: [
        {
          url: SLACK_TERMS,
          quote:
            "You may not Commercially Distribute an Application that integrates with the Slack APIs unless you are authorized to do so under a separate agreement with Slack or our parent company, Salesforce.",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote:
            "we mean any situation where your Application integrates with Slack APIs and users could pay fees for your product, service, or features—whether it's a direct charge to access the App, a 'freemium' model where some features are gated, or a free App that connects to a paid product or service.",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote:
            "For most Applications, obtaining a separate agreement that authorizes Commercial Distribution simply means submitting to our Marketplace and agreeing to the Marketplace Agreement.",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote:
            "These restrictions do not apply if your Application and any products or services connected to it were created for use only by a single third party.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-terms-api-data",
      text:
        "For apps used outside your own organisation, the API Terms require explicit authorization from each installing organisation, limit use and retention of Slack data to the minimum needed, and forbid training a large language model on it, bulk-exporting messages and files (unless a separate agreement allows it, e.g. the Discovery API), and using one organisation's data to benefit another.",
      label: "official",
      sources: [
        {
          url: SLACK_TERMS,
          quote:
            "If you offer your Application for use by others outside your organization, you must obtain explicit authorization from the organization installing your Application for the use, processing, and storage of API Data.",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote:
            "You must limit your use, processing, and retention of API Data from others outside your organization to the minimum necessary to develop, test, operate, and support your Application's functionality",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote:
            "As the provider of an Application offered for use outside your organization, you may not: (A) use API Data to train a large language model; (B) bulk export Slack message and file data except where expressly allowed by an additional agreement, such as by Applications using the Discovery API",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote: "(C) use data collected from one organization to directly benefit a different organization or any third party.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-commercial-judgment",
      text:
        "Treat an agent that connects to customers' Slack workspaces as commercially distributed, so a terms agreement gates it.",
      label: "estimate",
      estimateReason:
        "The rate-limit changelog uses 'commercially distributed' without defining it. The API Terms define it broadly (any app where users could pay, including a free Slack app tied to a paid product) and exempt apps built for a single third party. Whether a particular agent product falls inside is a judgment until Slack or your lawyer confirms it; most paid agent products will.",
    },
    {
      id: "c-list-intent-grace",
      text:
        "The Slack Marketplace Agreement takes effect when you submit for review, and apps that intend to list may charge and offer paid plans before approval, including while working toward the install minimum.",
      label: "official",
      sources: [
        {
          url: SLACK_GUIDELINES,
          quote:
            "The Slack Marketplace Agreement takes effect when you submit your app for review, and no separate agreement is required.",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote:
            "If you intend to list your app in the Slack Marketplace, you may charge for it and offer paid plans before it's approved, including while you work toward the minimum installation requirement.",
          fetchedAt: F,
        },
      ],
    },

    // ---- Slack: distribution and OAuth ----
    {
      id: "c-public-distribution",
      text:
        "A new Slack app installs only in its own workspace; to let other workspaces install it you complete the Manage Distribution checklist and click Activate Public Distribution, which Slack frames as suited to pilots, and some workspaces only allow admin-approved or Marketplace-listed apps.",
      label: "official",
      sources: [
        {
          url: SLACK_DISTRIBUTION,
          quote:
            "Undistributed apps exist on a single workspace and can use the full range of app capabilities, but they can't be distributed to other workspaces.",
          fetchedAt: F,
        },
        {
          url: SLACK_DISTRIBUTION,
          quote:
            "Scroll to Share Your App with Other Workspaces within the Manage Distribution section ... Ensure all items in the supplied checklist are completed ... Click Activate Public Distribution",
          fetchedAt: F,
        },
        {
          url: SLACK_DISTRIBUTION,
          quote:
            "Distributing your unlisted app is perfect for when you want to test out your app by running a pilot for early customers; however, apps intended for commercial distribution should be submitted and approved for listing in the Slack Marketplace.",
          fetchedAt: F,
        },
        {
          url: SLACK_DISTRIBUTION,
          quote:
            "Some workspaces will restrict app installation so that only workspace administrators can provide authorization. Other workspaces may only allow the installation of apps officially listed in the Slack Marketplace.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-redirect-rules",
      text:
        "Slack Redirect URLs must use HTTPS, cannot contain '#', and the redirect_uri sent must match or be a subdirectory of a saved Redirect URL.",
      label: "official",
      sources: [
        { url: SLACK_OAUTH, quote: "A Redirect URL must also use HTTPS.", fetchedAt: F },
        {
          url: SLACK_OAUTH,
          quote: "must match or be a subdirectory of a Redirect URL configured under App Management ... A Redirect URL can not contain an anchor",
          fetchedAt: F,
        },
      ],
    },

    // ---- Slack: Marketplace ----
    {
      id: "c-min-workspaces",
      text:
        "Slack blocks Marketplace submissions from apps installed on fewer than 10 active workspaces (used in the past 28 days), and since July 2026 the app must stay at 10 or more for the whole review.",
      label: "official",
      sources: [
        {
          url: SLACK_REVIEW,
          quote:
            "Your app has been installed on 10 or more active workspaces and the service has been tested on those workspaces in accordance with the above bullet. An active workspace is a workspace that has been used in the past 28 days.",
          fetchedAt: F,
        },
        {
          url: SLACK_REVIEW,
          quote: "apps that do not meet this requirement will be blocked from submitting to the Marketplace",
          fetchedAt: F,
        },
        {
          url: SLACK_CL_INSTALL,
          quote: "Your app needs to stay at 10 or more installed workspaces throughout the entire duration of the review",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-install-threshold-disagree",
      text:
        "The review guide makes 10 active workspaces a hard requirement to submit, while the guidelines and the November 2026 changelog only call an app unsuitable or low-usage when it has fewer than 10 active workspaces and fewer than 20 monthly active users.",
      label: "docs-disagree",
      sources: [
        {
          url: SLACK_REVIEW,
          quote: "Your app has been installed on 10 or more active workspaces",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote:
            "are installed on less than 10 active workspaces and have less than 20 monthly active users. Active workspaces are workspaces that have been used in the past 28 days (and that are not sandboxes).",
          fetchedAt: F,
        },
        {
          url: SLACK_CL_LOWUSAGE,
          quote:
            "Slack Marketplace submissions that meet the low-usage criteria will not be reviewed. ... is installed on fewer than 10 active workspaces, and ... has fewer than 20 monthly active users ... unable to resubmit for 30 days",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-review-timeline",
      text:
        "Slack's preliminary review takes up to 10 business days and the functional review up to 10 weeks for new submissions; Slack will not skip or speed up review, and resubmitting during the preliminary stage resets your place in the queue.",
      label: "official",
      sources: [
        {
          url: SLACK_REVIEW,
          quote:
            "Currently, the preliminary part of the review takes up to 10 business days to receive feedback, while the functional review takes up to 10 weeks for new submissions and 6 weeks for published apps resubmitting changes.",
          fetchedAt: F,
        },
        {
          url: SLACK_REVIEW,
          quote: "We are unable to skip or accelerate the review process in order to coordinate with your launch",
          fetchedAt: F,
        },
        {
          url: SLACK_REVIEW,
          quote: "During this part of the review, your place in the queue is reset each time you resubmit.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-scope-rules",
      text:
        "Marketplace apps must not request legacy or broad scopes such as search:read, Slack is unlikely to approve user-token *:history scopes without a clear use case, user-token scopes are only for actions performed from the user's perspective (use the bot token otherwise), and Slack returns submissions that use user-token scopes unnecessarily.",
      label: "official",
      sources: [
        {
          url: SLACK_REVIEW,
          quote:
            "does not request legacy/restricted scopes, scopes that provide extensive access to workspace data, or coded workflow scopes ... search:read",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote:
            "We are unlikely to approve broad access to workspace message/file data (e.g. user token *:history scopes) without a clear use case that requires them",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote:
            "Use of user token scopes should only be used when your app is acting as your authenticating user and action needs to be performed from the user's perspective",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote: "We will return submissions where user token scopes are being used unnecessarily.",
          fetchedAt: F,
        },
        {
          url: SLACK_REVIEW,
          quote: "use the bot token unless you need to act on behalf of a specific user",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-indexing-unsuitable",
      text:
        "Slack lists apps that export or back up message data as unsuitable for the Marketplace, is unlikely to approve user-token *:history scopes without a use case such as Real-time Search or MCP server functionality, and says bulk downloads of customers' conversations for indexing put sensitive data and access controls at risk.",
      label: "official",
      sources: [
        {
          url: SLACK_GUIDELINES,
          quote: "Some apps are unsuitable for the Slack Marketplace, including apps that: ... export or backup message data.",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote:
            "We are unlikely to approve broad access to workspace message/file data (e.g. user token *:history scopes) without a clear use case that requires them, such as Real-time Search or MCP server functionality",
          fetchedAt: F,
        },
        {
          url: SLACK_CHANGELOG_RATE,
          quote:
            "bulk downloads of customers' conversational data for indexing and querying pose risks of exposing sensitive information and undermining Slack access controls, such as private channel membership.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-rts",
      text:
        "Slack released the Real-time Search API on 17 February 2026: assistant.search.context searches a workspace at query time with granular search:read.public (required), search:read.private, .im and .mpim scopes; it is only for Marketplace-listed and internal apps, its results must not be stored or copied, and the API Terms forbid third-party apps from building persistent copies or indexes from it.",
      label: "official",
      sources: [
        {
          url: SLACK_RTS,
          quote: "No unlisted distributed apps allowed ... The RTS API is available for directory-published apps and internal apps only.",
          fetchedAt: F,
        },
        {
          url: SLACK_RTS,
          quote:
            "You must not store or copy any of the data retrieved from this API. You may not use any of this data for training. You may not use this API to scrape data in a workspace that is unrelated to user queries.",
          fetchedAt: F,
        },
        {
          url: SLACK_CL_RTS,
          quote:
            "We're excited to announce the release of not one, but _two_, major components ... the Slack Model Context Protocol (MCP) server and the Real-time Search (RTS) API!",
          fetchedAt: F,
        },
        {
          url: SLACK_CL_RTS,
          quote:
            "This API allows users to access Slack data through a secure search interface, enabling third-party applications to retrieve relevant Slack data without storing customer information on external servers.",
          fetchedAt: F,
        },
        {
          url: SLACK_CL_RTS,
          quote:
            "The `assistant.search.context` API method moved away from the single `search:read` scope to a set of granular `search:read.*`scopes: ... `search:read.public` (required) - for public channel access",
          fetchedAt: F,
        },
        {
          url: SLACK_TERMS,
          quote:
            "When using these APIs as a third-party Application provider, you may not create persistent copies, archives, indexes, or long-term data stores of other organizations’ API Data.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-rts-no-message-events",
      text:
        "Slack's Real-time Search page says an app that requests user-token *:history scopes to support Real-time Search call patterns should not subscribe to any user-level message events, such as message.channels, message.groups, message.im and message.mpim.",
      label: "official",
      sources: [
        {
          url: SLACK_RTS,
          quote:
            "if the app is requesting the user token `*:history` scopes to support RTS call patterns, the app should not be subscribed to any user-level message event subscriptions (e.g. `message.channels`, `message.groups`, `message.im`, `message.mpim`).",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-ai-rules",
      text:
        "Marketplace apps must not use Slack data to train LLMs, apps with the Agent or Assistant experience must not store Slack data (store metadata and fetch in real time), and AI apps must disclose model and data handling in the submission.",
      label: "official",
      sources: [
        { url: SLACK_GUIDELINES, quote: "use Slack data to train Large Language Models (LLMs).", fetchedAt: F },
        {
          url: SLACK_GUIDELINES,
          quote: "If your app has the Agent or Assistant messaging experience enabled, here are some things to keep in mind",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote: "store any Slack data you obtain. Store metadata instead and pull in data in real time if needed, i.e. zero-copy.",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote:
            "disclose the following AI-related information in the relevant fields in the Security & Compliance section of your submission",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-listing-checklist",
      text:
        "A new Marketplace submission needs a demo video of install, OAuth, setup, use and uninstall, a way for reviewers to install the app themselves, a public landing page, a privacy policy, and support that answers within 2 business days.",
      label: "official",
      sources: [
        {
          url: SLACK_REVIEW,
          quote:
            "A short video demo is required for new submissions and for updates that add functionality or scopes. For a new submission, it should include a video showing the full installation and OAuth flow, set-up process, and end-to-end functionality, including uninstallation.",
          fetchedAt: F,
        },
        {
          url: SLACK_REVIEW,
          quote:
            "We cannot access any Slack workspaces (even created for testing), so please make sure to provide us with a way to install the app ourselves",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote: "landing page needs to be publicly accessible (i.e. not behind a login)",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote: "All Slack Marketplace apps must include a clear privacy policy that details how third-party data is handled",
          fetchedAt: F,
        },
        {
          url: SLACK_GUIDELINES,
          quote: "We expect support requests to receive a response within 2 business days",
          fetchedAt: F,
        },
      ],
    },

    // ---- Composio ----
    {
      id: "c-composio-user-scopes",
      text:
        "Composio's Slack toolkit acts as the connecting user, so its scopes go under User Token Scopes, and some of its default scopes such as search:read exist only as user scopes; the Slackbot toolkit is for posting as a bot.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SLACK,
          quote:
            "add the scopes your auth config will request. The Slack toolkit acts as the connecting user, and some default scopes, such as `search:read`, exist only as user scopes.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "For a bot that posts as itself, use the [Slackbot](/toolkits/slackbot) toolkit instead.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-own-app-flow",
      text:
        "To use your own Slack app, choose Your Own Credentials in the Composio auth config, paste the Client ID and Client Secret, add every requested scope to the Slack app too, and confirm the connected account shows Active.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SLACK,
          quote:
            "Under **Credentials**, choose **Your Own Credentials** and paste the Client ID and Client Secret. Keep the redirect URI as the value you added in Slack.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "Every scope the auth config requests must also be added to the Slack app, or users see scope errors.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "Confirm the account shows **Active** on the auth config's **Accounts** tab.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-managed-apps",
      text:
        "Composio's managed Slack auth needs no setup and requests a broad default scope set; of its two managed apps, Slack approved Standard (higher rate limits, no message triggers), while Legacy is unapproved, gets lower limits and shows the 'not listed in the Marketplace' warning.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SLACK,
          quote:
            "Slack has two managed apps. Slack has approved Standard and gives it higher rate limits, but it does not receive the four message triggers. Legacy is not approved by Slack and gets lower rate limits, but it receives every Slack trigger. Use Standard unless you need message triggers.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "With Composio managed auth, that means the Legacy managed app. The Standard managed app is approved by Slack.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "Composio-managed auth works without any setup: create a Slack auth config, choose **Composio Managed**, and connect.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote:
            "The default auth config requests a broad set covering channels, groups, DMs, chat, files, reactions, pins, reminders, search, usergroups, and users.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote:
            "The Standard managed app does not receive the four message triggers. Use the Legacy managed app or your own Slack app for those.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "Slack has two managed apps with different rate limits and triggers. See [Slack managed apps](/toolkits/managed-auth#slack-managed-apps) to pick one.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-redirect-disagree",
      text:
        "Composio's Slack page says to register https://backend.composio.dev/api/v1/auth-apps/add, while its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and set it explicitly as oauth_redirect_uri; the dashboard shows the value to use.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_SLACK,
          quote:
            "enter `https://backend.composio.dev/api/v1/auth-apps/add`, click **Add**, then **Save URLs**. It must exactly match the auth config's `oauth_redirect_uri` field.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_WHITELABEL,
          quote:
            "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio. Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote: "For OAuth toolkits, the dashboard shows the redirect URI to add in the provider's developer portal.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-trigger-credentials",
      text:
        "Composio's Slack toolkit page says to copy and paste the Verification Token if you use Slack triggers (its screenshot shows the Signing Secret), while its custom OAuth webhooks page says triggers on your own Slack app need the Signing Secret and an App-Level Token instead.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_SLACK,
          quote: "Copy the **Client ID**, **Client Secret**, and, if you'll use Slack triggers, the **Verification Token**.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "Paste the **Verification Token** if you need Slack triggers, choose the scopes, and click **Create Auth Config**.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_SLACK,
          quote: "Slack Basic Information App Credentials with Client ID, Client Secret and Signing Secret",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_WEBHOOKS,
          quote:
            "For Slack, collect the **Signing Secret** from your app's Basic Information page and an **App-Level Token** (`xapp-...`) with the `authorizations:read` scope.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-own-app-triggers",
      text:
        "For Composio triggers on your own Slack app, you save the Signing Secret and an App-Level Token on a Composio webhook endpoint and paste its URL under Event Subscriptions → Request URL; Composio checks every Slack event with HMAC-SHA256 and rejects requests with 400 until a secret is saved, and Slack may disable the URL after about 36 hours of failures.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_WEBHOOKS,
          quote:
            "For Slack, collect the **Signing Secret** from your app's Basic Information page and an **App-Level Token** (`xapp-...`) with the `authorizations:read` scope.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_WEBHOOKS,
          quote: "Every inbound event is signature-checked at ingress before any trigger fires: ... **HMAC-SHA256** for Slack",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_WEBHOOKS,
          quote:
            "**App-level token**: Slack app → Basic Information → App-Level Tokens, with scope `authorizations:read`. Required for direct messages, private channels, and reactions. Omit it if you only need public-channel events.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_WEBHOOKS,
          quote:
            "If the provider posts to the URL without a secret on the endpoint, every request fails with `400`, and the provider may auto-disable the endpoint after a window of consecutive failures (Slack: ... 36 hours).",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_WEBHOOKS,
          quote: "Paste the `webhook_url` from step 2 into the provider's app dashboard: ... **Slack** → Event Subscriptions → Request URL",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-verification-token-deprecated",
      text:
        "Slack's Marketplace guidelines say apps must verify Slack's requests with signed secrets or mutual TLS, not verification tokens, which are deprecated.",
      label: "official",
      sources: [
        {
          url: SLACK_GUIDELINES,
          quote:
            "These methods should be used instead of verification tokens, an older form of request authentication which is now deprecated.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-connect-link",
      text:
        "Your product connects each user through Composio: a session created with your auth config ID in authConfigs calls authorize (or, without a session, connectedAccounts.link with the auth config ID), and you send the browser to the returned redirect URL.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_WHITELABEL,
          quote:
            "Persist `request.id` with the authenticated user's connection attempt, then send the browser to `request.redirectUrl`. Without a session, use `connectedAccounts.link(userId, authConfigId, { callbackUrl })` or the cURL example above.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote: "A session uses your config only when you pass its ID to `authConfigs`, keyed by toolkit.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-rts-tool",
      text:
        "Composio's SLACK toolkit exposes Slack's Real-time Search API as the SLACK_ASSISTANT_SEARCH_CONTEXT tool.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_SLACK,
          quote:
            "**Slug:** `SLACK_ASSISTANT_SEARCH_CONTEXT` ... Search Slack messages, files, channels, and users via the Real-time Search API, with content-type and conversation filters and pagination.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-composio-switch-cost",
      text:
        "Composio's managed app is shared with other Composio customers, and moving to your own app means every existing user reconnects and their triggers are recreated, because tokens belong to the client ID that issued them.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MANAGED_VS_CUSTOM,
          quote:
            "A Composio-managed app works in production. Its OAuth app is shared with other Composio customers, so you may run into shared provider rate limits as your usage grows.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_MIGRATE,
          quote:
            "Existing users must reconnect. A provider issues OAuth tokens to a specific client ID, so tokens granted to Composio's app only work with Composio's app.",
          fetchedAt: F,
        },
        {
          url: COMPOSIO_MIGRATE,
          quote: "Trigger instances belong to a connected account, so each reconnected user needs new triggers too.",
          fetchedAt: F,
        },
      ],
    },

    // ---- Slack: the raw OAuth flow ----
    {
      id: "c-oauth-endpoints",
      text:
        "For user tokens only, Slack documents a user-token flow: send the user to https://slack.com/oauth/v2_user/authorize with the scopes in scope as a comma-separated list, then exchange the code with a form-encoded POST to https://slack.com/api/oauth.v2.user.access, which Slack calls compliant with the OAuth 2.0 RFC; Slack's authorization-server metadata for these endpoints lists response type code.",
      label: "official",
      sources: [
        {
          url: SLACK_OAUTH,
          quote:
            "To initiate a user-specific flow, redirect users to the `v2_user` authorization endpoint: `https://slack.com/oauth/v2_user/authorize?client_id=YOUR_CLIENT_ID&scope=chat:write,channels:history`",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH,
          quote:
            "Once you have the temporary authorization code, you must exchange it using the [`oauth.v2.user.access`](https://docs.slack.dev/reference/methods/oauth.v2.user.access) API method. This method is compliant to the OAuth 2.0 RFC.",
          fetchedAt: F,
        },
        { url: SLACK_MCP, quote: "Authorization endpoint for Slack user tokens: `https://slack.com/oauth/v2_user/authorize`", fetchedAt: F },
        { url: SLACK_MCP, quote: "Token endpoint for Slack user tokens: `https://slack.com/api/oauth.v2.user.access`", fetchedAt: F },
        {
          url: SLACK_OAUTH_USER_ACCESS,
          quote:
            "The method was called via a `POST` request with `Content-Type``application/x-www-form-urlencoded` or `multipart/form-data`, but the form data was either missing or syntactically invalid.",
          fetchedAt: F,
        },
        { url: SLACK_MCP_AS_META, quote: "\"response_types_supported\":[\"code\"]", fetchedAt: F },
      ],
    },
    {
      id: "c-oauth-flow-choice",
      text:
        "Slack's install guide says to use oauth.v2.user.access when you only need user tokens, but in the same section says to use oauth.v2.access unless your client cannot pass both scope sets in one request (it writes the user parameter as scope_user; the authorize parameter is user_scope); the oauth.v2.user.access error list also still says a flow must start at /oauth/v2/authorize.",
      label: "docs-disagree",
      sources: [
        {
          url: SLACK_OAUTH,
          quote: "The `oauth.v2.user.access` endpoint should be used in scenarios where: ... You only need user tokens, not bot tokens",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH,
          quote: "Use the `oauth.v2.access` API method unless your client cannot support passing `scope` and `scope_user` in the same request.",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH_USER_ACCESS,
          quote: "This method is used to initiate the OAuth flow using just user scopes (no bot scopes).",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH_USER_ACCESS,
          quote:
            "The OAuth flow was initiated on an incorrect version of the authorization url. The flow must be initiated via /oauth/v2/authorize",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-response",
      text:
        "oauth.v2.user.access generates a user token by default following the standard OAuth spec, while the standard flow's oauth.v2.access puts user tokens under authed_user; both report errors as \"ok\": false, so callers must always check the ok field.",
      label: "official",
      sources: [
        {
          url: SLACK_OAUTH,
          quote:
            "API method generates a user token by default following the standard OAuth spec and works out-of-the-box with [MCP](https://docs.slack.dev/ai/slack-mcp-server) authorization flows.",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH,
          quote: "If you requested scopes for a user token, you'll find them with a user access token under the `authed_user` property.",
          fetchedAt: F,
        },
        { url: SLACK_OAUTH_USER_ACCESS, quote: "Callers should always check the value of the `ok` parameter in the response.", fetchedAt: F },
      ],
    },
    {
      id: "c-oauth-client-auth",
      text:
        "Slack's authorization-server metadata for the user-token endpoints lists client_secret_post (client ID and secret as form fields) as the token endpoint's auth method, and its install guide sends them as form fields too; the oauth.v2.access page instead strongly recommends HTTP Basic.",
      label: "official",
      sources: [
        { url: SLACK_MCP_AS_META, quote: "\"token_endpoint_auth_methods_supported\":[\"client_secret_post\"]", fetchedAt: F },
        { url: SLACK_MCP, quote: "You'll need to use your app's `client_id` and `client_secret` for Slack OAuth.", fetchedAt: F },
        {
          url: SLACK_OAUTH,
          quote: "curl -F code=1234 -F client_id=3336676.569200954261 -F client_secret=ABCDEFGH https://slack.com/api/oauth.v2.access",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH_ACCESS,
          quote: "We strongly recommend supplying the Client ID and Client Secret using the HTTP Basic authentication scheme",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-code-exchange",
      text:
        "The user-token flow returns a temporary code to your redirect_uri just like the standard flow; that code expires after ten minutes, and the redirect_uri sent to the token endpoint must match the one in the original request.",
      label: "official",
      sources: [
        {
          url: SLACK_OAUTH,
          quote: "After approval, Slack redirects back to your `redirect_uri` with a temporary `code`, just like the standard flow.",
          fetchedAt: F,
        },
        { url: SLACK_OAUTH, quote: "That's your temporary authorization code, which expires after ten minutes.", fetchedAt: F },
        {
          url: SLACK_OAUTH_USER_ACCESS,
          quote: "Value passed for `redirect_uri` did not match the `redirect_uri` in the original request.",
          fetchedAt: F,
        },
      ],
    },
    {
      id: "c-oauth-token-rotation",
      text:
        "Slack tokens never expire unless you turn on token rotation; with rotation, access tokens expire every 12 hours, you refresh them with grant_type=refresh_token (the user-token endpoint's metadata lists the refresh_token grant, and Slack's rotation guide refreshes user and bot tokens through oauth.v2.access), every refresh token works once, and rotation cannot be turned off again.",
      label: "official",
      sources: [
        { url: SLACK_OAUTH, quote: "OAuth tokens do not expire.", fetchedAt: F },
        {
          url: SLACK_TOKEN_ROTATION,
          quote: "Without token rotation, the access token never expires. With token rotation, it expires every 12 hours.",
          fetchedAt: F,
        },
        { url: SLACK_TOKEN_ROTATION, quote: "Token rotation may not be turned off once it's turned on", fetchedAt: F },
        {
          url: SLACK_TOKEN_ROTATION,
          quote:
            "Persist the `refresh_token` from every response. The previous token stops working as soon as it is redeemed, so an app that keeps reusing its original refresh token will fail on the second refresh.",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH_ACCESS,
          quote:
            "When you use `grant_type=refresh_token` and pass your `refresh_token` as an argument, this method _refreshes_ an access token, whether bot or user.",
          fetchedAt: F,
        },
        { url: SLACK_MCP_AS_META, quote: "\"grant_types_supported\":[\"authorization_code\",\"refresh_token\"", fetchedAt: F },
      ],
    },
    {
      id: "c-oauth-pkce",
      text:
        "Slack supports PKCE (S256) as an optional security feature meant for public clients such as desktop and mobile apps: turning it on marks the app as a public client for good, refresh tokens then expire in 30 days, and an app that is not allowed to use PKCE gets pkce_not_allowed.",
      label: "official",
      sources: [
        {
          url: SLACK_PKCE,
          quote:
            "Proof Key for Code Exchange, or PKCE, is an optional security feature that is part of the OAuth standard",
          fetchedAt: F,
        },
        {
          url: SLACK_PKCE,
          quote:
            "PKCE allows the OAuth flow to be used securely on public clients, like desktop and mobile applications.",
          fetchedAt: F,
        },
        {
          url: SLACK_PKCE,
          quote: "Enabling PKCE marks your app as a public client, which is is a one-way operation. It cannot be disabled without contacting Slack support.",
          fetchedAt: F,
        },
        {
          url: SLACK_PKCE,
          quote: "Note that if PKCE is enabled, all refresh tokens issued to your app will expire in 30 days instead of lasting indefinitely.",
          fetchedAt: F,
        },
        { url: SLACK_OAUTH_USER_ACCESS, quote: "`pkce_not_allowed` The app is not allowed to use the PKCE flow.", fetchedAt: F },
        { url: SLACK_MCP_AS_META, quote: "\"code_challenge_methods_supported\":[\"S256\"]", fetchedAt: F },
      ],
    },
    {
      id: "c-oauth-auth-test",
      text:
        "auth.test (POST https://slack.com/api/auth.test) needs no scopes and returns who the token belongs to (user, user_id, team, team_id, workspace url); Slack prefers the token in the Authorization: Bearer header.",
      label: "official",
      sources: [
        { url: SLACK_AUTH_TEST, quote: "POST https://slack.com/api/auth.test ... Scopes No scopes required", fetchedAt: F },
        {
          url: SLACK_AUTH_TEST,
          quote: "This method checks authentication and tells \"you\" who you are, even if you might be a bot.",
          fetchedAt: F,
        },
        {
          url: SLACK_OAUTH,
          quote:
            "The best way to communicate your access tokens — also known as bearer tokens — to Slack is by presenting them in a request's `Authorization` HTTP header",
          fetchedAt: F,
        },
      ],
    },

    // ---- Effort estimates ----
    {
      id: "c-effort-setup",
      text: "Each setup step in the Slack and Composio consoles takes about 5–20 minutes for someone doing it for the first time.",
      label: "estimate",
      estimateReason:
        "Composio's Slack page breaks each step into two to four short console actions (create app, add redirect URL, add scopes, copy credentials, connect), and the distribution checklist is mostly already met when Composio hosts the HTTPS redirect. Not timed by hand.",
    },
    {
      id: "c-effort-terms",
      text: "Reading Slack's API Terms and deciding whether your agent is commercially distributed takes about 30–120 minutes, longer if a lawyer reviews it.",
      label: "estimate",
      estimateReason:
        "The Commercial Distribution and API Data sections are a few paragraphs, but the decision depends on your pricing model and may need sign-off from whoever can accept legal terms. Not timed by hand.",
    },
    {
      id: "c-effort-listing",
      text:
        "A Marketplace submission takes about 4–16 hours to draft and publish (listing text, landing, privacy and support pages, scope reasons) and 1–3 hours to record the demo and set up reviewer access.",
      label: "estimate",
      estimateReason:
        "The guidelines ask for a landing page, privacy policy, support page, AI disclosures and a reason per scope; an agent can draft the text, but publishing pages and recording a full install-to-uninstall demo is manual. Teams that already have these pages need far less. Not timed by hand.",
    },
  ],

  docs: [
    {
      url: SLACK_CHANGELOG_RATE,
      title: "Rate limit changes for non-Marketplace apps",
      publisher: "Slack",
      summary: "The May 2025 change that caps history reads for unlisted apps; open it to see who is affected and what internal apps keep.",
    },
    {
      url: SLACK_TERMS,
      title: "Slack API Terms of Service",
      publisher: "Slack",
      summary: "The legal terms for any app using Slack's APIs; read the Commercial Distribution and API Data sections before selling to other workspaces.",
    },
    {
      url: SLACK_DISTRIBUTION,
      title: "App lifecycle & distribution",
      publisher: "Slack",
      summary: "How a Slack app goes from one workspace to many, including the Activate Public Distribution checklist.",
    },
    {
      url: SLACK_OAUTH,
      title: "Installing via OAuth authorization code flow",
      publisher: "Slack",
      summary: "Slack's OAuth install flow, the separate user-token flow (/oauth/v2_user/authorize and oauth.v2.user.access), and the rules a redirect URL must follow.",
    },
    {
      url: SLACK_OAUTH_ACCESS,
      title: "oauth.v2.access method",
      publisher: "Slack",
      summary: "The standard flow's token endpoint (bot and user tokens): HTTP Basic client auth, refresh with grant_type=refresh_token, and the error codes it returns.",
    },
    {
      url: SLACK_OAUTH_USER_ACCESS,
      title: "oauth.v2.user.access method",
      publisher: "Slack",
      summary: "The token endpoint of the user-token flow this page's code uses; open it for its arguments, example response and error codes.",
    },
    {
      url: SLACK_MCP,
      title: "Slack MCP server",
      publisher: "Slack",
      summary: "Slack's MCP server page; its Authentication section lists the authorization and token endpoints for Slack user tokens.",
    },
    {
      url: SLACK_MCP_AS_META,
      title: "OAuth authorization server metadata (mcp.slack.com)",
      publisher: "Slack",
      summary: "Machine-readable metadata for the user-token endpoints: the response type, grant types, client auth method and PKCE method they support.",
    },
    {
      url: SLACK_TOKEN_ROTATION,
      title: "Using token rotation",
      publisher: "Slack",
      summary: "How to opt in to expiring 12-hour access tokens and single-use refresh tokens; read it before you turn rotation on, because it cannot be turned off.",
    },
    {
      url: SLACK_PKCE,
      title: "Using PKCE",
      publisher: "Slack",
      summary: "Slack's opt-in PKCE setting for desktop and mobile (public) clients, and what turning it on changes for good.",
    },
    {
      url: SLACK_AUTH_TEST,
      title: "auth.test method",
      publisher: "Slack",
      summary: "A scope-free call that tells you whose token you hold; use it as the first call after the OAuth exchange.",
    },
    {
      url: SLACK_REVIEW,
      title: "Slack Marketplace review process",
      publisher: "Slack",
      summary: "Prerequisites, review stages and timelines, and what a submission must include; open it before you plan a listing.",
    },
    {
      url: SLACK_GUIDELINES,
      title: "Slack Marketplace guidelines and requirements",
      publisher: "Slack",
      summary: "What apps Slack will list, scope rules, AI rules, and the landing, privacy and support pages you need.",
    },
    {
      url: SLACK_RTS,
      title: "Using the Real-time Search API",
      publisher: "Slack",
      summary: "Slack's query-time search API for agents (assistant.search.context): who may use it, its search:read.* scopes, the rule that results must not be stored, and the rule against user-level message events for apps that request user-token *:history scopes for it.",
    },
    {
      url: SLACK_CL_RTS,
      title: "Announcing the Slack MCP server and Real-time Search API",
      publisher: "Slack",
      summary: "The February 2026 changelog that released the Real-time Search API and moved it to granular search:read.* scopes.",
    },
    {
      url: COMPOSIO_SLACK,
      title: "Slack toolkit",
      publisher: "Composio",
      summary: "Composio's Slack toolkit page with the bring-your-own-app steps, managed app choices and troubleshooting FAQ.",
    },
    {
      url: COMPOSIO_MANAGED_VS_CUSTOM,
      title: "Managed vs custom auth",
      publisher: "Composio",
      summary: "When to use Composio's managed OAuth app versus your own, and how to create a custom auth config.",
    },
    {
      url: COMPOSIO_WHITELABEL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary: "How your product starts a connection with your own auth config (session.authorize or connectedAccounts.link) and which redirect URI to register.",
    },
    {
      url: COMPOSIO_WEBHOOKS,
      title: "Custom OAuth webhooks",
      publisher: "Composio",
      summary: "How to make Composio triggers work on your own Slack app: a webhook endpoint with your Signing Secret and App-Level Token, pasted into Event Subscriptions.",
    },
  ],

  videos: [
    {
      youtubeId: "crQYcYYsgME",
      title: "Slack Marketplace: Choosing Scopes",
      channel: "Slack",
      official: true,
      note:
        "A three-minute video from January 2023 on the scope mistakes that slow Marketplace approval. It predates the May 2025 history rate cap and the 2026 install-threshold changes, and its links point to api.slack.com pages that now live on docs.slack.dev.",
      checkedOn: F,
    },
    {
      youtubeId: "q3SBz_eqOq0",
      title: "Setting up the app | Tasks App | Slack Platform",
      channel: "Slack",
      official: true,
      note:
        "From September 2021: a Slack developer advocate creates an app at api.slack.com/apps from an app manifest and runs Bolt code. With Composio you create the app From scratch and need no server code of your own; the Slack settings pages look different today.",
      checkedOn: F,
    },
  ],

  oauth: {
    authorizeUrl: "https://slack.com/oauth/v2_user/authorize",
    tokenUrl: "https://slack.com/api/oauth.v2.user.access",
    scopeParam: "scope",
    scopeSeparator: "comma",
    okField: "ok",
    extraAuthorizeParams: {},
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "optional",
    pkce: "no",
    firstCall: {
      method: "POST",
      url: "https://slack.com/api/auth.test",
      what: "the connected user's name and ID and the workspace's name, ID and URL (no scopes needed)",
    },
    notes: [
      "This is Slack's user-token flow (/oauth/v2_user/authorize, then oauth.v2.user.access), which Slack's install guide says to use when you only need user tokens: the scopes go in scope and the user token comes back the standard OAuth way. If you also need a bot token, use the standard flow instead (/oauth/v2/authorize with user scopes in user_scope, then oauth.v2.access), where the user token is at authed_user.access_token, not the top-level access_token.",
      "Slack reports failures with \"ok\": false in the JSON body, so the HTTP status check below is not enough: also check that the body's ok field is true, on the token response and on every API call.",
      "The code expires after ten minutes, and the redirect_uri you send to oauth.v2.user.access must match the one in the authorize URL. Slack only redirects to a Redirect URL saved under OAuth & Permissions, and it must use HTTPS.",
      "Slack's metadata for this token endpoint lists client_secret_post, so the code sends client_id and client_secret as form fields. The standard flow's oauth.v2.access page recommends HTTP Basic instead.",
      "Slack tokens never expire unless you turn on token rotation under OAuth & Permissions. With rotation, access tokens last 12 hours, each refresh token works once (store the new one every time), and rotation cannot be turned off again. Slack's rotation guide sends refreshes to oauth.v2.access, which refreshes user tokens too, if the refresh below is refused.",
      "pkce is \"no\" here only because this is server code: Slack does support PKCE (S256), but as an opt-in setting for desktop and mobile apps. Turning it on makes your app a public client for good and makes refresh tokens expire in 30 days, and an app not allowed to use PKCE gets pkce_not_allowed if it sends code_verifier.",
    ],
    claimIds: [
      "c-oauth-endpoints",
      "c-oauth-flow-choice",
      "c-oauth-client-auth",
      "c-oauth-response",
      "c-oauth-code-exchange",
      "c-oauth-token-rotation",
      "c-oauth-pkce",
      "c-oauth-auth-test",
      "c-redirect-rules",
    ],
  },

  composio: {
    toolkitSlug: "SLACK",
    toolkitDocsUrl: "https://docs.composio.dev/toolkits/slack",
    authSchemes: ["OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: [
      "Client ID",
      "Client Secret",
      "Verification Token (the auth config form asks for it if you use Slack triggers; it is not what Composio checks events with)",
      "Scopes (the same list as the Slack app's User Token Scopes)",
      "Redirect URI / oauth_redirect_uri",
      "For triggers on your own app: Signing Secret and App-Level Token (xapp-..., authorizations:read), saved on a Composio webhook endpoint, not in the auth config",
    ],
    note:
      "The SLACK toolkit acts as the connecting user, so put its scopes under User Token Scopes; use the separate SLACKBOT toolkit for a bot. Composio's Slack page prints the v1 callback, but its white-labeling guide says to register the v3 callback (https://backend.composio.dev/api/v3/toolkits/auth/callback): copy the redirect URI from your own auth config and set oauth_redirect_uri to that same value. Managed auth offers a Standard app (approved by Slack, no message triggers) and a Legacy app (unapproved, all triggers, Marketplace warning). Triggers on your own app need a Composio webhook endpoint with your Signing Secret and App-Level Token, whose URL goes in Slack under Event Subscriptions → Request URL.",
    claimIds: [
      "c-composio-user-scopes",
      "c-composio-own-app-flow",
      "c-composio-managed-apps",
      "c-composio-redirect-disagree",
      "c-composio-trigger-credentials",
      "c-composio-own-app-triggers",
    ],
  },

  switchPlan: {
    startOn: "managed",
    switchWhen: [
      "You need the four message triggers: Composio's Standard app does not receive them, and Legacy shows customers the 'not listed in the Marketplace' warning.",
      "Customers want your company's name on the Slack consent screen.",
      "You hit rate limits shared with other Composio customers.",
      "Your own app is listed in the Slack Marketplace, so it gets the full history rate limits under your name.",
    ],
    switchCost: [
      "Every connected user must reconnect, because Slack tokens belong to the client ID that issued them, and each user's triggers must be recreated on the new connection.",
    ],
    claimIds: ["c-composio-switch-cost", "c-composio-managed-apps"],
  },

  guidance: [
    {
      title: "Rules for AI agents that read Slack",
      items: [
        "If your app is used outside your own workspace (installed by other organisations or listed in the Marketplace), never use Slack data to train an LLM: the API Terms and the Marketplace guidelines both forbid it.",
        "Get explicit authorization from each organisation that installs your app for how you use, process and store its Slack data.",
        "Never use one customer's Slack data to benefit another customer or a third party.",
        "If your app uses Slack's Agent or Assistant experience, do not store Slack data: keep metadata and fetch content in real time when needed.",
        "Keep what you store from other organisations to the minimum your feature needs, and do not bulk-export messages or files.",
        "Don't build your own index of customers' Slack. To search it, use the Real-time Search API at query time (listed or internal apps only) and do not store its results.",
        "In the submission, disclose the model you use, how long data is kept, data tenancy and data residency, and add a disclaimer that AI answers can be wrong.",
      ],
      claimIds: ["c-ai-rules", "c-terms-api-data", "c-indexing-unsuitable", "c-rts"],
    },
    {
      title: "Marketplace listing checklist",
      items: [
        "10 or more active workspaces (used in the past 28 days, not sandboxes), kept for the whole review.",
        "A reason for every scope, and no legacy or broad scopes such as search:read, admin.* or identity.*. The granular search:read.public, .private, .im and .mpim scopes that the Real-time Search API uses are not legacy search:read: keep them if your agent searches. User-token *:history scopes need a clear use case such as Real-time Search.",
        "If you request user-token *:history scopes for Real-time Search, no user-level message event subscriptions (message.channels, message.groups, message.im, message.mpim).",
        "A public landing page with an install path that starts your Composio connect flow, and a link to your privacy policy.",
        "A privacy policy covering what you collect, how you use it, how long you keep it, and how to access or delete it.",
        "A support channel that needs no extra account and answers within 2 business days.",
        "A demo video of install, OAuth, setup, end-to-end use and uninstall, and a way for reviewers to install the app themselves.",
      ],
      claimIds: [
        "c-min-workspaces",
        "c-scope-rules",
        "c-indexing-unsuitable",
        "c-rts",
        "c-rts-no-message-events",
        "c-listing-checklist",
        "c-composio-connect-link",
      ],
    },
    {
      title: "Scopes with Composio",
      items: [
        "Composio's default Slack auth config requests a broad set (channels, groups, DMs, chat, files, reactions, pins, reminders, search, usergroups, users). Cut it to what your agent calls.",
        "Add the identical list under User Token Scopes in Slack, or users see scope errors.",
        "search:read is in Composio's defaults but Slack's review rejects it: drop it before you submit to the Marketplace. The granular search:read.public, .private, .im and .mpim scopes for the Real-time Search API are different scopes.",
      ],
      claimIds: ["c-composio-managed-apps", "c-composio-own-app-flow", "c-composio-user-scopes", "c-scope-rules", "c-rts"],
    },
  ],

  gotchas: [
    {
      title: "Method pages say Tier 3; the changelog says 1 request per minute",
      detail:
        "The conversations.history and conversations.replies pages still show Tier 3 (50+ per minute) and a limit of up to 999 messages. For new installs of unlisted apps the 2025 changelog sets 1 request per minute and 15 objects per call. The general rate-limits page does not mention the cap either.",
      claimIds: ["c-history-tier-disagree", "c-unlisted-history-cap"],
    },
    {
      title: "Test the cap from a second workspace",
      detail:
        "Internal customer-built apps keep 50+ requests per minute. Slack does not say whether your own workspace still counts as internal after you activate public distribution, so history reads that work there may not reflect what customers get. Test with a second workspace before launch.",
      claimIds: ["c-unlisted-history-cap"],
    },
    {
      title: "Don't build your own index of customers' Slack",
      detail:
        "Copying customers' history into your own index or vector store is what Slack's review and terms work against: the Marketplace guidelines list apps that export or back up message data as unsuitable, the 2025 rate-limit changelog calls bulk downloads for indexing a risk, and the API Terms forbid bulk export for apps used outside your organisation. Slack's intended read path for agents is query-time search with the Real-time Search API (assistant.search.context; SLACK_ASSISTANT_SEARCH_CONTEXT in Composio's Slack toolkit) and the search:read.public, .private, .im and .mpim scopes. It still needs a Marketplace listing or an internal app, and its results must not be stored. The 2025 changelog calls this API forthcoming; Slack announced its release on 17 February 2026.",
      claimIds: ["c-indexing-unsuitable", "c-rts", "c-terms-api-data", "c-composio-rts-tool"],
    },
    {
      title: "Real-time Search and user-level message events don't mix",
      detail:
        "The search path requests user-token channels:history next to search:read.public, and the rate-cap advice for unlisted pilots is to receive new messages as events. Slack's Real-time Search page says an app that requests user-token *:history scopes to support Real-time Search should not subscribe to any user-level message events (message.channels, message.groups, message.im, message.mpim). Use those events only while you pilot unlisted, when Real-time Search is not available to you anyway, and remove them under Event Subscriptions, with any Composio message trigger that depends on them, before you submit for listing. No Composio page says whether its Slack message triggers on your own app use user-level or bot-level event subscriptions, so check what your Slack app subscribes to.",
      claimIds: ["c-rts-no-message-events", "c-rts", "c-unlisted-history-cap", "c-composio-own-app-triggers"],
    },
    {
      title: "User-token posting is the wrong design for customer alerts",
      detail:
        "Composio's SLACK toolkit posts with the connected user's token, so every alert looks like it came from the employee who connected and stops when that person's token goes. Slack says user-token scopes are only for actions performed from the user's perspective, tells you to use the bot token otherwise, and returns Marketplace submissions that use user-token scopes unnecessarily. For alerts and notifications, use Composio's Slackbot toolkit with Bot Token Scopes such as chat:write (plus chat:write.public, or invite the bot to the channel) and channels:read. Decide before customers connect: switching later means every customer connects again.",
      claimIds: ["c-scope-rules", "c-composio-user-scopes"],
    },
    {
      title: "Slack's install guide gives two answers on which token endpoint to use",
      detail:
        "The install guide says to use oauth.v2.user.access (with /oauth/v2_user/authorize) when you only need user tokens, then in the same section says to use oauth.v2.access unless your client cannot pass both scope sets in one request. It spells the user parameter scope_user there; the authorize parameter is user_scope. This guide's paths only need user tokens, so the code uses the user-token flow. Keep each pair together: v2_user/authorize with oauth.v2.user.access, and v2/authorize with oauth.v2.access. The oauth.v2.user.access error list still has oauth_authorization_url_mismatch, whose text says the flow must start at /oauth/v2/authorize; no page explains when the user-token flow returns it.",
      claimIds: ["c-oauth-flow-choice", "c-oauth-endpoints", "c-oauth-response"],
    },
    {
      title: "The Marketplace install threshold is written two ways",
      detail:
        "The review guide says apps under 10 active workspaces are blocked from submitting. The guidelines and the November 2026 changelog call an app low-usage only when it has fewer than 10 active workspaces and fewer than 20 monthly active users, and a low-usage app cannot resubmit for 30 days. Plan for 10 workspaces.",
      claimIds: ["c-install-threshold-disagree", "c-min-workspaces"],
    },
    {
      title: "'Commercially distributed' is defined in the terms, not in the changelog",
      detail:
        "The rate-limit changelog never defines it. The API Terms do, broadly: any app where users could pay, including a free Slack app tied to a paid product. Only an app built for a single third party is exempt.",
      claimIds: ["c-terms-commercial", "c-commercial-judgment"],
    },
    {
      title: "Composio prints two different redirect URIs",
      detail:
        "The Slack toolkit page says https://backend.composio.dev/api/v1/auth-apps/add; the white-labeling guide says https://backend.composio.dev/api/v3/toolkits/auth/callback. Copy the value your own auth config shows, save it in Slack, and set oauth_redirect_uri to the same string.",
      claimIds: ["c-composio-redirect-disagree"],
    },
    {
      title: "Triggers on your own app need the Signing Secret, not just the Verification Token",
      detail:
        "Composio's Slack page tells you to paste the Verification Token for triggers (its screenshot shows the Signing Secret). Its Custom OAuth webhooks page is what makes triggers on your own app work: create a Composio webhook endpoint, save your app's Signing Secret and an App-Level Token (xapp-..., authorizations:read) on it, and paste its webhook_url in Slack under Event Subscriptions → Request URL. Composio checks every Slack event with HMAC-SHA256 using that secret. The Verification Token is Slack's deprecated request check and is not what Composio checks events with.",
      claimIds: ["c-composio-trigger-credentials", "c-composio-own-app-triggers", "c-verification-token-deprecated"],
    },
    {
      title: "Composio's default scopes include one Slack's review rejects",
      detail:
        "Composio's default Slack scopes include search:read, which Slack lists among the scopes Marketplace apps must not request. Remove it from both the Slack app and the auth config before you submit. This is the legacy scope only: the granular search:read.public, .private, .im and .mpim scopes that the Real-time Search API uses are different scopes.",
      claimIds: ["c-composio-user-scopes", "c-scope-rules", "c-rts"],
    },
    {
      title: "The 'Slack managed apps' link leads nowhere",
      detail:
        "Composio's pages link to a 'Slack managed apps' section on the managed-auth page, but on 6 Dec 2026 that page only lists Slack in its table. The Standard vs Legacy comparison is in the FAQ on the Slack toolkit page.",
      claimIds: ["c-composio-managed-apps"],
    },
  ],

  couldNotVerify: [
    "Whether Composio's Standard managed Slack app is exempt from the 1 request per minute cap on conversations.history and conversations.replies. Composio only says Slack approved it and gives it higher rate limits.",
    "Which managed app (Standard or Legacy) a new Composio Slack auth config uses by default.",
    "The items on Slack's Share Your App with Other Workspaces checklist: the distribution page does not list them.",
    "Which redirect URI the Composio dashboard shows today for a new Slack auth config (v1 or v3).",
    "Whether the install in the workspace where you built the app keeps internal (50+ per minute) limits after you activate public distribution.",
    "Whether Composio's Slack message triggers on your own app need user-level or bot-level message event subscriptions in Slack. Slack's Real-time Search page says apps that request user-token *:history scopes for Real-time Search should not have user-level ones.",
    "The oauth.v2.user.access page's example response (access_token at the top level) and its argument list (which prefers HTTP Basic and lists refresh_token) are in the page's HTML but not in the text the site's reader returns, so no quote here comes from them. The top-level token rests on Slack calling the method RFC-compliant and saying it follows the standard OAuth spec.",
    "That the authorization-server metadata on mcp.slack.com describes these endpoints for every Slack app, not only for MCP clients: Slack's MCP page links it, and it names the same authorize and token URLs.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
