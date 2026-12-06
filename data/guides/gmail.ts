import type { GuideInput } from "../../lib/guide-schema";

/**
 * Gmail (Google). Hand-checked against official Google and Composio pages on 2026-12-06.
 * Difficulty follows the scope: Internal = no review, Testing = install cap,
 * gmail.send = sensitive review, gmail.readonly / gmail.modify / mail.google.com = restricted review + CASA.
 */

const D = "2026-12-06";

const GMAIL_SCOPES = "https://developers.google.com/workspace/gmail/api/auth/scopes";
const AUDIENCE = "https://support.google.com/cloud/answer/15549945";
const SENSITIVE = "https://developers.google.com/identity/protocols/oauth2/production-readiness/sensitive-scope-verification";
const RESTRICTED = "https://developers.google.com/identity/protocols/oauth2/production-readiness/restricted-scope-verification";
const FAQ = "https://support.google.com/cloud/answer/13463817";
const MSG_MODIFY = "https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.messages/modify";
const DRAFT_CREATE = "https://developers.google.com/workspace/gmail/api/reference/rest/v1/users.drafts/create";
const COMPOSIO_GMAIL = "https://docs.composio.dev/toolkits/gmail.md";
const COMPOSIO_MIGRATE = "https://docs.composio.dev/docs/migration-guide/managed-to-own-app.md";
const COMPOSIO_WHITELABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const WEB_SERVER = "https://developers.google.com/identity/protocols/oauth2/web-server";
const OAUTH_OVERVIEW = "https://developers.google.com/identity/protocols/oauth2";
const OIDC = "https://developers.google.com/identity/openid-connect/openid-connect";
const DISCOVERY = "https://accounts.google.com/.well-known/openid-configuration";
const GET_PROFILE = "https://developers.google.com/workspace/gmail/api/reference/rest/v1/users/getProfile";

