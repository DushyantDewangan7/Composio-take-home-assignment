import type { GuideInput } from "../../lib/guide-schema";

/**
 * X (Twitter): no review, but nothing is free. Every call is paid from prepaid credits, buying them
 * means accepting a second agreement, and Composio dropped its managed X app in February 2026, so
 * you bring your own app from day one. The traps are the 30-second authorization code, 2-hour access
 * tokens with single-use refresh tokens, $0.20 posts with links, and the "summoned replies" rule.
 * Built from official pages read on 2026-12-06. Not tested by hand yet.
 */

const READ = "2026-12-06";

const COMPOSIO_TWITTER = "https://docs.composio.dev/toolkits/twitter.md";
const COMPOSIO_MANAGED = "https://docs.composio.dev/toolkits/managed-auth.md";
const COMPOSIO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const X_GETTING_ACCESS = "https://docs.x.com/x-api/getting-started/getting-access";
const X_PRICING = "https://docs.x.com/x-api/getting-started/pricing";
const X_FREE_CREDITS = "https://docs.x.com/x-api/getting-started/free-credits";
const X_PPU = "https://docs.x.com/developer-terms/ppu-agreement";
const X_AUTH_CODE = "https://docs.x.com/fundamentals/authentication/oauth-2-0/authorization-code";
const X_USER_TOKEN = "https://docs.x.com/fundamentals/authentication/oauth-2-0/user-access-token";
const X_TOKEN_EXCHANGE = "https://docs.x.com/fundamentals/authentication/oauth-2-0/oauth-1-0a-token-exchange";
const X_AUTH_FAQ = "https://docs.x.com/fundamentals/authentication/faq";
const X_AUTH_MAPPING = "https://docs.x.com/fundamentals/authentication/guides/v2-authentication-mapping";
const X_APPS = "https://docs.x.com/fundamentals/developer-apps";
const X_MCP = "https://docs.x.com/tools/mcp";
const X_RATE_LIMITS = "https://docs.x.com/x-api/fundamentals/rate-limits";
const X_RESTRICTED = "https://docs.x.com/developer-terms/restricted-use-cases";
const X_CHANGELOG = "https://docs.x.com/changelog";
const X_GET_ME = "https://docs.x.com/x-api/users/get-my-user";
const X_RESPONSE_CODES = "https://docs.x.com/x-api/fundamentals/response-codes-and-errors";

const POSTING_SCOPES = [
  {
    name: "tweet.read",
    purpose:
      "Read posts the account can see. X requires it together with users.read for posting, timelines, mentions and GET /2/users/me.",
    claimIds: ["c-x-scopes"],
  },
  {
    name: "tweet.write",
    purpose: "Create posts and reposts as the connected account (POST /2/tweets).",
    claimIds: ["c-x-scopes"],
  },
  {
    name: "users.read",
    purpose: "Read the connected account's profile and look up other accounts; needed to find the account's own user ID.",
    claimIds: ["c-x-scopes"],
  },
  {
    name: "offline.access",
    purpose:
      "Get a refresh token, so the agent keeps working after the 2-hour access token expires. Without it the user must sign in again every 2 hours.",
    claimIds: ["c-x-scopes", "c-x-token-lifetimes", "c-composio-scopes"],
  },
  {
    name: "media.write",
    purpose: "Upload images or video to attach to a post. Leave it out if the agent posts text only.",
    claimIds: ["c-x-scopes"],
  },
];

const guide = {
  id: "twitter",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "X (Twitter)",
    provider: "X",
    homepage: "https://x.com",
    developerPortal: "https://console.x.com",
    docsHome: "https://docs.x.com",
  },
  oneLiner:
    "No review, but no free tier for new accounts: every call is paid from prepaid credits, buying them means accepting a second agreement with a verified phone number, and Composio has had no managed X app since February 2026. The traps are the 30-second authorization code, single-use refresh tokens, $0.20 posts with links, and replies that are only allowed when someone mentions the agent's account.",
  lastChecked: READ,

  useCases: [
    {
      id: "post-own-account",
      label: "Post and reply from our own X account",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "Your own X app, connected once to your company's X account. The agent drafts and publishes posts, and replies when someone mentions the account. There is no X review, but you pay per call from credits you buy first: $0.015 per post, $0.20 per post with a link. If the same X account owns the developer app, reads of its own posts, mentions and followers bill at the cheaper Owned Reads rate.",
      scopes: POSTING_SCOPES,
      managedCovers: {
        value: "no",
        note:
          "Composio has had no managed X app since February 2026. Every connection runs on your own X app, billed to your own X credits.",
        claimIds: ["c-composio-no-managed"],
      },
      stepIds: [
        "developer-account",
        "buy-credits",
        "start-auth-config",
        "create-x-app",
        "finish-auth-config",
        "connect-test-account",
      ],
      keywords: [
        "post to x",
        "tweet",
        "post a tweet",
        "schedule posts",
        "company x account",
        "brand account",
        "reply to mentions",
        "social media agent",
        "publish thread",
        "post with image",
      ],
    },
    {
      id: "post-for-customers",
      label: "Post to our customers' X accounts",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "One X app that each customer signs in to, so the agent posts as their account. Still no X review, but all customers share your app's limits (10,000 posts per 24 hours across every connected account) and your credit balance. X allows one app per use case and forbids asking customers to register their own apps.",
      scopes: POSTING_SCOPES,
      managedCovers: {
        value: "no",
        note:
          "Composio has had no managed X app since February 2026, so customers always connect to your app and every call is billed to your X credits.",
        claimIds: ["c-composio-no-managed"],
      },
      stepIds: [
        "developer-account",
        "buy-credits",
        "start-auth-config",
        "create-x-app",
        "finish-auth-config",
        "respect-app-caps",
        "connect-test-account",
      ],
      keywords: [
        "post on behalf of users",
        "customers' x accounts",
        "social media scheduler",
        "multi-account posting",
        "connect your x account",
        "sign in with x",
        "agency clients",
        "auto-post for users",
        "x integration for saas",
      ],
    },
    {
      id: "monitor-mentions",
      label: "Watch our mentions and search recent posts",
      whoConnects: "team",
      access: "read",
      summary:
        "Read-only: the agent reads your account's mentions and searches posts from the last 7 days, for example to triage support questions or track your brand. Recent search costs $0.005 per post returned. Your own mentions cost $0.001 per post (Owned Reads) when the connected account also owns the developer app, and $0.005 otherwise. Each post is billed once per UTC day, and pay-per-use accounts are capped at 3 million post reads a month.",
      scopes: [
        {
          name: "tweet.read",
          purpose: "Read mentions, timelines and search results.",
          claimIds: ["c-x-scopes"],
        },
        {
          name: "users.read",
          purpose: "Look up the authors of posts and the connected account's own user ID.",
          claimIds: ["c-x-scopes"],
        },
        {
          name: "offline.access",
          purpose: "Keep reading after the 2-hour access token expires, without a new sign-in.",
          claimIds: ["c-x-scopes", "c-x-token-lifetimes", "c-composio-scopes"],
        },
      ],
      managedCovers: {
        value: "no",
        note: "Composio has had no managed X app since February 2026; reads are billed to your own X credits.",
        claimIds: ["c-composio-no-managed"],
      },
      stepIds: [
        "developer-account",
        "buy-credits",
        "start-auth-config",
        "create-x-app",
        "finish-auth-config",
        "connect-test-account",
      ],
      keywords: [
        "monitor mentions",
        "brand monitoring",
        "search tweets",
        "social listening",
        "read timeline",
        "track keywords",
        "support triage from x",
        "recent search",
      ],
    },
  ],
  defaultUseCase: "post-own-account",

  steps: [
    {
      id: "developer-account",
      title: "Sign up for an X developer account and accept the Developer Agreement",
      actor: "you",
      gate: "terms-agreement",
      detail:
        "Sign in to the Developer Console with the X account that should own the app and accept X's Developer Agreement and Policy. There is no approval wait. Use the account the agent will post as when you can: reads of that account's own data then bill at the cheaper Owned Reads rate.",
      substeps: [
        "Go to console.x.com and sign in with the X account that will own the app. For a team, use the company account rather than someone's personal one.",
        "Review and accept the Developer Agreement and Policy.",
        "Complete your profile: X asks for basic information about how you'll use the API. Describe the agent's real task.",
      ],
      links: [
        { label: "X Developer Console", url: "https://console.x.com" },
        { label: "X Docs: Getting Access", url: X_GETTING_ACCESS },
        { label: "X Docs: Restricted uses of the X API", url: X_RESTRICTED },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-x-setup" },
      agentCan: "Draft the description of how you'll use the API.",
      youMust: "Sign in to X and accept the Developer Agreement yourself.",
      ifBlocked: [
        {
          symptom: "You are not sure the agent's task is allowed under X's terms.",
          cause:
            "X's policies restrict automated replies, posting the same content across accounts, and using X content to train foundation models.",
          fix:
            "Read Restricted uses of the X API before you build. Reply only when someone mentions or quotes the account, get explicit consent before automated replies or messages, and keep X content out of model training.",
          claimIds: ["c-x-reply-rules"],
        },
      ],
      claimIds: ["c-x-dev-account", "c-x-reply-rules", "c-x-prices"],
    },
    {
      id: "buy-credits",
      title: "Buy X API credits (and accept the pay-per-use agreement)",
      actor: "you",
      gate: "terms-agreement",
      detail:
        "X API calls are paid from credits you buy first: X's pricing page describes pay-per-usage with no subscriptions (its changelog says the older Basic and Pro plans remain available, but no page explains how a new account would sign up for one). Clicking Pay accepts a separate X Developer PPU Agreement, and buying credits needs a verified phone number on the X account. Set a spending limit before the agent runs.",
      substeps: [
        "Make sure the X account has a verified phone number: X requires one to buy credits.",
        "In the Developer Console, open Billing, add a credit or debit card (prepaid cards do not earn the new-account credit) and buy a first block of credits. Clicking Pay accepts the X Developer PPU Agreement.",
        "Set a spending limit for the billing cycle. When it is reached, X blocks calls until the next cycle.",
        "Optional: turn on auto-recharge so a busy agent does not stop at zero. It tops up at most once every 5 minutes, so set the recharge amount above five minutes of peak spend.",
        "Check Billing > Credits for the one-time free credits: $20 after your first purchase, and a match of your first auto-recharge up to $50. They expire after 3 months and are spent first.",
      ],
      links: [
        { label: "X Developer Console", url: "https://console.x.com" },
        { label: "X Docs: Pay-per-usage pricing", url: X_PRICING },
        { label: "X Developer PPU Agreement", url: X_PPU },
        { label: "X Docs: Free credit incentives", url: X_FREE_CREDITS },
      ],
      effortMinutes: { min: 5, max: 15, claimId: "c-est-x-setup" },
      youMust: "Verify the phone number, enter payment details, accept the PPU Agreement and choose the spending limit.",
      ifBlocked: [
        {
          symptom: "You cannot complete the credit purchase.",
          cause: "X requires a verified phone number on the account to buy credits.",
          fix: "Add and verify a phone number on the X account that owns the developer account, then buy again.",
          claimIds: ["c-x-ppu-terms"],
        },
        {
          symptom: "Calls fail with 402 Payment Required (credits-depleted), or stop after working for a while.",
          cause: "The credit balance hit zero (or went slightly negative), or the spending limit for the billing cycle was reached.",
          fix: "Add credits in the Developer Console, or raise the spending limit. Auto-recharge does not run while the balance is zero or negative, so top up by hand first.",
          claimIds: ["c-x-credits-blocked"],
        },
      ],
      claimIds: ["c-x-pay-per-use", "c-x-ppu-terms", "c-x-credits-blocked", "c-x-prices"],
    },
    {
      id: "start-auth-config",
      title: "Start an X (Twitter) auth config in Composio and copy its redirect URI",
      actor: "you",
      gate: "none",
      detail:
        "Open a new Twitter auth config in Composio and copy the redirect URI it shows. Composio's pages print two different callback URLs, so the value in your own form is the one to register on X. Skip this step if you run the OAuth flow yourself (see the code section).",
      substeps: [
        "In the Composio dashboard, go to Auth Configs, click Create, and select Twitter.",
        "Choose OAuth 2.0.",
        "Copy the redirect URI the form shows. Keep the tab open: you paste the Client ID, Client Secret and Bearer Token here in a later step.",
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio Twitter toolkit page", url: COMPOSIO_TWITTER },
      ],
      effortMinutes: { min: 3, max: 5, claimId: "c-est-composio-setup" },
      youMust: "Sign in to Composio.",
      ifBlocked: [
        {
          symptom: "You are not sure which callback URL to register on X.",
          cause: "Composio's Twitter page shows the v1 URL, while its white-labeling guide says to use the v3 URL.",
          fix:
            "Register exactly the value your auth config shows and set oauth_redirect_uri to the same value. Composio has no managed X app, so there is no other app to fall back to.",
          claimIds: ["c-callback-disagree", "c-composio-no-managed"],
        },
      ],
      claimIds: ["c-callback-disagree", "c-composio-no-managed"],
    },
    {
      id: "create-x-app",
      title: "Create the X app and turn on OAuth 2.0 as a confidential client",
      actor: "you",
      gate: "none",
      detail:
        "Create the app your users will see on X's consent screen and set it up as a Web App, Automated App or Bot, which is a confidential client with a Client Secret. New apps are OAuth 2.0 only: OAuth 1.0a is off for them and retires on 31 January 2027.",
      substeps: [
        "In the Developer Console, open Apps and click Create App. Enter an Application Name and a description, select a project under Project Access if the form asks, and pick the Production environment.",
        "Open the app's Settings, find User authentication settings, and click Set up (or Edit).",
        "App permissions: choose the access the agent needs (read only for the mentions path, read and write for posting).",
        "Type of App: select Web App, Automated App or Bot. Native App and Single page App are public clients and get no Client Secret.",
        "Callback URI / Redirect URL: paste the redirect URI from your Composio auth config (or your own server's callback). X needs an exact match, including trailing slashes. For local testing use http://127.0.0.1, not localhost. An app holds at most 10 callback URLs.",
        "Website URL: your product's public site. Fill in any other required fields and click Save Changes.",
        "Open Keys and Tokens. Copy the OAuth 2.0 Client ID and Client Secret, and the Bearer Token under App-Only Authentication, straight into Composio or your secret store: X shows credentials only once.",
      ],
      links: [
        { label: "X Developer Console", url: "https://console.x.com" },
        { label: "X Docs: OAuth 2.0 Authorization Code Flow with PKCE", url: X_AUTH_CODE },
        { label: "X Docs: Apps (callback URL rules)", url: X_APPS },
        { label: "Composio Twitter toolkit page", url: COMPOSIO_TWITTER },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-x-setup" },
      agentCan: "Draft the app name, description and website URL.",
      youMust:
        "Sign in to the Developer Console and copy the Client Secret and Bearer Token yourself. Never paste them into chat or a coding agent.",
      ifBlocked: [
        {
          symptom: "Composio or your token request says invalid client.",
          cause:
            "You used the API Key and API Key Secret (OAuth 1.0a) instead of the OAuth 2.0 Client ID and Client Secret, or the app type is a public client.",
          fix:
            "Set Type of App to Web App, Automated App or Bot, then copy the Client ID and Client Secret listed under OAuth 2.0 Keys.",
          claimIds: ["c-composio-app-steps", "c-composio-troubleshooting", "c-x-app-types"],
        },
        {
          symptom: "You lost the Client Secret or Bearer Token.",
          cause: "X displays credentials only once.",
          fix: "Regenerate it on the Keys and Tokens page (the old one stops working) and paste the new value into Composio.",
          claimIds: ["c-x-dev-account"],
        },
      ],
      claimIds: ["c-composio-app-steps", "c-x-app-types", "c-x-callback", "c-x-dev-account"],
    },
    {
      id: "finish-auth-config",
      title: "Paste the credentials into Composio and trim the scopes",
      actor: "you",
      gate: "none",
      detail:
        "Back in the auth config, paste the three values from the same X app and cut Composio's broad default scope list down to what the agent uses. Keep offline.access, or the connection stops working after 2 hours.",
      substeps: [
        "Paste the Client id and Client secret, and paste the app-only Bearer Token into Application Bearer Token. All three must come from the same X app: Composio uses the Bearer Token for app-only calls such as recent search and post lookup.",
        "Check that oauth_redirect_uri is exactly the Callback URI you saved on X.",
        "Remove the default scopes you don't need (DMs, likes, lists, bookmarks, media). Keep tweet.read, users.read and offline.access; add tweet.write to post and media.write to attach images.",
        'Click Create Auth Config and copy its ac_ ID. Pass it when you create each session: authConfigs: { twitter: "ac_..." } (auth_configs in Python).',
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio Twitter toolkit page", url: COMPOSIO_TWITTER },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-composio-setup" },
      youMust: "Paste the secrets yourself.",
      ifBlocked: [
        {
          symptom: "X shows a callback or redirect error instead of the consent screen.",
          cause: "The auth config's oauth_redirect_uri differs from the Callback URI saved on the X app.",
          fix: "Compare the full URL in both places, character for character, including any trailing slash, and make them identical.",
          claimIds: ["c-composio-troubleshooting", "c-x-callback", "c-callback-disagree"],
        },
      ],
      claimIds: ["c-composio-auth-config", "c-composio-scopes", "c-callback-disagree"],
    },
    {
      id: "respect-app-caps",
      title: "Build within X's per-app posting caps and reply rules",
      actor: "agent",
      gate: "rate-cap",
      detail:
        "Every customer shares your app's limits and your credits. POST /2/tweets allows 10,000 posts per 24 hours for the whole app and 100 per 15 minutes per account, and since February 2026 programmatic replies are only allowed when the original author mentioned or quoted the replying account. Budget posts per customer and handle 429 and 402 errors before you onboard anyone.",
      substeps: [
        "Count posts per app per rolling 24 hours and per account per 15 minutes; queue or refuse posts that would cross 10,000 per day for the app or 100 per 15 minutes for one account.",
        "On HTTP 429, check the error type. For a rate limit, wait for the retry-after header (or x-rate-limit-reset) before retrying. For usage-capped (the monthly cap), stop and alert. On 402, stop and alert: the credit balance is empty.",
        "Only let the agent reply to a post when its author mentioned or quoted the connected account. Never post the same or near-identical text across customer accounts.",
        "Get each customer's explicit consent before the agent sends automated replies or messages for them, and honour opt-outs at once.",
        "Use one X app for the product (separate, clearly labelled dev, staging and prod apps are allowed). Do not ask customers to register their own X apps.",
      ],
      links: [
        { label: "X Docs: Rate limits", url: X_RATE_LIMITS },
        { label: "X changelog: Addressing LLM-generated spam (Feb 23, 2026)", url: X_CHANGELOG },
        { label: "X Docs: Restricted uses of the X API", url: X_RESTRICTED },
      ],
      agentCan: "Write the per-app and per-account post budget, the 429 and 402 handling, and the summoned-reply check.",
      agentPrompt:
        "Our agent posts to customers' X accounts through one X app (OAuth 2.0 user tokens). Add a posting guard in front of every POST /2/tweets call: (1) keep a per-app counter over a rolling 24 hours and refuse or queue posts past 10,000, and a per-connected-account counter that refuses past 100 posts per 15 minutes; (2) on HTTP 429 read the error type in the JSON body: if it ends in usage-capped (monthly usage cap) stop all calls and alert an admin; otherwise read the retry-after header and retry once after that many seconds, falling back to x-rate-limit-reset, and surface the error if it fails again; (3) on HTTP 402 stop all posting and alert an admin that X credits are depleted; (4) allow a reply (reply.in_reply_to_tweet_id) only when the original post @mentions the connected account or quotes one of its posts; (5) refuse to post text identical or near-identical to a post sent from another customer account in the last 24 hours. Keep the counters in our database, not in memory. Do not log access tokens.",
      ifBlocked: [
        {
          symptom: "Posts fail with 429 Too Many Requests and a rate-limit-exceeded error.",
          cause: "The app hit 10,000 posts in 24 hours, or one account hit 100 posts in 15 minutes.",
          fix: "Wait for the time in the retry-after header (or until x-rate-limit-reset) and spread posts out.",
          claimIds: ["c-x-rate-limits", "c-x-error-codes"],
        },
        {
          symptom: "Calls fail with 429 Too Many Requests and a usage-capped error (Monthly usage cap exceeded).",
          cause:
            "This is not a posting rate limit: the account used up its monthly usage cap. Pay-per-use plans are capped at 3 million post reads per monthly billing cycle, shared by every connected account.",
          fix: "Waiting minutes will not clear it. Cut reads (cache results, avoid re-reading the same posts), wait for the next billing cycle, or ask X about an Enterprise plan for higher volume.",
          claimIds: ["c-x-error-codes", "c-x-prices"],
        },
        {
          symptom: "Replies from the agent are rejected while normal posts work.",
          cause: "X only accepts programmatic replies when the original author summoned the account by mentioning it or quoting one of its posts.",
          fix: "Reply only to posts that mention or quote the connected account; otherwise post on the account's own timeline.",
          claimIds: ["c-x-reply-rules"],
        },
      ],
      claimIds: ["c-x-rate-limits", "c-x-error-codes", "c-x-reply-rules"],
    },
    {
      id: "connect-test-account",
      title: "Connect a test account and check it still works 2 hours later",
      actor: "you",
      gate: "none",
      detail:
        "Connect one X account through the new auth config, make one cheap read and, on posting paths, one test post. Then repeat after the 2-hour access token has expired: that proves the refresh token (offline.access) works.",
      substeps: [
        "In the auth config, click Connect Account, sign in to X, check the app name and the permissions listed, and click Authorize app.",
        "Open Accounts and confirm the connected account shows as Active. The auth config's Enabled label alone does not prove a connection.",
        "Run one read-only tool, such as getting the connected user (GET /2/users/me, likely billed as one User read). On posting paths, create one test post and delete it.",
        "More than 2 hours later, run the same read again. If it fails, see If blocked.",
      ],
      links: [{ label: "Composio Twitter toolkit page", url: COMPOSIO_TWITTER }],
      effortMinutes: { min: 10, max: 15, claimId: "c-est-composio-setup" },
      agentCan:
        "Write the script that creates a session with authConfigs set to your ac_ ID, starts the connection, waits for it, and runs one read-only tool.",
      youMust: "Sign in to X and click Authorize app.",
      ifBlocked: [
        {
          symptom: "Calls work at first, then fail about 2 hours after connecting.",
          cause: "offline.access was not requested, so X issued no refresh token.",
          fix: "Add offline.access to the auth config's scopes and reconnect the account: changing scopes does not update existing connections.",
          claimIds: ["c-composio-troubleshooting", "c-composio-scopes", "c-x-token-lifetimes"],
        },
        {
          symptom: "The connection fails with client-not-enrolled or App not linked to project.",
          cause:
            "The X app is not linked to a project (Composio's troubleshooting), or is not in the Pay-per-use package and Production environment (X's MCP page).",
          fix: "In the Developer Console, link the app to a project and move it to Pay-per-use and Production, then reconnect the account.",
          claimIds: ["c-composio-troubleshooting"],
        },
        {
          symptom: "Calls fail with credits or usage-limit errors even though the connection is Active.",
          cause: "OAuth scopes do not grant API access or usage credits: the developer account has no credits left.",
          fix: "Check usage and billing in the Developer Console and add credits.",
          claimIds: ["c-composio-troubleshooting", "c-x-credits-blocked"],
        },
      ],
      claimIds: ["c-composio-auth-config", "c-x-token-lifetimes", "c-x-first-call"],
    },
  ],

  claims: [
    // Composio
    {
      id: "c-composio-no-managed",
      text: "Composio's Twitter toolkit uses OAuth2 and has no Composio-managed OAuth app: Composio removed its managed X credentials in February 2026, so you need your own X developer app.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_TWITTER,
          quote: "**Auth:** OAUTH2 ... **Composio-managed OAuth available?** No",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote: "Composio has no managed OAuth app for Twitter, so you need your own X developer app.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "As of February 2026, Composio managed credentials for the Twitter toolkit have been removed. You must now bring your own Twitter API credentials.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_MANAGED,
          quote:
            "If the field does not contain that method, register your own OAuth app and supply its client ID and client secret. ... Bring your own OAuth app ... | [Twitter](/toolkits/twitter.md) | `TWITTER` |",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-app-steps",
      text: "Composio's steps create the app under Apps > Create App in the X Developer Console, set Type of App to Web App, Automated App or Bot (a confidential client), and copy the OAuth 2.0 Client ID, Client Secret and app-only Bearer Token; the API Key and Secret are not the OAuth 2.0 credentials.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Sign in to the [X Developer Console](https://console.x.com/), open **Apps**, and click **Create App**. Enter an **Application Name**, select at least one existing project under **Project Access**, pick the environment, and click **Create**.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Under **App permissions**, choose the access your workflow needs. For **Type of App**, select **Web App, Automated App or Bot**. This confidential client type issues OAuth 2.0 credentials.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Open **Keys & Tokens**. Copy the **Client ID** and **Client Secret** under **OAuth 2.0 Keys**, and the **Bearer Token** under **App-Only Authentication**.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "The **API Key** and **API Key Secret** shown when you create the app are not the OAuth 2.0 Client ID and Client Secret.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-auth-config",
      text: "Composio's Twitter auth config takes the Client ID, Client Secret and app-only Bearer Token from the same X app, uses the Bearer Token for app-only calls such as recent search, and a connection is proven only when the account shows as Active.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Use OAuth 2.0. Paste the **Client id** and **Client secret**, and paste the app-only Bearer Token into **Application Bearer Token**. All three values must come from the same X app. Composio uses the Bearer Token for app-only actions such as recent search and post lookup.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Open **Accounts** and confirm the connected account shows as **Active**. The auth config's **Enabled** label alone doesn't confirm a connection.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-scopes",
      text: "Composio's default Twitter auth config requests a broad scope set including DMs, likes, lists, bookmarks and media; offline.access is what lets Composio refresh access, and changing scopes needs a reconnect.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_TWITTER,
          quote:
            "The default auth config requests a broad set that includes DMs, likes, lists, bookmarks, and media. Remove the ones you don't need:",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote: "- `offline.access`: lets Composio refresh access without another sign-in.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote: "Changing scopes doesn't update existing connections; reconnect the account to grant the new set.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-troubleshooting",
      text: "Composio's troubleshooting: invalid client means the API Key was used instead of the OAuth 2.0 credentials, a missing refresh token means offline.access is missing, credit errors are X billing, and client-not-enrolled or App not linked to project means checking the app is linked to a project. X's MCP page gives the other fix for client-not-enrolled: move the app to Pay-per-use and Production.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_TWITTER,
          quote:
            "- **Invalid client**: use the OAuth 2.0 Client ID and Client Secret from a **Web App, Automated App or Bot** app, not the API Key and Secret.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote: "- **Missing refresh token**: add `offline.access` and reconnect.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "- **Credits or usage-limit errors**: check the account's X usage and billing. OAuth scopes don't grant API access or usage credits.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "`client-not-enrolled` and `App not linked to project` usually point to Twitter developer app/project setup issues",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Verify the app is linked to a project, configured according to the Twitter setup guide, and aligned with the current X API requirements.",
          fetchedAt: READ,
        },
        {
          url: X_MCP,
          quote:
            "| `client-not-enrolled` after login | App isn’t in the right X package/environment → in the console move it to **Pay-per-use** + **Production**",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-callback-disagree",
      text: "Composio's Twitter page says to register https://backend.composio.dev/api/v1/auth-apps/add, but its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback; register whatever your own auth config shows and set oauth_redirect_uri to the same value.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_TWITTER,
          quote:
            "Under **App info**, set **Callback URI / Redirect URL** to `https://backend.composio.dev/api/v1/auth-apps/add`. It must exactly match the `oauth_redirect_uri` field in your Composio auth config.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_WHITE_LABEL,
          quote:
            "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio. Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`",
          fetchedAt: READ,
        },
      ],
    },

    // X: account, money, terms
    {
      id: "c-x-dev-account",
      text: "Getting access means signing in to console.x.com, accepting the Developer Agreement and Policy, and describing how you'll use the API; credentials are shown only once.",
      label: "official",
      sources: [
        {
          url: X_GETTING_ACCESS,
          quote: "Visit [console.x.com](https://console.x.com/) and sign in with your X account.",
          fetchedAt: READ,
        },
        { url: X_GETTING_ACCESS, quote: "Review and accept the Developer Agreement and Policy.", fetchedAt: READ },
        { url: X_GETTING_ACCESS, quote: "Provide basic information about how you’ll use the API.", fetchedAt: READ },
        {
          url: X_GETTING_ACCESS,
          quote:
            "**Save immediately.** Credentials are only displayed once. Store them in a password manager or secure vault. If you lose them, you’ll need to regenerate (which invalidates the old ones).",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-pay-per-use",
      text: "X's pricing page describes pay-per-usage with prepaid credits and no subscriptions, launched in February 2026; Public Utility Apps keep free access, the changelog says Basic and Pro plans remain available and existing subscribers can opt in to pay-per-use, and new accounts get one-time free credits ($20 after the first purchase plus up to $50) that expire after 3 months.",
      label: "official",
      sources: [
        {
          url: X_PRICING,
          quote: "The X API uses **pay-per-usage** pricing. No subscriptions—pay only for what you use.",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote: "Purchase credits upfront in the Developer Console. Credits are deducted as you make API requests.",
          fetchedAt: READ,
        },
        {
          url: X_CHANGELOG,
          quote: "Feb 6, 2026 ... Today, we officially launched **X API Pay-Per-Use** pricing",
          fetchedAt: READ,
        },
        {
          url: X_CHANGELOG,
          quote:
            "Public Utility Apps continue to receive free scaled access. Recently active Legacy Free tier users receive a one-time $10 voucher. Basic and Pro plans remain available, and existing subscribers can opt in to Pay-Per-Use.",
          fetchedAt: READ,
        },
        {
          url: X_FREE_CREDITS,
          quote:
            "A new account that earns both receives **$70** in free credits in total. ... Free credits from these incentives **expire 3 months after they are granted**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-prices",
      text: "Reads cost $0.005 per post and $0.010 per user returned; a post costs $0.015, a post with a URL $0.200 and a summoned reply $0.010; pay-per-use is capped at 3 million post reads a month; Owned Reads by the app owner's own account, including its own mentions, cost $0.001 per resource; resources are billed once per UTC day.",
      label: "official",
      sources: [
        {
          url: X_PRICING,
          quote: "**Posts: Read** | $0.005 per resource | | **User: Read** | $0.010 per resource |",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote:
            "**Post: Create** | $0.015 per request | | **Post: Create (with URL)** | $0.200 per request | | **Post: Create (summoned)** | $0.010 per request |",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote:
            "Pay-per-usage plans are capped at **3 million Post reads per monthly billing cycle**. If you need higher volume, upgrade to an [Enterprise plan](https://docs.x.com/forms/enterprise-api-interest).",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote:
            "These endpoints are priced at **$0.001 per resource** (1,000 resources for $1).The following endpoints qualify for Owned Read pricing when `{id}` matches the authenticated user and that user is the owner of the developer app",
          fetchedAt: READ,
        },
        { url: X_PRICING, quote: "| `GET /2/users/{id}/mentions` | Your mentions |", fetchedAt: READ },
        {
          url: X_PRICING,
          quote: "All resources are deduplicated within a **24-hour UTC day window**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-ppu-terms",
      text: "Clicking Pay to buy credits accepts the separate X Developer PPU Agreement, and buying credits requires a verified phone number.",
      label: "official",
      sources: [
        {
          url: X_PPU,
          quote:
            "By clicking “Pay,” and purchasing credits for use on Paid Services, or by otherwise accessing or using any Licensed Material, you agree to the terms of our Agreement.",
          fetchedAt: READ,
        },
        { url: X_PPU, quote: "A verified phone number is required to purchase Credits.", fetchedAt: READ },
      ],
    },
    {
      id: "c-x-credits-blocked",
      text: "X blocks API requests when the credit balance is zero or negative or the spending limit is reached (402 Payment Required, credits-depleted); auto-recharge tops up at most once every 5 minutes.",
      label: "official",
      sources: [
        {
          url: X_PRICING,
          quote:
            "It is possible for an account credit balance to go slightly negative. In this case, API requests will be blocked until you add credits to cover the negative balance.",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote: "When the limit is reached, API requests will be blocked until the next billing cycle.",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote: "**One top-up per 5-minute window.** Automatic charges can trigger at most once every 5 minutes",
          fetchedAt: READ,
        },
        { url: X_CHANGELOG, quote: "402 Payment Required ... credits-depleted", fetchedAt: READ },
      ],
    },

    // X: app and OAuth 2.0
    {
      id: "c-x-app-types",
      text: "New X apps are OAuth 2.0 only (OAuth 1.0a is disabled for them and retires on 31 January 2027); Web App and Automated App or Bot are confidential clients with a Client Secret, Native App and Single page App are public clients.",
      label: "official",
      sources: [
        {
          url: X_AUTH_CODE,
          quote:
            "Newly created apps use **OAuth 2.0** only — OAuth 1.0a is disabled for newly created apps and is scheduled to be retired on **January 31, 2027**.",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_CODE,
          quote:
            "Your options are Native App, Single page App, Web App, Automated App, or bot. Native App and Single page Apps are public clients and Web App and Automated App or bots are confidential clients.",
          fetchedAt: READ,
        },
        {
          url: X_GETTING_ACCESS,
          quote: "Identify your app and sign OAuth 1.0a requests (existing apps only).",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-callback",
      text: "The redirect_uri must exactly match one of the app's Callback URLs (including trailing slashes); an app holds up to 10, and local development uses http://127.0.0.1, not localhost.",
      label: "official",
      sources: [
        {
          url: X_AUTH_CODE,
          quote:
            "This value must correspond to one of the Callback URLs defined in your App’s settings. For OAuth 2.0, you will need to have[exact match validation](https://datatracker.ietf.org/doc/html/rfc6749#section-10.6)for your callback URL.",
          fetchedAt: READ,
        },
        { url: X_APPS, quote: "URLs must match exactly (including trailing slashes)", fetchedAt: READ },
        { url: X_APPS, quote: "Maximum of **10 callback URLs** per app", fetchedAt: READ },
        { url: X_APPS, quote: "For local development, use `http://127.0.0.1` (not `localhost`)", fetchedAt: READ },
      ],
    },
    {
      id: "c-x-oauth-endpoints",
      text: "Users approve the app at https://x.com/i/oauth2/authorize, and the code is exchanged at POST https://api.x.com/2/oauth2/token; X's authorization server metadata advertises the same two URLs.",
      label: "official",
      sources: [
        {
          url: X_USER_TOKEN,
          quote:
            "An example URL to redirect the user to would look like this: ... https://x.com/i/oauth2/authorize?response_type=code",
          fetchedAt: READ,
        },
        {
          url: X_USER_TOKEN,
          quote: "You can make a POST request to the following endpoint: ... https://api.x.com/2/oauth2/token",
          fetchedAt: READ,
        },
        {
          url: X_MCP,
          quote:
            "advertising `authorization_endpoint` (`https://x.com/i/oauth2/authorize`), `token_endpoint` (`https://api.x.com/2/oauth2/token`)",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-pkce",
      text: "X's user flow is the authorization code grant with PKCE: the authorize URL must carry code_challenge and code_challenge_method, and the token request carries the code_verifier.",
      label: "official",
      sources: [
        {
          url: X_AUTH_CODE,
          quote:
            "We support [authorization code](https://oauth.net/2/grant-types/authorization-code/) with [PKCE](https://oauth.net/2/pkce/) and [refresh token](https://oauth.net/2/grant-types/refresh-token/) as [grant types](https://oauth.net/2/grant-types/) for user authorization.",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_CODE,
          quote:
            "To construct an OAuth 2.0 authorize URL, you will need to ensure you have the following parameters in the authorization URL.",
          fetchedAt: READ,
        },
        {
          url: X_USER_TOKEN,
          quote:
            "Additionally, you should have in your request: `code`, `grant_type`, `client_id` and `redirect_uri`, and the `code_verifier`.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-pkce-method",
      text: "X's OAuth reference says code_challenge_method can be S256 or plain and its examples use plain, but X's authorization server metadata advertises S256 only.",
      label: "docs-disagree",
      sources: [
        {
          url: X_AUTH_CODE,
          quote: "code_challenge_method | Specifies the method you are using to make a request (S256 OR plain).",
          fetchedAt: READ,
        },
        {
          url: X_MCP,
          quote: "PKCE (`S256`), `authorization_code` and `refresh_token` grants",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-basic-auth",
      text: "Confidential clients authenticate to the token endpoint with HTTP Basic auth (base64 of client ID and secret) and need no client_id in the body; X rejects client_secret_post; requests are form-encoded.",
      label: "official",
      sources: [
        {
          url: X_USER_TOKEN,
          quote:
            "If you are working with confidential clients, you will need to use a [basic authentication](https://datatracker.ietf.org/doc/html/rfc2617#section-2) scheme for generating an authorization header with base64 encoding while making requests to the token endpoints.",
          fetchedAt: READ,
        },
        {
          url: X_USER_TOKEN,
          quote: "You will need to pass in the `Content-Type` of `application/x-www-form-urlencoded` via a header.",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_CODE,
          quote:
            "You don’t need client id for confidential clients with a valid Authorization Header. You still are required to include Client Id in the body for the requests with a public client.",
          fetchedAt: READ,
        },
        {
          url: X_MCP,
          quote: "X supports `none` (PKCE only) and `client_secret_basic`, not `client_secret_post`",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-token-lifetimes",
      text: "The authorization code must be exchanged within 30 seconds; access tokens last 2 hours; a refresh token is issued only with offline.access, lasts about 6 months and is single-use: each refresh returns a new one and the old one stops working.",
      label: "official",
      sources: [
        {
          url: X_AUTH_CODE,
          quote:
            "You will have to exchange it with an access token within 30 seconds, or the auth_code will expire.",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_CODE,
          quote:
            "By default, the access token you create through the Authorization Code Flow with PKCE will only stay valid for two hours unless you’ve used the `offline.access` scope.",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_CODE,
          quote:
            "If the scope `offline.access` is applied an OAuth 2.0 refresh token will be issued. With this refresh token, you obtain an access token. If this scope is not passed, we will not generate a refresh token.",
          fetchedAt: READ,
        },
        {
          url: X_TOKEN_EXCHANGE,
          quote: "Access token: 2 hours. Refresh token: about 6 months, single-use",
          fetchedAt: READ,
        },
        {
          url: X_TOKEN_EXCHANGE,
          quote:
            "**Refresh tokens are single-use.** Each refresh returns a new refresh token, and the one you sent stops working. Save the new one before you use the new access token.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-faq-expiry",
      text: "X's authentication FAQ says access tokens are not explicitly expired (true of OAuth 1.0a tokens), while the OAuth 2.0 reference says they last two hours.",
      label: "docs-disagree",
      sources: [
        {
          url: X_AUTH_FAQ,
          quote:
            "Access tokens are not explicitly expired. An access token will be invalidated if a user explicitly revokes an application in their X account settings, or if X suspends an application.",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_CODE,
          quote:
            "By default, the access token you create through the Authorization Code Flow with PKCE will only stay valid for two hours",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-scopes",
      text: "X's OAuth 2.0 scopes include tweet.read, tweet.write, users.read, offline.access and media.write; posting needs tweet.read, tweet.write and users.read, and GET /2/users/me needs tweet.read and users.read.",
      label: "official",
      sources: [
        {
          url: X_AUTH_CODE,
          quote:
            "| tweet.read | All the Tweets you can view, including Tweets from protected accounts. | | tweet.write | Tweet and Retweet for you. |",
          fetchedAt: READ,
        },
        { url: X_AUTH_CODE, quote: "| users.read | Any account you can view, including protected accounts. |", fetchedAt: READ },
        { url: X_AUTH_CODE, quote: "| offline.access | Stay connected to your account until you revoke access. |", fetchedAt: READ },
        { url: X_AUTH_CODE, quote: "| media.write | Upload media. |", fetchedAt: READ },
        {
          url: X_AUTH_MAPPING,
          quote: "Post a Tweet ... ✅ Scopes: tweet.read tweet.write users.read",
          fetchedAt: READ,
        },
        {
          url: X_AUTH_MAPPING,
          quote: "Get information about an authenticated user ... ✅ Scopes: tweet.read users.read",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-first-call",
      text: "GET https://api.x.com/2/users/me with the access token as a Bearer header returns the authenticated user and is limited to 75 requests per 15 minutes per user. The pricing page lists User: Read at $0.010 per resource but does not name this endpoint.",
      label: "official",
      sources: [
        { url: X_RATE_LIMITS, quote: "| GET | `/2/users/me` | — | 75/15min |", fetchedAt: READ },
        {
          url: X_TOKEN_EXCHANGE,
          quote: 'curl "https://api.x.com/2/users/me" ... --header "Authorization: Bearer $ACCESS_TOKEN"',
          fetchedAt: READ,
        },
        { url: X_GET_ME, quote: "Retrieves details of the authenticated user.", fetchedAt: READ },
        { url: X_PRICING, quote: "**User: Read** | $0.010 per resource", fetchedAt: READ },
      ],
    },
    {
      id: "c-x-rate-limits",
      text: "Limits are per 15 minutes unless noted, per app and per user: POST /2/tweets allows 10,000 per 24 hours per app and 100 per 15 minutes per user; mentions and recent search allow 450 per app and 300 per user per 15 minutes; going over returns 429, and you wait for the retry-after header, falling back to x-rate-limit-reset.",
      label: "official",
      sources: [
        {
          url: X_RATE_LIMITS,
          quote:
            "Rate limits control the number of requests you can make to each endpoint. Exceeding limits results in a 429 error until the window resets.",
          fetchedAt: READ,
        },
        { url: X_RATE_LIMITS, quote: "| POST | `/2/tweets` | 10,000/24hrs | 100/15min |", fetchedAt: READ },
        { url: X_RATE_LIMITS, quote: "| GET | `/2/users/:id/mentions` | 450/15min | 300/15min |", fetchedAt: READ },
        { url: X_RATE_LIMITS, quote: "| GET | `/2/tweets/search/recent` | 450/15min | 300/15min |", fetchedAt: READ },
        {
          url: X_RATE_LIMITS,
          quote:
            "Check the `retry-after` header (seconds to wait) first; it accounts for 1-second, 15-minute, and 24-hour limits without clock skew ... Fall back to `x-rate-limit-reset` (or the 24-hour reset header) if `retry-after` is absent",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-error-codes",
      text: "X returns 429 both for rate limits (rate-limit-exceeded) and for the monthly usage cap (usage-capped, Monthly usage cap exceeded), and 402 Payment Required when the credit balance is depleted; the pay-per-use monthly cap is 3 million post reads.",
      label: "official",
      sources: [
        {
          url: X_RESPONSE_CODES,
          quote: "| **429** | Too Many Requests | Rate limit or usage cap exceeded |",
          fetchedAt: READ,
        },
        {
          url: X_RESPONSE_CODES,
          quote:
            "| `.../credits-depleted` | Account credit balance is depleted (`402 Payment Required`, includes `billing_url`) | | `.../usage-capped` | Monthly usage cap exceeded (`429 Too Many Requests`, includes `used` and `cap`) | | `.../rate-limit-exceeded` | Rate limit exceeded |",
          fetchedAt: READ,
        },
        {
          url: X_PRICING,
          quote: "Pay-per-usage plans are capped at **3 million Post reads per monthly billing cycle**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-x-reply-rules",
      text: "Since 23 February 2026 programmatic replies are only allowed when the original author summoned the account (mention or quote); X's policies also require consent before automated replies or messages, forbid identical posts across accounts, allow only one app per use case (clearly labelled dev, staging and prod apps of the same service are the only exception), forbid making end users register their own apps, and forbid training foundation models on X content.",
      label: "official",
      sources: [
        {
          url: X_CHANGELOG,
          quote:
            "Programmatic replies via `POST /2/tweets` are now only permitted when the original Post’s author has “summoned” the replier (by @mentioning that account or quoting one of its Posts). Additional restrictions apply to programmatically @mentioning or quoting users.",
          fetchedAt: READ,
        },
        {
          url: X_RESTRICTED,
          quote:
            "Always get a user’s explicit consent before sending them [automated replies or messages](https://devcommunity.x.com/t/policy-clarification-automated-replies-and-mentions/94444)",
          fetchedAt: READ,
        },
        {
          url: X_RESTRICTED,
          quote:
            "Never post identical or substantially similar content across [multiple accounts](https://blog.x.com/developer/en_us/topics/tips/2018/automation-and-the-use-of-multiple-accounts.html)",
          fetchedAt: READ,
        },
        {
          url: X_RESTRICTED,
          quote:
            "requiring your end users to register applications for the purpose of using your tool or service could result in enforcement actions against you",
          fetchedAt: READ,
        },
        {
          url: X_RESTRICTED,
          quote:
            "You are not permitted to register multiple applications for a single use case, or substantially similar or overlapping use cases.",
          fetchedAt: READ,
        },
        {
          url: X_RESTRICTED,
          quote:
            "The only exception to this rule is to create development (“dev”), staging, and production (“prod”) instances of the same service. Ensure that these applications are clearly labeled (for instance, in the application name or description)",
          fetchedAt: READ,
        },
        {
          url: X_RESTRICTED,
          quote:
            "X prohibits any use of the X APIs and/or X Content to fine-tune or train a foundation or frontier model",
          fetchedAt: READ,
        },
      ],
    },

    // Estimates
    {
      id: "c-est-x-setup",
      text: "On X's side (developer sign-up, buying credits, creating and configuring the app) expect about 20–45 minutes in total.",
      label: "estimate",
      estimateReason:
        "Three short console flows with no review: an agreement and a profile form, a card payment with a phone check, and one app settings page plus copying three credentials. Not timed by hand.",
    },
    {
      id: "c-est-composio-setup",
      text: "The Composio side (opening the auth config, pasting credentials, one test connection) takes about 18–30 minutes in total.",
      label: "estimate",
      estimateReason:
        "Two short dashboard forms and one consent click, plus one read and one test post; the 2-hour re-check is a single repeat call. Not timed by hand.",
    },
  ],

  docs: [
    {
      url: COMPOSIO_TWITTER,
      title: "Twitter (toolkit page)",
      publisher: "Composio",
      summary:
        "Composio's Twitter toolkit page: no managed app, step-by-step X app setup, the three values the auth config needs, scopes and troubleshooting. Open it for Composio's own setup steps.",
    },
    {
      url: COMPOSIO_WHITE_LABEL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary:
        "Explains the provider callback (v3) versus your app's own callbackUrl. Open it when you are unsure which redirect URI to register on X.",
    },
    {
      url: X_GETTING_ACCESS,
      title: "Getting Access",
      publisher: "X Docs",
      summary: "X's three-step sign-up: developer account, app, and which credentials you get and need.",
    },
    {
      url: X_PRICING,
      title: "X API pay-per-usage pricing and credits",
      publisher: "X Docs",
      summary:
        "Per-resource and per-request prices, the monthly read cap, Owned Reads, deduplication, auto-recharge and spending limits. Open it to estimate what your agent will cost.",
    },
    {
      url: X_PPU,
      title: "X Developer PPU Agreement",
      publisher: "X",
      summary: "The separate agreement you accept when you click Pay to buy credits, including the verified phone number rule.",
    },
    {
      url: X_AUTH_CODE,
      title: "OAuth 2.0 Authorization Code Flow with PKCE (reference)",
      publisher: "X Docs",
      summary:
        "Token lifetimes, offline.access and refresh tokens, confidential versus public clients, the full scope list and the authorize parameters.",
    },
    {
      url: X_USER_TOKEN,
      title: "OAuth 2.0 Authorization Code Flow with PKCE (step by step)",
      publisher: "X Docs",
      summary:
        "The raw flow with example requests: authorize URL, token exchange for public and confidential clients, refresh and revoke. Open it when you write the flow yourself.",
    },
    {
      url: X_TOKEN_EXCHANGE,
      title: "Migrate from OAuth 1.0a to OAuth 2.0",
      publisher: "X Docs",
      summary:
        "X's migration page for moving users from OAuth 1.0a to OAuth 2.0; the only page that states refresh tokens are single-use and last about 6 months. Open it before you write refresh handling.",
    },
    {
      url: X_RATE_LIMITS,
      title: "X API Rate Limits",
      publisher: "X Docs",
      summary: "Per-app and per-user limits for every v2 endpoint, the rate-limit headers and the 429 response.",
    },
    {
      url: X_CHANGELOG,
      title: "X API changelog",
      publisher: "X Docs",
      summary:
        "Platform changes, including the February 2026 pay-per-use launch and the rule that programmatic replies need the author to summon the account.",
    },
  ],

  videos: [
    {
      youtubeId: "FzvTg6sYnec",
      title: "Devs in the Details: How to Create a Twitter Bot",
      channel: "Twitter Dev",
      official: true,
      note:
        "A 2022 walkthrough from X's developer channel (then Twitter Dev) of a bot that posts through API v2, with a chapter on authenticating on behalf of another user. Much has changed: the old developer portal is now console.x.com, there is no free tier for new accounts, every post costs credits, and replies are now limited to accounts that were mentioned or quoted.",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://x.com/i/oauth2/authorize",
    tokenUrl: "https://api.x.com/2/oauth2/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: {},
    clientAuth: "basic",
    tokenRequest: "form",
    refresh: "optional",
    pkce: "required",
    firstCall: {
      method: "GET",
      url: "https://api.x.com/2/users/me",
      what: "the connected account's id, name and username (needs tweet.read and users.read; likely billed as one User read, $0.010, though X's pricing page does not name this endpoint)",
    },
    notes: [
      "Exchange the code at once: X's authorization code expires 30 seconds after the user approves.",
      "Web App and Automated App or Bot are confidential clients: send the client ID and secret as HTTP Basic auth and leave client_id out of the body. X rejects the secret in the body (client_secret_post). Public clients (Native App, Single page App) send client_id in the body and no secret.",
      "Use code_challenge_method=S256. X's reference allows plain and its examples use it, but its server metadata lists only S256.",
      "Access tokens last 2 hours. You get a refresh token only if offline.access is in the scopes. Refresh tokens last about 6 months and are single-use: save the new one from every refresh before using the new access token, and run one refresh per user at a time.",
      "The redirect_uri must match a Callback URL on the app exactly, trailing slash included. For local testing register http://127.0.0.1, not localhost.",
      "Every call costs credits. With an empty balance X answers 402 Payment Required (credits-depleted) even though the token is valid.",
    ],
    claimIds: [
      "c-x-oauth-endpoints",
      "c-x-pkce",
      "c-x-pkce-method",
      "c-x-basic-auth",
      "c-x-token-lifetimes",
      "c-x-callback",
      "c-x-scopes",
      "c-x-first-call",
      "c-x-credits-blocked",
    ],
  },

  composio: {
    toolkitSlug: "TWITTER",
    toolkitDocsUrl: COMPOSIO_TWITTER,
    authSchemes: ["OAUTH2"],
    managedOAuth: "no",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: [
      "Client id",
      "Client secret",
      "Application Bearer Token",
      "Scopes",
      "Redirect URI (oauth_redirect_uri)",
    ],
    note:
      "No managed app: Composio removed its managed X credentials in February 2026, so you bring your own X app and pay X for every call. Copy the redirect URI from your own Twitter auth config, register exactly that value as the app's Callback URI, and set oauth_redirect_uri to the same value: Composio's Twitter page prints /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback. The Bearer Token must come from the same X app as the Client ID and Secret.",
    claimIds: ["c-composio-no-managed", "c-callback-disagree", "c-composio-auth-config"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "There is no managed X app on Composio to start on, so build on your own X app from day one.",
      "If you used Composio's managed X credentials before February 2026, those connections stopped working: create your own app and have every user reconnect.",
      "Need separate apps for development and production? X allows clearly labelled dev, staging and prod apps for the same service, but not one app per customer.",
    ],
    switchCost: [],
    claimIds: ["c-composio-no-managed", "c-x-reply-rules"],
  },

  guidance: [
    {
      title: "What the agent will cost",
      items: [
        "There is no free tier for new accounts: buy credits before the first call. One-time free credits ($20 after the first purchase, up to $50 more on the first auto-recharge) expire after 3 months.",
        "Writes: $0.015 per post, $0.200 per post that contains a URL, $0.010 per summoned reply. Strip links from posts when you can.",
        "Reads: $0.005 per post and $0.010 per user returned; the same resource is billed once per UTC day. Pay-per-use accounts are capped at 3 million post reads a month.",
        "Team path: if the X account the agent uses also owns the developer app, reads of its own posts, mentions, followers and bookmarks cost $0.001 each (Owned Reads).",
        "Set a spending limit before the agent runs. When the balance or limit runs out, every call fails until you top up.",
      ],
      claimIds: ["c-x-pay-per-use", "c-x-prices", "c-x-credits-blocked"],
    },
    {
      title: "Pick the scopes",
      items: [
        "Every path: tweet.read, users.read and offline.access. Without offline.access the connection dies after 2 hours.",
        "Posting: add tweet.write; add media.write only if the agent attaches images or video.",
        "Composio's default scope list also asks for DMs, likes, lists and bookmarks: remove what the agent does not call, then reconnect existing accounts.",
      ],
      claimIds: ["c-x-scopes", "c-x-token-lifetimes", "c-composio-scopes"],
    },
    {
      title: "Rules for an agent that posts",
      items: [
        "Reply only to posts that mention or quote the connected account: since 23 February 2026 X rejects other programmatic replies.",
        "Get explicit consent before sending automated replies or messages, and stop at once when someone opts out.",
        "Never post identical or near-identical text across several accounts.",
        "Do not use X content to train or fine-tune a foundation model.",
      ],
      claimIds: ["c-x-reply-rules"],
    },
    {
      title: "Rate limits that matter",
      items: [
        "Posting: 100 posts per 15 minutes per account and 10,000 per 24 hours for the whole app, shared by every customer who connects.",
        "Mentions and recent search: 300 requests per 15 minutes per user, 450 per app.",
        "GET /2/users/me: 75 requests per 15 minutes per user, so cache the user ID instead of calling it before every action.",
      ],
      claimIds: ["c-x-rate-limits", "c-x-first-call"],
    },
  ],

  gotchas: [
    {
      title: "Composio's managed X app is gone",
      detail:
        "Composio removed its managed X credentials in February 2026. Older tutorials that connect X with one click on Composio no longer work, and existing managed connections stopped working. Every connection now needs your own X app, and every call is billed to your X credits.",
      claimIds: ["c-composio-no-managed"],
    },
    {
      title: "The authorization code lasts 30 seconds",
      detail:
        "X's code expires 30 seconds after the user approves, far shorter than most providers. Exchange it in the callback request itself, never in a background job or queue.",
      claimIds: ["c-x-token-lifetimes"],
    },
    {
      title: "Refresh tokens are single-use",
      detail:
        "Each refresh returns a new refresh token and the old one stops working. Two workers refreshing the same user at once leave one of them with a dead token, and the user has to sign in again. Lock per user and save the new token before using the new access token.",
      claimIds: ["c-x-token-lifetimes"],
    },
    {
      title: "X's own docs disagree on token expiry and PKCE",
      detail:
        "The authentication FAQ says access tokens are not explicitly expired; that describes OAuth 1.0a. OAuth 2.0 access tokens last 2 hours. The OAuth reference allows code_challenge_method=plain and its examples use it, but the server metadata advertises only S256: use S256.",
      claimIds: ["c-x-faq-expiry", "c-x-pkce-method"],
    },
    {
      title: "API Key and Secret are not the OAuth 2.0 credentials",
      detail:
        "The console shows an API Key and API Key Secret when you create the app; those are for OAuth 1.0a, which new apps cannot use. Composio and the raw flow need the OAuth 2.0 Client ID and Client Secret from Keys and Tokens, and the app type must be Web App, Automated App or Bot to get a secret.",
      claimIds: ["c-composio-app-steps", "c-x-app-types"],
    },
    {
      title: "A post with a link costs over 13 times a plain post",
      detail:
        "Post: Create is $0.015, but Post: Create (with URL) is $0.200. An agent that adds a link to every post spends most of its budget on links.",
      claimIds: ["c-x-prices"],
    },
    {
      title: "Composio's docs give two different callback URLs",
      detail:
        "The Twitter toolkit page says to register https://backend.composio.dev/api/v1/auth-apps/add. The white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and calls the v1 path a legacy default. Copy the value from your own auth config, register exactly that on X, and set oauth_redirect_uri to the same value.",
      claimIds: ["c-callback-disagree"],
    },
  ],

  couldNotVerify: [
    "Whether Composio's refresh handling copes with X's single-use refresh tokens when several tool calls run at once. Composio says offline.access lets it refresh, but no page covers concurrency, and nobody has tested it for this guide.",
    "Which callback URL the Composio dashboard shows today for a new Twitter auth config (v1 or v3). The docs disagree and the dashboard was not checked.",
    "The exact Developer Console menu names (Apps > Create App, User authentication settings, Keys and Tokens, Project Access) come from Composio's steps and screenshots and X's docs; the live console was not opened for this guide.",
    "Whether a brand-new developer account can make any call at all before buying credits. X's pages describe no free allowance for new accounts, only free access for Public Utility Apps and vouchers for legacy free-tier users.",
    "The 'about 6 months' refresh token lifetime is stated on X's OAuth 1.0a migration page, not on the main OAuth 2.0 reference.",
    "Whether a new developer account can still buy a Basic or Pro subscription. X's pricing page says 'No subscriptions', while the February 2026 changelog says Basic and Pro plans remain available and existing subscribers can opt in to pay-per-use.",
    "What GET /2/users/me costs. X's pricing page lists User: Read at $0.010 per resource but does not name this endpoint, so 'one User read' is an inference.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