const guide = {
  id: "gmail",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Gmail",
    provider: "Google",
    homepage: "https://www.google.com/gmail/about/",
    developerPortal: "https://console.cloud.google.com/auth/overview",
    docsHome: "https://developers.google.com/workspace/gmail/api/guides",
  },
  oneLiner:
    "Difficulty follows the scope: your own Workspace team needs no review, sending for customers needs a review of up to 10 business days, and reading their mail needs a longer review plus a yearly security assessment.",
  lastChecked: D,

  useCases: [
    {
      id: "internal",
      label: "Our own team's Gmail (Google Workspace)",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "Everyone who connects is in your own Google Workspace or Cloud Identity organization. Choose the Internal user type and Google does not review the app, whichever Gmail scopes you use. You need the Cloud project inside a Google Cloud Organization.",
      scopes: [
        {
          name: "https://www.googleapis.com/auth/gmail.readonly",
          tier: "restricted",
          purpose: "Read and search the team's mail so the agent can summarise or triage it.",
          claimIds: ["c-gmail-read-restricted"],
        },
        {
          name: "https://www.googleapis.com/auth/gmail.send",
          tier: "sensitive",
          purpose: "Send mail as the connected team member.",
          claimIds: ["c-gmail-send-sensitive"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note: "Composio's docs do not say which Gmail scopes Google has approved for its managed app. For your own team, an Internal app of your own takes about an hour and avoids the question.",
        claimIds: ["c-composio-managed-approvals"],
      },
      stepIds: ["create-project", "enable-gmail-api", "audience-internal", "data-access-scopes", "create-client", "composio-auth-config"],
      keywords: ["internal", "my team", "our team", "our workspace", "company gmail", "employees", "own inbox", "google workspace", "in-house", "colleagues"],
    },
    {
      id: "testing",
      label: "Prototype with up to 100 test users",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "Prototype only. An External app left in Testing needs no review, but only the test users you list (up to 100) can connect, and every grant expires 7 days after consent, so a long-running agent stops working each week until the user reconnects. If only your own Google account will ever connect, Personal mode in a separate project avoids the 7-day expiry.",
      scopes: [
        {
          name: "https://www.googleapis.com/auth/gmail.readonly",
          tier: "restricted",
          purpose: "Read and search the test user's mail.",
          claimIds: ["c-gmail-read-restricted"],
        },
        {
          name: "https://www.googleapis.com/auth/gmail.send",
          tier: "sensitive",
          purpose: "Send mail as the test user.",
          claimIds: ["c-gmail-send-sensitive"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note: "Composio offers a managed Gmail app, but its docs say the toolkit defaults are not a list of scopes Google approved for it. Connect a test account with managed auth and read the consent screen.",
        claimIds: ["c-composio-gmail", "c-composio-managed-approvals"],
      },
      stepIds: [
        "create-project",
        "enable-gmail-api",
        "audience-external",
        "data-access-scopes",
        "create-client",
        "composio-auth-config",
        "testing-limits",
      ],
      keywords: ["prototype", "testing", "test users", "demo", "proof of concept", "poc", "hackathon", "beta", "personal gmail", "gmail.com account", "try it out"],
    },
    // Keep read-for-customers before send-for-customers: when a task's words hit both paths equally
    // ("read email and send replies"), lib/match.ts keeps the first, and an agent that reads customer
    // mail needs the restricted path whatever the access answer.
    {
      id: "read-for-customers",
      label: "Read or manage my customers' Gmail",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "Your agent reads and searches customer mail, so this path asks for gmail.readonly. If it also labels, archives, marks read or drafts replies, ask for gmail.modify instead (it covers reading too; never both), and decide before you submit, because adding it after approval means another review. Both are restricted: Google's FAQ puts the review at about 6 weeks with the security assessment included (CASA, needed when the mail is stored on or passes through a server, and repeated every year), and gives no figure for the assessment alone.",
      // One scope only: the code examples request every scope listed here. gmail.modify, the
      // alternative for agents that also change mail, is named in the summary and the purpose below.
      scopes: [
        {
          name: "https://www.googleapis.com/auth/gmail.readonly",
          tier: "restricted",
          purpose:
            "Read and search messages to summarise, triage or extract from them. If the agent also labels, archives, marks read or drafts replies, use https://www.googleapis.com/auth/gmail.modify (also restricted; it covers reading) instead of this scope everywhere you list scopes: Data Access, the Composio auth config and the code that creates it. Never ask for both.",
          claimIds: ["c-gmail-read-restricted", "c-gmail-manage-scopes"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note: "Composio offers a managed Gmail app and its default config even asks for https://mail.google.com/, but Composio says the defaults are not a list of scopes Google approved for that app. Test with managed auth before you promise customers anything.",
        claimIds: ["c-composio-gmail", "c-composio-default-scopes", "c-composio-managed-approvals"],
      },
      stepIds: [
        "create-project",
        "enable-gmail-api",
        "audience-external",
        "data-access-scopes",
        "create-client",
        "composio-auth-config",
        "prepare-site",
        "branding",
        "demo-video",
        "submit-verification",
        "restricted-review",
        "casa",
      ],
      keywords: ["read email", "read emails", "inbox", "triage", "summarize", "summarise", "search mail", "label", "archive", "email assistant", "parse invoices", "extract from email", "monitor inbox", "draft replies"],
    },
    {
      id: "send-for-customers",
      label: "Send email from my customers' Gmail",
      whoConnects: "customers",
      access: "write",
      summary:
        "Your agent only sends mail. Ask for gmail.send alone: it is a sensitive scope, so Google reviews your app (up to 10 days on one Google page, 10 business days on another) after you publish a homepage, a privacy policy and a demo video.",
      scopes: [
        {
          name: "https://www.googleapis.com/auth/gmail.send",
          tier: "sensitive",
          purpose: "Send email as the user: replies, follow-ups, outreach.",
          claimIds: ["c-gmail-send-sensitive"],
        },
      ],
      managedCovers: {
        value: "unknown",
        note: "Composio offers a managed Gmail app, but its docs say the toolkit defaults do not show which scopes Google approved for it. Test with managed auth and check the consent screen before you rely on it for customers.",
        claimIds: ["c-composio-gmail", "c-composio-managed-approvals"],
      },
      stepIds: [
        "create-project",
        "enable-gmail-api",
        "audience-external",
        "data-access-scopes",
        "create-client",
        "composio-auth-config",
        "prepare-site",
        "branding",
        "demo-video",
        "submit-verification",
        "sensitive-review",
      ],
      keywords: ["send email", "send emails", "send mail", "outreach", "follow-up", "follow up", "reply on behalf", "send on behalf", "notifications", "cold email", "email campaigns", "send replies"],
    },
  ],
  defaultUseCase: "read-for-customers",

  steps: [
    {
      id: "create-project",
      title: "Create a Google Cloud project",
      actor: "you",
      gate: "none",
      detail:
        "The project owns your OAuth app. For the Internal path, create it inside your company's Google Cloud Organization; a project outside an organization cannot use the Internal user type.",
      substeps: [
        "Open the Google Cloud console and use the project picker at the top.",
        "Click New project, name it (for example \"my-agent-gmail\"), pick your organization as Location if you have one, and click Create.",
        "Keep separate projects for testing and for production if you plan to launch to customers.",
      ],
      links: [
        { label: "New project", url: "https://console.cloud.google.com/projectcreate" },
        { label: "Check the project's organization (IAM & admin > Settings)", url: "https://console.cloud.google.com/iam-admin/settings" },
      ],
      effortMinutes: { min: 3, max: 10, claimId: "c-est-console" },
      claimIds: ["c-internal", "c-publish-production"],
    },
    {
      id: "enable-gmail-api",
      title: "Enable the Gmail API",
      actor: "you",
      gate: "none",
      detail: "Composio's Gmail tool calls fail in a project where the Gmail API is not enabled.",
      substeps: ["Go to APIs & Services > Library.", "Search for Gmail API and click Enable. If the page shows Manage, it is already on."],
      links: [{ label: "Gmail API in the API Library", url: "https://console.cloud.google.com/apis/library/gmail.googleapis.com" }],
      effortMinutes: { min: 2, max: 5, claimId: "c-est-console" },
      ifBlocked: [
        {
          symptom: "Tool calls fail with \"Gmail API has not been used in project\".",
          cause: "The Gmail API is not enabled in the project that owns your OAuth client.",
          fix: "Enable it under APIs & Services > Library, wait a few minutes, and retry.",
          claimIds: ["c-composio-setup"],
        },
      ],
      claimIds: ["c-composio-setup"],
    },
    {
      id: "audience-internal",
      title: "Set up branding and choose the Internal user type",
      actor: "you",
      gate: "none",
      detail:
        "Internal limits sign-in to accounts in your organization and skips Google's review for every scope. A Workspace admin may still have to approve the app or allow its restricted Gmail scopes.",
      substeps: [
        "Go to Google Auth Platform > Branding. If you see \"Google Auth platform not configured yet\", click Get Started.",
        "Under App Information, enter the App name and choose a User support email. Click Next.",
        "Under Audience, select Internal. Click Next.",
        "Under Contact Information, enter an email for change notices. Click Next.",
        "Under Finish, read and agree to the Google API Services User Data Policy, click Continue, then Create.",
      ],
      links: [
        { label: "Google Auth Platform > Branding", url: "https://console.developers.google.com/auth/branding" },
        { label: "Google Auth Platform > Audience", url: "https://console.developers.google.com/auth/audience" },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-console" },
      ifBlocked: [
        {
          symptom: "Internal is not offered under Audience.",
          cause: "The project is not part of a Google Cloud Organization.",
          fix: "Check IAM & admin > Settings. If Location is blank, create the project under your organization or migrate it into one.",
          claimIds: ["c-internal"],
        },
        {
          symptom: "A user sees an org_internal error.",
          cause: "They are signing in with an account outside your organization.",
          fix: "Internal apps only work for your organization's accounts. For anyone else, use the Testing or customer paths.",
          claimIds: ["c-internal"],
        },
        {
          symptom: "Team members cannot grant gmail.readonly or other restricted scopes.",
          cause: "Your Workspace admin restricts which apps may use high-risk Gmail scopes.",
          fix: "Ask the admin to allow (trust) your app in the Workspace Admin console's app access controls.",
          claimIds: ["c-internal"],
        },
      ],
      claimIds: ["c-internal"],
    },
    {
      id: "audience-external",
      title: "Set up branding and choose External (starts in Testing)",
      actor: "you",
      gate: "none",
      detail:
        "External lets any Google account connect once you publish. A new External app starts in Testing, where only listed test users can connect. Never pick Personal in a project you plan to ship: that choice is permanent.",
      substeps: [
        "Go to Google Auth Platform > Branding. If you see \"Google Auth platform not configured yet\", click Get Started.",
        "Under App Information, enter the App name and User support email. Click Next.",
        "Under Audience, select External. Click Next.",
        "Under Contact Information, enter an email for change notices. Click Next.",
        "Under Finish, agree to the Google API Services User Data Policy, click Continue, then Create.",
        "Open Audience > Test users > Add users and add every account that will connect while you build.",
      ],
      links: [
        { label: "Google Auth Platform > Branding", url: "https://console.developers.google.com/auth/branding" },
        { label: "Google Auth Platform > Audience", url: "https://console.developers.google.com/auth/audience" },
      ],
      effortMinutes: { min: 5, max: 15, claimId: "c-est-console" },
      ifBlocked: [
        {
          symptom: "A colleague cannot connect and Google says access is blocked or the app is in testing.",
          cause: "Their account is not on the Test users list.",
          fix: "Add the account under Audience > Test users and have them connect again.",
          claimIds: ["c-testing-limits"],
        },
      ],
      claimIds: ["c-testing-limits", "c-personal-mode"],
    },
    {
      id: "data-access-scopes",
      title: "Add only the Gmail scopes your agent needs",
      actor: "you",
      gate: "none",
      detail:
        "The scope decides the path: gmail.send is sensitive, while gmail.readonly, gmail.modify and https://mail.google.com/ are restricted. Add the narrowest one, here and later in Composio.",
      substeps: [
        "Go to Google Auth Platform > Data Access and click Add or remove scopes.",
        "Pick the Gmail scope your agent needs: gmail.send to send only; gmail.readonly to read; gmail.modify to read and also label, archive, mark read or create drafts. Paste any scope missing from the list under Manually add scopes as a full URL and click Add to table.",
        "Click Update, then Save. Check which section each scope lands in: non-sensitive, sensitive or restricted.",
      ],
      links: [
        { label: "Google Auth Platform > Data Access", url: "https://console.developers.google.com/auth/scopes" },
        { label: "Gmail API scopes and their tiers", url: GMAIL_SCOPES },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-console" },
      claimIds: ["c-gmail-send-sensitive", "c-gmail-read-restricted", "c-gmail-manage-scopes", "c-composio-default-scopes"],
    },
    {
      id: "create-client",
      title: "Create a Web application client with Composio's redirect URI",
      actor: "you",
      gate: "none",
      detail:
        "Composio's docs print two different redirect URIs, so copy the one from your own Composio auth config form and register exactly that string. The client secret is your app's password: copy it before you close the dialog.",
      substeps: [
        "In Composio, open Auth Configs > Create > Gmail, choose OAuth 2.0 and Your Own Credentials, and copy the Redirect URI the form shows (the next step finishes the form).",
        "In Google, go to Google Auth Platform > Clients and click Create client.",
        "Set Application type to Web application and name the client.",
        "Under Authorized redirect URIs, paste the Redirect URI from Composio. Click Create.",
        "Copy the Client ID and Client secret now and store the secret in a secret manager.",
      ],
      links: [
        { label: "Google Auth Platform > Clients", url: "https://console.developers.google.com/auth/clients" },
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-console" },
      ifBlocked: [
        {
          symptom: "Google shows redirect_uri_mismatch when a user connects.",
          cause: "The URI registered in Google differs from the auth config's oauth_redirect_uri (Composio documents both a v1 and a v3 callback).",
          fix: "Make both values the exact same string, the Redirect URI from your Composio auth config, save the Google client, and connect again.",
          claimIds: ["c-redirect-uri-disagree"],
        },
      ],
      claimIds: ["c-redirect-uri-disagree", "c-composio-setup"],
    },
    {
      id: "composio-auth-config",
      title: "Create the Gmail auth config in Composio and connect a test account",
      actor: "you",
      gate: "none",
      detail:
        "Paste your client into a custom auth config and replace Composio's default scopes: the default asks for https://mail.google.com/, a restricted scope. Use the same scope list you added under Data Access.",
      substeps: [
        "In the Composio dashboard, go to Auth Configs > Create, select Gmail, name the config and click Next.",
        "Choose OAuth 2.0 and Your Own Credentials. Paste the Client ID and Client secret.",
        "Set Redirect URI (oauth_redirect_uri) to exactly the value you registered in Google.",
        "Remove https://mail.google.com/ and the other defaults you do not need; keep only the Gmail scopes you added under Data Access (gmail.send, gmail.readonly, or gmail.modify if the agent labels, archives or drafts), plus profile scopes only if your code needs the user's email address. Click Create Auth Config.",
        "Click Connect Account, sign in with a test user, approve the consent screen, and confirm the account shows Active under Accounts.",
      ],
      links: [
        { label: "Composio auth configs", url: "https://dashboard.composio.dev/~/project/auth-configs" },
        { label: "Composio Gmail toolkit docs", url: COMPOSIO_GMAIL },
      ],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-console" },
      ifBlocked: [
        {
          symptom: "A test user sees Google's unverified-app warning while the app is in Testing.",
          cause: "Expected: Google warns every test user before they grant scopes your app has not had verified.",
          fix: "Have the test user click Continue. Customers will see it too until verification, so do not send them a connect link before approval.",
          claimIds: ["c-testing-limits"],
        },
        {
          symptom: "Google shows \"This app is blocked\" and gives no way to continue.",
          cause: "The account is not allowed to grant these scopes: wrong audience, not on the test-user list, auth config scopes that do not match Data Access, or a Workspace admin policy.",
          fix: "Check the app's audience, the test-user list, that the auth config scopes match Data Access, and your Workspace admin's app access policy, then reconnect.",
          claimIds: ["c-blocked-signin"],
        },
      ],
      claimIds: ["c-composio-gmail", "c-composio-default-scopes", "c-composio-setup", "c-blocked-signin"],
    },
    {
      id: "testing-limits",
      title: "Live with Testing mode: 100 test users, grants expire after 7 days",
      actor: "you",
      gate: "install-cap",
      detail:
        "Testing needs no review, but only listed test users can connect (100 at most) and each grant, refresh token included, dies 7 days after consent. Fine for a prototype; an agent that runs on a schedule fails a week after each user connects.",
      substeps: [
        "Add each tester under Audience > Test users > Add users.",
        "Set a weekly reminder: every test user reconnects through Composio before 7 days pass.",
        "Watch for connections that stop refreshing and send those users a fresh connect link.",
        "Before real users arrive, move to Internal (your own organization) or to verification (customers).",
      ],
      links: [{ label: "Google Auth Platform > Audience", url: "https://console.developers.google.com/auth/audience" }],
      effortMinutes: { min: 10, max: 30, claimId: "c-est-testing-upkeep" },
      agentCan: "Track each connection's age and send the user a reconnect link on day 6.",
      youMust: "Add test users and keep the list at 100 or fewer.",
      ifBlocked: [
        {
          symptom: "The agent's Gmail calls start failing with auth errors about a week after a user connected.",
          cause: "Google expires test users' authorizations and refresh tokens seven days after consent.",
          fix: "Have the user reconnect. For anything long-running, switch to Internal or get the app verified. If the only account that connects is your own, a separate project in Personal mode has no 7-day expiry.",
          claimIds: ["c-testing-limits", "c-personal-mode"],
        },
        {
          symptom: "You need more than 100 people to connect.",
          cause: "Testing is capped at 100 test users.",
          fix: "Publish and complete verification for your scopes. Publish only when you are ready to submit for verification right away, and do not let real users connect to the published app before approval: unverified apps hit a lifetime 100-new-user cap that cannot be reset.",
          claimIds: ["c-testing-limits", "c-user-cap"],
        },
      ],
      claimIds: ["c-testing-limits", "c-personal-mode"],
    },
    {
      id: "prepare-site",
      title: "Publish a homepage and privacy policy on a domain you verify in Search Console",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Google wants a public homepage on a domain you own that describes the app and links to a privacy policy on the same domain. The privacy policy must say how you use Google user data.",
      substeps: [
        "Have your coding agent draft the homepage and privacy policy (prompt below).",
        "Publish both on your own domain, with no login wall and no redirect to another domain.",
        "Add the domain to Google Search Console and verify ownership with an account that is Owner or Editor on the Cloud project.",
        "In Google Auth Platform > Branding, add the domain under Authorized domains and fill in the Application home page and Application privacy policy link fields.",
      ],
      links: [
        { label: "Google Search Console", url: "https://search.google.com/search-console/about" },
        { label: "Homepage and privacy policy requirements", url: SENSITIVE },
      ],
      effortMinutes: { min: 120, max: 480, claimId: "c-est-verification-prep" },
      agentCan: "Draft both pages from your codebase and list exactly which Gmail data the agent reads, stores and sends.",
      youMust: "Own the domain, publish the pages, verify the domain, and have someone who can sign off review the privacy policy.",
      agentPrompt:
        "Draft two pages for my app's public website: (1) a homepage that names the app, describes what it does, explains why it asks for access to the user's Gmail, and links to the privacy policy; (2) a privacy policy that says exactly how the app accesses, uses, stores and shares Google user data from the Gmail scopes [LIST SCOPES], how users can ask for their data to be deleted, and states that the app's use of information received from Google APIs follows the Google API Services User Data Policy, including the Limited Use requirements. Base the data description on the code in this repository and flag anything you are unsure about.",
      ifBlocked: [
        {
          symptom: "Verification is held up over the homepage or the domain.",
          cause: "The homepage needs a login, the domain is not verified to you, or the privacy policy is on another domain.",
          fix: "Make the homepage public, verify the domain in Search Console, and host the privacy policy on the homepage's domain, linked from the consent screen.",
          claimIds: ["c-verification-requirements"],
        },
      ],
      claimIds: ["c-verification-requirements"],
    },
    {
      id: "branding",
      title: "Verify and publish your branding",
      actor: "you",
      gate: "none",
      detail:
        "You need published branding before you can request scope verification. Google's sensitive-scope page says the automated brand check usually takes a few minutes and that brand verification may run as part of the scope request; its FAQ and restricted-scope page say it typically takes 2-3 business days. This guide's approval wait adds no separate brand wait, so allow up to 3 more business days and start as soon as the site is live.",
      substeps: [
        "Go to Google Auth Platform > Branding and fill in the app name, logo, support email, developer contact, home page, privacy policy link and authorized domains.",
        "Click Verify Branding. Branding cannot be edited while the check runs.",
        "When the status shows Ready to publish, click Publish branding within 7 days, or the result expires.",
      ],
      links: [{ label: "Google Auth Platform > Branding", url: "https://console.developers.google.com/auth/branding" }],
      effortMinutes: { min: 10, max: 20, claimId: "c-est-console" },
      ifBlocked: [
        {
          symptom: "The automated brand check fails.",
          cause: "Google found issues it can show you, or could not decide automatically.",
          fix: "Fix the listed issues and click Verify Branding again, or request a manual review. Google's FAQ lists brand verification at 2-3 business days.",
          claimIds: ["c-brand-timing"],
        },
      ],
      claimIds: ["c-brand-timing", "c-verification-requirements"],
    },
    {
      id: "demo-video",
      title: "Record the demo video and upload it to YouTube as Unlisted",
      actor: "you",
      gate: "none",
      detail:
        "Reviewers watch a user grant your scopes and then watch each scope in use. Record after branding is published so the consent screen shows your real app name.",
      substeps: [
        "Show the full OAuth grant flow in English, starting from your app's connect button.",
        "Show the consent screen with your app name and the exact scopes you submit, and the address bar showing your OAuth client ID.",
        "Show each scope in use (for gmail.send: the agent sending a message; for gmail.readonly: the agent reading or summarising mail; for gmail.modify: the agent reading and then labelling, archiving or drafting a reply).",
        "Upload in YouTube Studio with Visibility set to Unlisted and keep the link.",
      ],
      links: [
        { label: "YouTube Studio", url: "https://studio.youtube.com/" },
        { label: "Demo video requirements", url: SENSITIVE },
      ],
      effortMinutes: { min: 60, max: 180, claimId: "c-est-verification-prep" },
      ifBlocked: [
        {
          symptom: "Google asks for a new video.",
          cause: "The video does not show the consent flow, the app name or client ID, or each scope being used.",
          fix: "Re-record covering the consent flow, app name, client ID in the address bar and every scope in use, then reply to Google's email with the new link.",
          claimIds: ["c-verification-requirements", "c-review-followup"],
        },
      ],
      claimIds: ["c-verification-requirements"],
    },
    {
      id: "submit-verification",
      title: "Publish the app and submit your scopes for verification",
      actor: "agent-drafts-you-submit",
      gate: "none",
      detail:
        "Clicking Publish app moves this project out of Testing and lets any Google account try to connect, but it verifies nothing, so submit right after. Until Google approves, do not give real users this app's connect link: keep them on Composio's managed app (if it covers your scopes) or on a separate Testing project with its own OAuth client and Composio auth config, as Google recommends, and have them reconnect to this app after approval.",
      substeps: [
        "Go to Google Auth Platform > Audience and click Publish app.",
        "Go to Google Auth Platform > Verification Center and open the data access request.",
        "Confirm the scopes match Data Access and your Composio auth config exactly.",
        "Paste a justification for each scope and why a narrower scope is not enough (your agent can draft it; prompt below), add up to three documentation links, and paste the YouTube link.",
        "Submit. Watch the developer contact and support email inboxes for questions from Google.",
      ],
      links: [
        { label: "Google Auth Platform > Verification Center", url: "https://console.developers.google.com/auth/verification" },
        { label: "Google Auth Platform > Audience", url: "https://console.developers.google.com/auth/audience" },
      ],
      effortMinutes: { min: 30, max: 90, claimId: "c-est-verification-prep" },
      agentCan: "Draft the per-scope justifications from the code that calls Gmail.",
      youMust: "Check the drafts, publish the app and press Submit.",
      agentPrompt:
        "Read this repository and find every Gmail API call my agent makes. For each OAuth scope I request ([LIST SCOPES]), write a 2-4 sentence justification for Google's OAuth verification form: which user-facing feature uses it, what data it touches, and why a narrower Gmail scope (for example gmail.send instead of https://mail.google.com/) would not work. If a narrower scope would work, say so instead.",
      claimIds: ["c-user-cap", "c-publish-production", "c-verification-requirements"],
    },
    {
      id: "sensitive-review",
      title: "Google reviews gmail.send (sensitive scope)",
      actor: "provider",
      gate: "review",
      detail:
        "Google's developer page says up to 10 days; its verification FAQ says 10 business days. This guide uses the larger figure. Google says the estimates are not guaranteed and depend on how fast you answer its emails.",
      substeps: [
        "Track the Data access status in the Verification Center.",
        "Answer Google's Trust & Safety emails quickly; the review can pause while it waits for you.",
        "Keep the app's scopes unchanged while the review runs.",
      ],
      links: [{ label: "Google Auth Platform > Verification Center", url: "https://console.developers.google.com/auth/verification" }],
      wait: {
        min: null,
        max: { value: 10, unit: "business-days" },
        known: true,
        claimIds: ["c-sensitive-wait"],
      },
      ifBlocked: [
        {
          symptom: "The review status says it is waiting on you, or Google emails asking for more information.",
          cause: "Trust & Safety needs more detail, and the review pauses until you answer.",
          fix: "Reply from the developer contact address with what they ask for, then check the Verification Center.",
          claimIds: ["c-review-followup"],
        },
        {
          symptom: "Google rejects the request.",
          cause: "Usually the homepage, privacy policy, domain, justification or video did not meet the requirements; rejected scopes stop working for users.",
          fix: "Fix every listed issue and resubmit all the materials.",
          claimIds: ["c-review-followup", "c-verification-requirements"],
        },
        {
          symptom: "Customers see an unverified-app warning while you wait.",
          cause: "The app requests gmail.send before Google approved it, which also counts against a lifetime 100-new-user cap.",
          fix: "Stop sending customers to this app's connect link until approval. Keep them on Composio's managed app (if it covers gmail.send) or on a separate Testing project and auth config.",
          claimIds: ["c-user-cap", "c-publish-production"],
        },
      ],
      claimIds: ["c-gmail-send-sensitive", "c-sensitive-wait", "c-verification-requirements"],
    },
    {
      id: "restricted-review",
      title: "Google reviews your restricted Gmail scope (gmail.readonly or gmail.modify)",
      actor: "provider",
      gate: "review",
      detail:
        "Google's FAQ puts restricted-scope verification at 6 weeks, security assessment included; its developer page says the assessment is why it can take several weeks. This guide uses the 6 weeks for this step and still shows the assessment's own wait as unknown, because Google says its estimates are not guaranteed and depend on how fast you respond, and choosing a lab, scanning and fixing findings depend on you and the lab.",
      substeps: [
        "Track the Data access status in the Verification Center.",
        "Answer Google's Trust & Safety emails quickly; the review can pause while it waits for you.",
        "Keep the app's scopes unchanged while the review runs. Adding a restricted scope later (for example gmail.modify after gmail.readonly) means another review and may need a new security assessment.",
        "Expect Google to contact you when it is time to start the security assessment (next step).",
      ],
      links: [{ label: "Google Auth Platform > Verification Center", url: "https://console.developers.google.com/auth/verification" }],
      wait: {
        min: null,
        max: { value: 6, unit: "weeks" },
        known: true,
        claimIds: ["c-restricted-wait"],
      },
      ifBlocked: [
        {
          symptom: "The review status says it is waiting on you, or Google emails asking for more information.",
          cause: "Trust & Safety needs more detail, and the review pauses until you answer.",
          fix: "Reply from the developer contact address with what they ask for.",
          claimIds: ["c-review-followup"],
        },
        {
          symptom: "Google asks you to justify or narrow a restricted Gmail scope.",
          cause: "Google expects the least access needed, for example no full mailbox access for an app that only sends mail.",
          fix: "Drop to the narrowest scope (gmail.send for sending, gmail.readonly for reading, gmail.modify only if the agent labels, archives or drafts) and resubmit.",
          claimIds: ["c-gmail-send-sensitive", "c-gmail-read-restricted", "c-gmail-manage-scopes"],
        },
      ],
      claimIds: [
        "c-gmail-read-restricted",
        "c-restricted-wait",
        "c-restricted-server-assessment",
        "c-review-followup",
        "c-user-cap",
        "c-casa",
      ],
    },
    {
      id: "casa",
      title: "Pass the CASA security assessment, and again every 12 months",
      actor: "you",
      gate: "security-assessment",
      detail:
        "If restricted Gmail data is stored on or passes through a server, your app must pass a security assessment under the App Defense Alliance's CASA framework. Google charges nothing: an app in scope for the free Tier 2 assessment can scan itself, otherwise you agree the price with an authorized lab. Google gives no separate figure for the assessment alone, and lab scheduling and fixing findings depend on you and the lab, so its wait is shown as unknown.",
      substeps: [
        "Wait for Google's Trust & Safety team to tell you to start; the assessment is the last step of the restricted review.",
        "When you learn your CASA tier, check whether you are in scope for the free Tier 2 self-scan. If not, or if you would rather not scan yourself, contact several CASA-authorized labs, compare scope and price, and pick one.",
        "Run the scans and questionnaire the lab asks for; for a Tier 3 assessment, give the lab read-only access to the cloud account that stores Google data.",
        "Fix every critical and high finding so the lab can issue its letter.",
        "Put the 12-month reassessment in the calendar: it is a full retest even if nothing changed.",
      ],
      links: [
        { label: "CASA (App Defense Alliance)", url: "https://appdefensealliance.dev/casa" },
        { label: "Google's security assessment FAQ", url: FAQ },
      ],
      effortMinutes: { min: 480, max: 2400, claimId: "c-est-casa" },
      wait: { min: null, max: null, known: false, claimIds: ["c-casa"] },
      youMust: "Self-scan if you are in scope for the free Tier 2 assessment, otherwise pick and pay a lab; give it access and fix its findings.",
      ifBlocked: [
        {
          symptom: "The lab will not issue its letter.",
          cause: "Critical or high findings, or mandatory questionnaire findings, are still open.",
          fix: "Remediate them and ask the lab to retest.",
          claimIds: ["c-casa"],
        },
        {
          symptom: "You cannot give the lab remote read-only access to production.",
          cause: "Tier 3 assessments review your cloud configuration directly.",
          fix: "Grant a read-only security-auditor role, bring the assessor on site, or allow a remote screen-share review, which Google says takes more time and costs more.",
          claimIds: ["c-casa"],
        },
        {
          symptom: "A year later Google emails that your app must be recertified.",
          cause: "Restricted scopes need reverification and a new assessment at least every 12 months.",
          fix: "Start the reassessment as soon as the email arrives, and keep the project's owner and editor contacts current so it reaches you.",
          claimIds: ["c-casa"],
        },
      ],
      claimIds: ["c-casa", "c-restricted-server-assessment"],
    },
  ],

  claims: [
    // --- Google: scope tiers ---
    {
      id: "c-gmail-send-sensitive",
      text: "gmail.send is a sensitive Gmail scope, and Google says an app that only sends email must not ask for full mailbox access.",
      label: "official",
      sources: [
        {
          url: GMAIL_SCOPES,
          quote: "Sensitive scopes ... https://www.googleapis.com/auth/gmail.send | Send email on your behalf. ... Restricted scopes",
          fetchedAt: D,
        },
        {
          url: RESTRICTED,
          quote:
            "For example, for an app that only uses Gmail APIs to occasionally send emails on a user's behalf, don't request the scope that provides full access to the user's email data.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-gmail-read-restricted",
      text: "https://mail.google.com/, gmail.readonly and gmail.modify are restricted Gmail scopes, and Google says full mailbox access is only needed for immediate permanent deletion.",
      label: "official",
      sources: [
        {
          url: GMAIL_SCOPES,
          quote:
            "https://mail.google.com/ | Read, compose, send, and permanently delete all your email from Gmail. Note: Request this scope only if your application needs to immediately and permanently delete threads and messages, bypassing the trash. You can perform all other actions using less permissive scopes.",
          fetchedAt: D,
        },
        { url: GMAIL_SCOPES, quote: "https://www.googleapis.com/auth/gmail.readonly | View your email messages and settings.", fetchedAt: D },
        {
          url: GMAIL_SCOPES,
          quote: "https://www.googleapis.com/auth/gmail.modify | Read, compose, and send emails from your Gmail account.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-gmail-manage-scopes",
      text: "gmail.readonly cannot change mail: adding or removing labels (which is how archiving and marking read work) needs gmail.modify or full access, and creating a draft needs gmail.modify, gmail.compose or full access.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_GMAIL,
          quote: "For example, `gmail.readonly` reads messages and settings but can't send or modify mail.",
          fetchedAt: D,
        },
        {
          url: COMPOSIO_GMAIL,
          quote: "Adds or removes labels on up to 1,000 Gmail messages in one request, supporting operations such as archiving and marking messages read or unread.",
          fetchedAt: D,
        },
        {
          url: MSG_MODIFY,
          quote:
            "Modifies the labels and the Classification Label values on the specified message. ... Requires one of the following OAuth scopes: ... https://mail.google.com/ ... https://www.googleapis.com/auth/gmail.modify",
          fetchedAt: D,
        },
        {
          url: DRAFT_CREATE,
          quote:
            "Creates a draft with the DRAFT label. ... Requires one of the following OAuth scopes: ... https://mail.google.com/ ... https://www.googleapis.com/auth/gmail.modify ... https://www.googleapis.com/auth/gmail.compose",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-restricted-server-assessment",
      text: "An app whose servers store or transmit restricted Gmail data must also pass a security assessment by a Google-approved assessor.",
      label: "official",
      sources: [
        {
          url: GMAIL_SCOPES,
          quote: "If you store restricted scope data on servers (or transmit), then you must go through a security assessment.",
          fetchedAt: D,
        },
        {
          url: RESTRICTED,
          quote:
            "Every app that requests access to Google users' restricted data and has the ability to access data from or through a third-party server must go through a security assessment from Google-empanelled security assessors.",
          fetchedAt: D,
        },
      ],
    },
    // --- Google: audience ---
    {
      id: "c-internal",
      text: "The Internal user type needs a Google Cloud Organization, lets only its members connect and needs no Google review, but an organization administrator may have to approve the app or allow its restricted Gmail scopes.",
      label: "official",
      sources: [
        {
          url: AUDIENCE,
          quote:
            "Projects associated with a Google Cloud Organization can configure Internal users to limit authorization requests to members of the organization.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "If your app is going to be used in any of the scenarios described in the following sections, you don't need to submit it for review.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "This means the app is used only by people in your Google Workspace or Cloud Identity organization ... The project must be owned by the organization, and its OAuth consent screen needs to be configured for an Internal user type ... In this case, your app might need approval from an organization administrator.",
          fetchedAt: D,
        },
        {
          url: AUDIENCE,
          quote:
            "User authorization of scopes associated with restricted Google Workspace services, including high-risk Gmail and Drive scopes, might require additional configuration by your organization's administrators.",
          fetchedAt: D,
        },
        {
          url: AUDIENCE,
          quote: "An org_internal authorization error is displayed when authorization is requested from users outside the Google Cloud project's parent.",
          fetchedAt: D,
        },
        { url: FAQ, quote: "If you don't see this option, then your project might not be part of an organization.", fetchedAt: D },
      ],
    },
    {
      id: "c-testing-limits",
      text: "An External app in Testing accepts at most 100 test users, Google shows each of them an unverified-app warning before they grant its scopes, and each test user's authorization, refresh token included, expires seven days after consent.",
      label: "official",
      sources: [
        {
          url: AUDIENCE,
          quote: "Projects configured with a publishing status of Testing are limited to up to 100 test users listed in the OAuth consent screen.",
          fetchedAt: D,
        },
        {
          url: AUDIENCE,
          quote:
            "Google will display a warning message before allowing a specified test user to authorize scopes requested by your project's OAuth clients.",
          fetchedAt: D,
        },
        {
          url: AUDIENCE,
          quote:
            "Authorizations by a test user will expire seven days from the time of consent. If your OAuth client requests an offline access type and receives a refresh token, that token will also expire.",
          fetchedAt: D,
        },
        {
          url: COMPOSIO_GMAIL,
          quote:
            "While an External app is in Testing ... only test users can connect, and Google can show them an unverified-app notice. Google generally expires their authorizations after seven days, so they need to reconnect.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-user-cap",
      text: "Publishing does not verify the app: until Google approves your sensitive or restricted scopes, users see an unverified-app warning and the project can take only 100 new users in its lifetime, a cap Google says cannot be reset.",
      label: "official",
      sources: [
        { url: COMPOSIO_GMAIL, quote: "To let any Google account connect, publish the app under Audience ... Publishing doesn't verify the app.", fetchedAt: D },
        {
          url: AUDIENCE,
          quote:
            "Google will display an Unverified apps warning message if your project's OAuth clients request authorization of scopes considered sensitive or restricted before your project has completed verification for those scopes.",
          fetchedAt: D,
        },
        { url: AUDIENCE, quote: "100 new users in total, after the app presents the unverified app screen", fetchedAt: D },
        { url: AUDIENCE, quote: "The user cap applies over the entire lifetime of the project, and it cannot be reset or changed.", fetchedAt: D },
        {
          url: FAQ,
          quote:
            "if your app starts to use the new sensitive or restricted scopes before they are approved, users will experience the ... unverified app screen and the app will be subject to the 100-user cap",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-publish-production",
      text: "Clicking Publish app moves a project from Testing to In production, open to any Google account, and Google recommends separate projects for testing and production.",
      label: "official",
      sources: [
        {
          url: AUDIENCE,
          quote:
            "Projects configured with a publishing status of In production are available to any user with a Google Account. A project's publishing status is considered In production after selecting the Publish app button.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote: "we recommend that you have different projects for testing and production environments.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-personal-mode",
      text: "Personal mode serves only the Google account that created the project and can never be switched to External or Internal, but it needs no verification, has no user cap, and its grants do not expire after 7 days.",
      label: "official",
      sources: [
        {
          url: AUDIENCE,
          quote: "Projects configured with a user type of Personal limit authorization requests exclusively to the single Google Account that created the application.",
          fetchedAt: D,
        },
        {
          url: AUDIENCE,
          quote:
            "Personal mode apps do not require OAuth app verification, are not subject to the OAuth user cap or 7-day test user token expiration, and do not display the unverified app screen.",
          fetchedAt: D,
        },
        {
          url: AUDIENCE,
          quote:
            "Personal mode is a one-time selection when configuring a new application: once a project is configured with a user type of Personal ... it cannot be changed to External or Internal",
          fetchedAt: D,
        },
      ],
    },
    // --- Google: verification ---
    {
      id: "c-sensitive-wait",
      text: "Google's developer page says sensitive-scope verification can take up to 10 days, while its verification FAQ says 10 business days.",
      label: "docs-disagree",
      sources: [
        { url: SENSITIVE, quote: "The sensitive scope verification process can take up to 10 days to complete.", fetchedAt: D },
        { url: FAQ, quote: "Sensitive Scope Verification ... 10 Business days", fetchedAt: D },
      ],
    },
    {
      id: "c-restricted-wait",
      text: "Google's developer page says restricted-scope verification, slowed by the security assessment, can take several weeks; its FAQ puts it at 6 weeks, assessment included.",
      label: "official",
      sources: [
        {
          url: RESTRICTED,
          quote: "For this reason, the restricted scopes verification process can potentially take several weeks to complete.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote:
            "Restricted Scope Verification ... An additional Security assessment is required to demonstrate a minimum level of capability in handling data securely and deleting user data upon user request. | 6 weeks",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-brand-timing",
      text: "Google's pages disagree on brand verification: one says the automated check usually finishes in a few minutes and that it may run as part of the sensitive-scope request, others say it typically takes 2-3 business days.",
      label: "docs-disagree",
      sources: [
        {
          url: SENSITIVE,
          quote: "Click the Verify Branding button to start the evaluation process. The automated review usually completes in a few minutes.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "Note that your app might be eligible to complete brand verification as a subset of your sensitive scope verification request.",
          fetchedAt: D,
        },
        {
          url: RESTRICTED,
          quote:
            "Note that all apps must complete the brand verification step first, which typically takes 2-3 business days, if branding information has changed since the last approved OAuth consent screen verification.",
          fetchedAt: D,
        },
        { url: FAQ, quote: "Brand Verification ... 2-3 Business days", fetchedAt: D },
        {
          url: SENSITIVE,
          quote: "If the automated verification fails, you can see the issues detected and either fix them or request a manual review.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-verification-requirements",
      text: "Sensitive and restricted verification need a public homepage, a privacy policy on the same domain, domain ownership proved in Search Console, published branding, a justification for each scope, and an unlisted YouTube demo video.",
      label: "official",
      sources: [
        {
          url: SENSITIVE,
          quote: "Your home page must be publicly accessible, and not just accessible to your site's logged-in users.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "The privacy policy must be visible to users, hosted within the same domain as your application's home page, and linked to on the OAuth consent screen of the Google API Console. Note that the home page must include a description of the app's functionality, as well as links to the privacy policy and optional terms of service.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "Verify ownership of your project's authorized domains within the Google Search Console ... Use a Google Account that's associated with your API Console project as an Owner or an Editor.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote: "Note that you must have a published branding status before you can request verification for data access.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "Prepare a detailed justification for each requested sensitive scope, as well as an explanation for why a narrower scope isn't sufficient.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote:
            "Prepare a video that fully demonstrates how a user initiates and grants access to the requested scopes and shows, in detail, the usage of the granted sensitive and restricted scopes in the app. Upload the video to YouTube Studio and set its Visibility as Unlisted.",
          fetchedAt: D,
        },
        {
          url: SENSITIVE,
          quote: "Show that the browser address bar of the OAuth consent screen correctly includes your app's OAuth client ID.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-review-followup",
      text: "During review Google may email for more information, its time estimates are not guaranteed and depend on how fast you respond, and a rejected scope stops working for users; to reapply you fix the issues and resubmit all the materials.",
      label: "official",
      sources: [
        {
          url: SENSITIVE,
          quote:
            "After you publish your branding or submit a data access request, Google's Trust ... Safety team may follow up by email with any additional information they need or steps you must complete.",
          fetchedAt: D,
        },
        { url: FAQ, quote: "Please note that these estimates are not guaranteed and will vary based on developer responsiveness", fetchedAt: D },
        {
          url: FAQ,
          quote:
            "If the app has been rejected for sensitive or restricted scopes, users' access to the unapproved sensitive or restricted scopes in the app via OAuth will no longer work.",
          fetchedAt: D,
        },
        { url: FAQ, quote: "All required materials need to be resubmitted.", fetchedAt: D },
      ],
    },
    {
      id: "c-casa",
      text: "Apps that store or transmit restricted data must pass a CASA assessment, fix critical and high findings, and repeat it as a full test at least every 12 months (a new restricted scope may need a new one); Google charges no fee, an app in scope for the free Tier 2 assessment can scan itself, and otherwise the price is set with an authorized lab.",
      label: "official",
      sources: [
        {
          url: RESTRICTED,
          quote:
            "apps must be reverified for compliance and complete a security assessment at least every 12 months after your assessor's Letter of Assessment (LOA) approval date.",
          fetchedAt: D,
        },
        {
          url: RESTRICTED,
          quote:
            "If your app adds a new restricted scope, your app might need to be reassessed to cover the additional scope if it wasn't included in a prior security assessment.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote:
            "If I am in scope for Tier 2, but I don’t want to scan my own application, what should I do? ... If you are in scope for the free tier 2 assessment and choose to reachout to the authorized assessors you will be required to pay the authorized assessor directly.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote: "We require the annual security reassessment to be a complete test of your application whether you have made any changes or not.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote:
            "To receive an LOA, you must have remediated any critical or high findings from the current year's assessment test, and remediate any mandatory SAQ findings.",
          fetchedAt: D,
        },
        { url: FAQ, quote: "Google does not charge the developer any fees for security assessment.", fetchedAt: D },
        {
          url: FAQ,
          quote: "The cost for such a service is agreed on between the developer and the assessor without any involvement from Google.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote: "For \"Tier 3\" assessments, the assessor will need read-only access to the cloud system where Google production data will be stored.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote:
            "you may need to bring the third party assessor onsite for the assessment, or may choose to allow the third-party assessor to review the relevant configurations via a remote screen share/web conference. ... This approach will take more time and therefore will be a more costly assessment.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-ai-training",
      text: "Google bans using Workspace user data, Gmail included, to train or improve general AI models; it may only feed a personalized model that serves the user's own feature.",
      label: "official",
      sources: [
        {
          url: FAQ,
          quote:
            "The Workspace API User Data and Developer policy also prohibits Google User Data from being used to create, train, or improve a machine learning or artificial intelligence model, including foundational models.",
          fetchedAt: D,
        },
        {
          url: FAQ,
          quote:
            "In the context of AI/ML this means Google User Data must be used only for a personalized model to execute a user-facing feature or the user-directed appropriate use case.",
          fetchedAt: D,
        },
      ],
    },
    // --- Composio ---
    {
      id: "c-blocked-signin",
      text: "Composio says that when Google blocks sign-in, you should check the app's audience, the test-user list, the requested scopes and the Workspace admin's app access policy.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_GMAIL,
          quote:
            "If Google blocks sign-in, check the app's audience, the test user list, the requested scopes, and your Workspace admin's app access policy.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-composio-gmail",
      text: "Composio's Gmail toolkit supports OAUTH2 and S2S_OAUTH2 and offers a Composio-managed OAuth app, whose name users see on the consent screen by default.",
      label: "official",
      sources: [
        { url: COMPOSIO_GMAIL, quote: "Auth: OAUTH2, S2S_OAUTH2", fetchedAt: D },
        { url: COMPOSIO_GMAIL, quote: "Composio-managed OAuth available? Yes", fetchedAt: D },
        { url: COMPOSIO_GMAIL, quote: "By default, the consent screen uses Composio's OAuth app.", fetchedAt: D },
      ],
    },
    {
      id: "c-composio-default-scopes",
      text: "Composio's default Gmail auth config asks for https://mail.google.com/ (full mailbox access) plus profile and contacts read scopes, and Composio tells you to request only what your tools need.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_GMAIL,
          quote:
            "The default Gmail auth config requests `https://mail.google.com/` (full mailbox access), `userinfo.email`, `userinfo.profile`, and People API read scopes such as `contacts.readonly`, `contacts.other.readonly`, and `user.emails.read`. Request only what your tools need.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-composio-managed-approvals",
      text: "Composio says its Gmail toolkit defaults do not show which scopes Google approved for its managed app, and Google can block consent for scopes it has not approved for a client.",
      label: "official",
      sources: [
        { url: COMPOSIO_GMAIL, quote: "Toolkit defaults and scope recommendations don't establish the managed app's approved scopes.", fetchedAt: D },
        {
          url: COMPOSIO_GMAIL,
          quote: "Google can block consent when the OAuth client requests scopes that Google hasn't approved for that client.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-redirect-uri-disagree",
      text: "Composio's Gmail page says to register https://backend.composio.dev/api/v1/auth-apps/add, while its white-labeling page says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and set the same value as oauth_redirect_uri.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_GMAIL,
          quote:
            "add this URI under Authorized redirect URIs ... https://backend.composio.dev/api/v1/auth-apps/add ... It must exactly match the `oauth_redirect_uri` field of your Composio auth config.",
          fetchedAt: D,
        },
        {
          url: COMPOSIO_WHITELABEL,
          quote:
            "Register `https://backend.composio.dev/api/v3/toolkits/auth/callback` as the provider's authorized redirect URI. Set this same URL explicitly as `oauth_redirect_uri` in Composio. Some toolkit defaults use the supported legacy callback `/api/v1/auth-apps/add`; don't rely on a default that differs from your provider registration.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-composio-setup",
      text: "Composio's Gmail page walks the Google setup: enable the Gmail API, create a Web application client, copy the secret before closing the dialog, and paste the client into a Your Own Credentials auth config.",
      label: "official",
      sources: [
        { url: COMPOSIO_GMAIL, quote: "Go to APIs & Services → Library ... search for Gmail API ... and click Enable.", fetchedAt: D },
        {
          url: COMPOSIO_GMAIL,
          quote: "When using custom OAuth credentials, the Gmail API must be enabled in the Google Cloud project that owns those credentials.",
          fetchedAt: D,
        },
        { url: COMPOSIO_GMAIL, quote: "Under Clients ... click Create client ... Set Application type to Web application", fetchedAt: D },
        { url: COMPOSIO_GMAIL, quote: "Copy the Client ID and Client secret before you close the dialog, and store the secret privately.", fetchedAt: D },
        { url: COMPOSIO_GMAIL, quote: "Choose OAuth 2.0 and Your Own Credentials ... Paste the Client ID and Client secret", fetchedAt: D },
      ],
    },
    {
      id: "c-composio-switch",
      text: "Moving from Composio's managed app to your own makes every existing user reconnect and needs triggers recreated, so Composio advises submitting for Google verification early and keeping users on the managed app until approval.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_MIGRATE,
          quote:
            "Existing users must reconnect. A provider issues OAuth tokens to a specific client ID, so tokens granted to Composio's app only work with Composio's app.",
          fetchedAt: D,
        },
        { url: COMPOSIO_MIGRATE, quote: "Trigger instances belong to a connected account, so each reconnected user needs new triggers too.", fetchedAt: D },
        {
          url: COMPOSIO_MIGRATE,
          quote:
            "Google, for example, requires verification for sensitive and restricted scopes, and that review can take weeks. Submit your app before you plan to switch, and keep users on the managed app until the provider approves it.",
          fetchedAt: D,
        },
        {
          url: COMPOSIO_MIGRATE,
          quote: "Use this guide when you're ready to move a toolkit to your own OAuth app, for example for dedicated rate limits or your own name on the consent screen.",
          fetchedAt: D,
        },
      ],
    },
    // --- Google: the raw OAuth 2.0 flow (oauth block) ---
    {
      id: "c-oauth-google-authorize",
      text: "Google's authorization endpoint is https://accounts.google.com/o/oauth2/v2/auth; scopes go in the scope parameter as a space-delimited list, and redirect_uri must match an authorized redirect URI on the client exactly, scheme, case and trailing slash included.",
      label: "official",
      sources: [
        {
          url: WEB_SERVER,
          quote: "Google's OAuth 2.0 endpoint is at https://accounts.google.com/o/oauth2/v2/auth ... This endpoint is accessible only over HTTPS. Plain HTTP connections are refused.",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote: "A space-delimited list of scopes that identify the resources that your application could access on the user's behalf.",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote:
            "If this value doesn't match an authorized redirect URI for the provided client_id you will get a redirect_uri_mismatch error. Note that the http or https scheme, case, and trailing slash",
          fetchedAt: D,
        },
        {
          url: DISCOVERY,
          quote: "\"authorization_endpoint\": \"https://accounts.google.com/o/oauth2/v2/auth\"",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-google-token",
      text: "Your server exchanges the code with a form-encoded POST to https://oauth2.googleapis.com/token, sending client_id, client_secret, code, grant_type=authorization_code and redirect_uri in the body (Google also accepts HTTP Basic); the response's expires_in gives the access token's remaining lifetime in seconds.",
      label: "official",
      sources: [
        {
          url: WEB_SERVER,
          quote:
            "To exchange an authorization code for an access token, call the https://oauth2.googleapis.com/token endpoint and set the following parameters",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote: "client_secret | Optional The client secret obtained from the Cloud Console Clients page",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote: "grant_type | As defined in the OAuth 2.0 specification, this field's value must be set to authorization_code",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote: "POST /token HTTP/1.1 Host: oauth2.googleapis.com Content-Type: application/x-www-form-urlencoded",
          fetchedAt: D,
        },
        { url: WEB_SERVER, quote: "expires_in | The remaining lifetime of the access token in seconds.", fetchedAt: D },
        {
          url: DISCOVERY,
          quote:
            "\"token_endpoint\": \"https://oauth2.googleapis.com/token\" ... \"token_endpoint_auth_methods_supported\": [ \"client_secret_post\", \"client_secret_basic\" ]",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-google-refresh",
      text: "Google returns a refresh token only when the authorize request sets access_type=offline, and only the first time the user grants access; prompt=consent shows the consent screen again and Google says to use it only when necessary. Refreshing is a POST to the same token endpoint with grant_type=refresh_token.",
      label: "official",
      sources: [
        {
          url: WEB_SERVER,
          quote: "Set the value to offline if your application needs to refresh access tokens when the user is not present at the browser.",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote:
            "Note that the refresh token is only returned if your application set the access_type parameter to offline in the initial request to Google's authorization server.",
          fetchedAt: D,
        },
        {
          url: OIDC,
          quote:
            "Be sure to store the refresh token safely and permanently, because you can only obtain a refresh token the first time that you perform the code exchange flow.",
          fetchedAt: D,
        },
        {
          url: OIDC,
          quote:
            "When prompt=consent is included, the consent screen is displayed every time your app requests authorization of scopes of access, even if all scopes were previously granted to your Google APIs project. For this reason, include prompt=consent only when necessary.",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote:
            "To refresh an access token, your application sends an HTTPS POST request to Google's authorization server ... https://oauth2.googleapis.com/token ... that includes the following parameters in the request body",
          fetchedAt: D,
        },
        {
          url: WEB_SERVER,
          quote: "grant_type | As defined in the OAuth 2.0 specification, this field's value must be set to refresh_token.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-google-refresh-expiry",
      text: "A Google refresh token can stop working: the user revokes access, it goes unused for six months, the user changes password and the token has Gmail scopes, or a new token pushes it past 100 per Google Account per client ID (the oldest dies without warning); in an External project in Testing it expires after 7 days.",
      label: "official",
      sources: [
        {
          url: OAUTH_OVERVIEW,
          quote: "You must write your code to anticipate the possibility that a granted refresh token might no longer work.",
          fetchedAt: D,
        },
        {
          url: OAUTH_OVERVIEW,
          quote: "The refresh token has not been used for six months. ... The user changed passwords and the refresh token contains Gmail scopes.",
          fetchedAt: D,
        },
        {
          url: OAUTH_OVERVIEW,
          quote:
            "There is currently a limit of 100 refresh tokens per Google Account per OAuth 2.0 client ID. If the limit is reached, creating a new refresh token automatically invalidates the oldest refresh token without warning.",
          fetchedAt: D,
        },
        {
          url: OAUTH_OVERVIEW,
          quote:
            "A Google Cloud Platform project with an OAuth consent screen configured for an external user type and a publishing status of \"Testing\" is issued a refresh token expiring in 7 days",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-google-pkce",
      text: "Google's authorization server advertises PKCE with the plain and S256 methods in its discovery document; its installed-app guide documents PKCE, while its web-server guide does not mention it.",
      label: "official",
      sources: [
        { url: DISCOVERY, quote: "\"code_challenge_methods_supported\": [ \"plain\", \"S256\" ]", fetchedAt: D },
        {
          url: "https://developers.google.com/identity/protocols/oauth2/native-app",
          quote: "Google supports the Proof Key for Code Exchange (PKCE) protocol to make the installed app flow more secure.",
          fetchedAt: D,
        },
      ],
    },
    {
      id: "c-oauth-gmail-first-call",
      text: "users.getProfile (GET https://gmail.googleapis.com/gmail/v1/users/me/profile) returns the user's email address, message and thread totals and history ID, and accepts only https://mail.google.com/, gmail.modify, gmail.compose, gmail.readonly or gmail.metadata, so a token with gmail.send alone cannot call it.",
      label: "official",
      sources: [
        {
          url: GET_PROFILE,
          quote: "Gets the current user's Gmail profile. ... GET https://gmail.googleapis.com/gmail/v1/users/{userId}/profile",
          fetchedAt: D,
        },
        { url: GET_PROFILE, quote: "The special value me can be used to indicate the authenticated user.", fetchedAt: D },
        {
          url: GET_PROFILE,
          quote: "{ \"emailAddress\": string, \"messagesTotal\": integer, \"threadsTotal\": integer, \"historyId\": string }",
          fetchedAt: D,
        },
        {
          url: GET_PROFILE,
          quote:
            "Requires one of the following OAuth scopes: ... https://mail.google.com/ ... https://www.googleapis.com/auth/gmail.modify ... https://www.googleapis.com/auth/gmail.compose ... https://www.googleapis.com/auth/gmail.readonly ... https://www.googleapis.com/auth/gmail.metadata",
          fetchedAt: D,
        },
      ],
    },
    // --- Effort estimates (not timed by hand yet) ---
    {
      id: "c-est-console",
      text: "Each Google Cloud console or Composio dashboard step on these paths takes a few minutes to about 20 minutes.",
      label: "estimate",
      estimateReason:
        "Each step is one short form (new project, API Library, the Branding/Audience wizard, Data Access, Clients, the Composio auth config) with nothing to wait for; Composio's Gmail page covers the whole setup in about a dozen clicks. Not yet timed by hand.",
    },
    {
      id: "c-est-testing-upkeep",
      text: "Running a Testing-mode prototype costs about 10-30 minutes a week of your time.",
      label: "estimate",
      estimateReason:
        "Adding a test user is one form field, but every test user must reconnect within 7 days, so someone has to chase reconnects every week; the range assumes a handful of testers.",
    },
    {
      id: "c-est-verification-prep",
      text: "Preparing for verification takes roughly 2-8 hours for the homepage, privacy policy and domain, 1-3 hours for the demo video, and 30-90 minutes for the submission form.",
      label: "estimate",
      estimateReason:
        "Google lists the pieces but gives no times. The low end assumes you already own a domain and site and an agent drafts the pages; the high end includes setting up a site, getting the privacy policy reviewed, and re-recording the video to show every scope and the client ID.",
    },
    {
      id: "c-est-casa",
      text: "A CASA assessment likely takes 1-5 working days of your own time, spread over the lab's schedule.",
      label: "estimate",
      estimateReason:
        "Google's FAQ describes picking a lab, scans or a lab test, a questionnaire, read-only cloud access for Tier 3, and fixing every critical or high finding before the letter is issued, but gives no time. The range is a judgment for a small app with no prior security certification.",
    },
  ],

  docs: [
    {
      url: GMAIL_SCOPES,
      title: "Choose Gmail API scopes",
      publisher: "Google for Developers",
      summary: "Lists every Gmail scope as non-sensitive, sensitive or restricted; open it to pick the narrowest scope your agent needs.",
    },
    {
      url: MSG_MODIFY,
      title: "Method: users.messages.modify",
      publisher: "Google for Developers",
      summary: "The Gmail API call that adds or removes a message's labels (how archiving and marking read work) and the scopes it accepts; open it to confirm gmail.readonly is not enough.",
    },
    {
      url: DRAFT_CREATE,
      title: "Method: users.drafts.create",
      publisher: "Google for Developers",
      summary: "The Gmail API call that creates a draft and the scopes it accepts; open it if your agent drafts replies.",
    },
    {
      url: AUDIENCE,
      title: "Manage App Audience",
      publisher: "Google Cloud Platform Console Help",
      summary: "Explains the Internal, External and Personal user types, Testing vs In production, and the 100-user caps.",
    },
    {
      url: SENSITIVE,
      title: "Sensitive scope verification",
      publisher: "Google for Developers",
      summary: "What a sensitive-scope review needs (homepage, privacy policy, domain proof, branding, demo video) and how to submit it.",
    },
    {
      url: RESTRICTED,
      title: "Restricted scope verification",
      publisher: "Google for Developers",
      summary: "The extra rules for restricted scopes such as gmail.readonly, including the yearly security assessment.",
    },
    {
      url: FAQ,
      title: "OAuth App Verification: Frequently Asked Questions",
      publisher: "Google Cloud Platform Console Help",
      summary: "Expected review times, what happens on rejection, AI-training rules, and how CASA tiers, costs and reassessments work.",
    },
    {
      url: WEB_SERVER,
      title: "Using OAuth 2.0 for Web Server Applications",
      publisher: "Google for Developers",
      summary: "Google's raw authorization-code flow for server apps: the authorize parameters (access_type, prompt), the token exchange and refresh requests; open it when you write the OAuth code yourself.",
    },
    {
      url: OAUTH_OVERVIEW,
      title: "Using OAuth 2.0 to Access Google APIs",
      publisher: "Google for Developers",
      summary: "Overview of Google's OAuth 2.0 scenarios, with the list of reasons a refresh token stops working and the 100-tokens-per-client limit.",
    },
    {
      url: OIDC,
      title: "OpenID Connect",
      publisher: "Google for Developers",
      summary: "Google's OpenID Connect guide; open it for the refresh-token rules (only on the first code exchange) and what prompt=consent does.",
    },
    {
      url: DISCOVERY,
      title: "Google OpenID Connect discovery document",
      publisher: "Google",
      summary: "The live JSON list of Google's authorization, token and revocation endpoints, client authentication methods and PKCE methods.",
    },
    {
      url: "https://developers.google.com/identity/protocols/oauth2/native-app",
      title: "OAuth 2.0 for iOS & Desktop Apps",
      publisher: "Google for Developers",
      summary: "Google's flow for installed apps, where PKCE (code_verifier and code_challenge) is documented in full.",
    },
    {
      url: GET_PROFILE,
      title: "Method: users.getProfile",
      publisher: "Google for Developers",
      summary: "The cheapest Gmail call to prove a token works (returns the mailbox's email address) and the scopes it accepts; gmail.send is not one of them.",
    },
    {
      url: COMPOSIO_GMAIL,
      title: "Gmail toolkit",
      publisher: "Composio",
      summary: "Composio's Gmail auth schemes, default scopes, and the steps to bring your own Google OAuth app.",
    },
    {
      url: COMPOSIO_MIGRATE,
      title: "Move to your own OAuth app",
      publisher: "Composio",
      summary: "What switching from Composio's managed app costs: every user reconnects and triggers are recreated.",
    },
    {
      url: COMPOSIO_WHITELABEL,
      title: "White-labeling authentication",
      publisher: "Composio",
      summary: "Which redirect URI to register when you use your own OAuth app, and how to keep it matched with oauth_redirect_uri.",
    },
  ],

  videos: [
    {
      youtubeId: "5ha5xgtrl3k",
      title: "Demystifying authentication and authorization for Google Workspace developers",
      channel: "Google Workspace",
      official: true,
      note: "A 46-minute Google Cloud Next '23 session (published December 2023) that, per its description, explains OAuth, OpenID Connect and related Google Account technologies for Workspace developers. It predates the console's Google Auth Platform pages (Branding, Audience, Data Access, Clients), so screens and menu names differ, and it is an overview rather than a verification or CASA walkthrough.",
      checkedOn: D,
    },
  ],

  oauth: {
    authorizeUrl: "https://accounts.google.com/o/oauth2/v2/auth",
    tokenUrl: "https://oauth2.googleapis.com/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: { access_type: "offline" },
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "yes",
    pkce: "supported",
    firstCall: {
      method: "GET",
      url: "https://gmail.googleapis.com/gmail/v1/users/me/profile",
      what: "the mailbox's email address, message and thread totals, and history ID",
    },
    notes: [
      "Scopes are full URLs separated by spaces, for example https://www.googleapis.com/auth/gmail.send. The redirect_uri must match an Authorized redirect URI on your Web application client exactly (scheme, case and trailing slash), or Google answers redirect_uri_mismatch.",
      "Google returns a refresh_token only when the authorize URL has access_type=offline, and only the first time a user grants access. Store it permanently. If you lose it, send that user through the authorize URL again with prompt=consent added; Google says to add prompt=consent only when necessary.",
      "Access tokens are short-lived: read expires_in (seconds) from the token response and refresh before it runs out.",
      "Treat a failed refresh as \"reconnect needed\": refresh tokens die when the user revokes access, after six months unused, when the user changes password (tokens with Gmail scopes), and when a 101st token is issued for the same account and client (the oldest dies silently). In Testing mode they expire after 7 days.",
      "The first call (users.getProfile) needs gmail.readonly, gmail.modify, gmail.compose, gmail.metadata or https://mail.google.com/. A token with only gmail.send cannot call it: prove a send-only token by sending a test message to yourself instead.",
      "Google's web-server guide does not mention PKCE for Web application clients. The code adds S256 PKCE because Google's discovery document lists it as supported; that has not been tried with a Web client here.",
    ],
    claimIds: [
      "c-oauth-google-authorize",
      "c-oauth-google-token",
      "c-oauth-google-refresh",
      "c-oauth-google-refresh-expiry",
      "c-oauth-google-pkce",
      "c-oauth-gmail-first-call",
    ],
  },

  composio: {
    toolkitSlug: "GMAIL",
    toolkitDocsUrl: COMPOSIO_GMAIL,
    authSchemes: ["OAUTH2", "S2S_OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: ["Client ID", "Client secret", "Redirect URI", "Scopes"],
    note: "The Gmail page prints the legacy v1 callback, while Composio's white-labeling page says to register https://backend.composio.dev/api/v3/toolkits/auth/callback. Copy the Redirect URI from your own auth config form, register exactly that string in Google, and set oauth_redirect_uri to the same value. The default scopes include https://mail.google.com/ (restricted): replace them with the narrowest Gmail scope.",
    claimIds: ["c-composio-gmail", "c-composio-default-scopes", "c-redirect-uri-disagree", "c-composio-setup"],
  },

  switchPlan: {
    startOn: "managed",
    switchWhen: [
      "Your agent serves customers: start your own app's Google verification on day one, because the review takes weeks.",
      "You want your own app name on Google's consent screen instead of Composio's.",
      "You need a Gmail scope Composio's managed app is not approved for (Google blocks the consent screen).",
      "You need dedicated Gmail API limits instead of sharing Composio's app.",
    ],
    switchCost: [
      "Every existing user reconnects once, because Google ties tokens to the OAuth client ID",
      "Triggers must be recreated on each user's new connected account.",
    ],
    claimIds: ["c-composio-switch", "c-composio-managed-approvals", "c-composio-gmail"],
  },

  guidance: [
    {
      title: "Pick the narrowest Gmail scope",
      items: [
        "Send only: gmail.send (sensitive). Review, no security assessment.",
        "Read or search: gmail.readonly (restricted). Restricted review, plus CASA if the mail passes through a server.",
        "Read plus label, archive, mark read or draft replies: gmail.modify (restricted). It covers reading, so ask for it instead of gmail.readonly, not as well.",
        "https://mail.google.com/ (restricted) only if the agent must delete mail permanently, skipping the trash. Google says every other action works with a narrower scope.",
        "Use the same list on Google's Data Access page and in your Composio auth config.",
      ],
      claimIds: [
        "c-gmail-send-sensitive",
        "c-gmail-read-restricted",
        "c-gmail-manage-scopes",
        "c-restricted-server-assessment",
        "c-composio-default-scopes",
      ],
    },
    {
      title: "Choosing the user type",
      items: [
        "Internal: only your organization's accounts; no Google review. The project must sit in a Google Cloud Organization.",
        "External + Testing: up to 100 named test users, and grants expire after 7 days. For prototypes.",
        "External + In production: anyone can connect; sensitive and restricted scopes need verification first.",
        "Personal: only the Google account that created the project can connect. No review, no user cap, no 7-day expiry. Use it in a separate project for an agent that reads or sends from your own inbox only; never in a project you plan to ship, because the choice is permanent.",
      ],
      claimIds: ["c-internal", "c-testing-limits", "c-user-cap", "c-personal-mode"],
    },
    {
      title: "Before you submit for verification",
      items: [
        "Homepage on a domain you own, public (no login wall), describing what the app does and linking to the privacy policy.",
        "Privacy policy on the same domain, linked on the consent screen, saying how you access, use, store and share Google user data.",
        "Domain verified in Google Search Console by an account that is Owner or Editor on the Cloud project.",
        "Branding verified and published.",
        "A justification for each scope, and why a narrower scope is not enough.",
        "An unlisted YouTube demo: the consent flow in English, your app name on the consent screen, your OAuth client ID in the address bar, and each scope in use.",
      ],
      claimIds: ["c-verification-requirements", "c-brand-timing"],
    },
    {
      title: "AI agents and Google's data rules",
      items: [
        "Using a user's mail to answer, summarise or draft for that same user is a user-facing feature.",
        "Training or improving a general or foundation model on Gmail data is banned, even after your scopes are approved.",
      ],
      claimIds: ["c-ai-training"],
    },
  ],

  gotchas: [
    {
      title: "Composio's default Gmail config asks for full mailbox access",
      detail:
        "The default auth config requests https://mail.google.com/, a restricted scope. Keep it with your own app and you land on the slowest path (restricted review plus CASA) even if your agent only sends mail. Replace it with the narrowest scope that does the job (gmail.send, gmail.readonly or gmail.modify) on Google's Data Access page and in the Composio auth config.",
      claimIds: ["c-composio-default-scopes", "c-gmail-read-restricted", "c-gmail-send-sensitive"],
    },
    {
      title: "Nobody documents which scopes Composio's managed Google app is approved for",
      detail:
        "Composio's Gmail page says its toolkit defaults do not show what Google approved for the managed app, and Google blocks consent for unapproved scopes. Connect a real test account with managed auth and read the consent screen before you promise customers anything.",
      claimIds: ["c-composio-managed-approvals"],
    },
    {
      title: "Testing-mode grants die after 7 days",
      detail:
        "Google expires every test user's authorization, refresh token included, seven days after consent. A scheduled or always-on agent starts failing a week after each user connects. Composio's page softens this to \"generally\"; Google's page does not. Testing is for prototypes only.",
      claimIds: ["c-testing-limits"],
    },
    {
      title: "Google's own pages disagree on review times",
      detail:
        "Sensitive scopes: \"up to 10 days\" on the developer page, \"10 Business days\" in the FAQ; this guide uses the larger number. Brand verification: \"a few minutes\" (automated) vs \"2-3 business days\", and the sensitive-scope page says it may run as part of the scope request; this guide counts no separate brand wait, so allow up to 3 more business days if it does not. Google says none of these estimates are guaranteed.",
      claimIds: ["c-sensitive-wait", "c-brand-timing", "c-review-followup"],
    },
    {
      title: "Composio's docs show two redirect URIs",
      detail:
        "The Gmail toolkit page says to register /api/v1/auth-apps/add; the white-labeling page says /api/v3/toolkits/auth/callback. Copy the Redirect URI from your own auth config form, register exactly that string under Authorized redirect URIs, and set oauth_redirect_uri to the same value.",
      claimIds: ["c-redirect-uri-disagree"],
    },
    {
      title: "Publishing is not verification",
      detail:
        "Clicking Publish app lets anyone try to connect, but until Google approves your scopes they see an unverified-app warning and the project burns through a lifetime cap of 100 new users that cannot be reset. Do not share a connect link with customers before approval.",
      claimIds: ["c-user-cap"],
    },
    {
      title: "CASA may apply even though Composio runs the Gmail calls",
      detail:
        "Google requires the security assessment when restricted Gmail data is stored on or passes through a server. With Composio, tool calls run through Composio's backend. No Google or Composio page says whether that counts for your app's assessment, so plan for CASA on the read path.",
      claimIds: ["c-restricted-server-assessment"],
    },
  ],

  couldNotVerify: [
    "Whether Composio's managed Google OAuth app is verified by Google for gmail.send, gmail.readonly, gmail.modify or https://mail.google.com/, and whose name its consent screen shows. Composio's docs do not say.",
    "How long the CASA security assessment takes on its own. Google's 6-week figure for restricted verification includes it but gives no separate number, so this guide shows its wait as unknown.",
    "What a paid CASA assessment costs: Google says the price is agreed with the lab and publishes no figures; the FAQ mentions a free Tier 2 assessment but not who qualifies.",
    "Whether a Personal-mode project works with Composio: the pages read do not say whether its client can be a Web application with Composio's redirect URI, or whether Composio's hosted connect flow completes for it. Test it before you rely on it.",
    "Whether Gmail data passing through Composio's servers counts as your app storing or transmitting restricted data for CASA.",
    "Whether creating the project, enabling the Gmail API or creating the OAuth client asks for a billing account. The pages read do not say.",
    "Which callback (v1 or v3) Composio's Gmail auth config form shows today. Check your own form.",
    "Whether PKCE is accepted for a Web application client: Google's discovery document lists S256 and its installed-app guide documents PKCE, but its web-server guide does not mention it. The raw-flow code sends it; not tried by hand.",
    "When the token exchange works without client_secret: Google's web-server guide now marks client_secret as Optional (next to the new, optional DPoP header) without saying when it may be left out. The raw-flow code always sends it in the form body.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
