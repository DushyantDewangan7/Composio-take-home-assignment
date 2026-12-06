import type { GuideInput } from "../../lib/guide-schema";

/**
 * Outlook (mail and calendar through Microsoft Graph): no Microsoft review for the app itself.
 * Your own organisation and personal Outlook.com accounts work the same day. Customers'
 * Microsoft 365 tenants are the hard part: unverified multitenant apps hit admin-consent walls,
 * and publisher verification needs a Microsoft AI Cloud Partner Program account that Microsoft
 * verifies as a business (3–5 business days in most cases).
 * Built from official pages read on 2026-12-06. Not tested by hand yet.
 */

const READ = "2026-12-06";

const COMPOSIO_OUTLOOK = "https://docs.composio.dev/toolkits/outlook.md";
const COMPOSIO_WHITE_LABEL = "https://docs.composio.dev/docs/authentication/white-labeling-authentication.md";
const MS_REGISTER = "https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app";
const MS_REDIRECT = "https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-redirect-uri";
const MS_CREDS = "https://learn.microsoft.com/en-us/entra/identity-platform/how-to-add-credentials";
const MS_AUTHCODE = "https://learn.microsoft.com/en-us/entra/identity-platform/v2-oauth2-auth-code-flow";
const MS_GRAPH_AUTH = "https://learn.microsoft.com/en-us/graph/auth-v2-user";
const MS_SCOPES = "https://learn.microsoft.com/en-us/entra/identity-platform/scopes-oidc";
const MS_PERMS = "https://learn.microsoft.com/en-us/graph/permissions-reference";
const MS_PUBVER = "https://learn.microsoft.com/en-us/entra/identity-platform/publisher-verification-overview";
const MS_MARKPUB = "https://learn.microsoft.com/en-us/entra/identity-platform/mark-app-as-publisher-verified";
const PC_VERIFY = "https://learn.microsoft.com/en-us/partner-center/verification-responses";
const MS_MULTITENANT = "https://learn.microsoft.com/en-us/entra/identity-platform/howto-convert-app-to-be-multi-tenant";
const MS_USER_CONSENT = "https://learn.microsoft.com/en-us/entra/identity/enterprise-apps/configure-user-consent";
const MS_ERRORS = "https://learn.microsoft.com/en-us/entra/identity-platform/reference-error-codes";

const SCOPE_CLAIMS = {
  userRead: ["c-ms-perm-user-read", "c-ms-graph-default-resource"],
  offline: ["c-ms-offline-access", "c-ms-refresh-needs-offline"],
  mailRead: ["c-ms-perm-mail-read"],
  mailSend: ["c-ms-perm-mail-send"],
  calendars: ["c-ms-perm-calendars"],
};

const guide = {
  id: "outlook",
  kind: "library",
  status: "docs-checked",
  app: {
    name: "Outlook",
    provider: "Microsoft",
    homepage: "https://outlook.com",
    developerPortal: "https://entra.microsoft.com/",
    docsHome: "https://learn.microsoft.com/en-us/graph/outlook-mail-concept-overview",
  },
  oneLiner:
    "Easy for your own organisation and for personal Outlook.com accounts: Microsoft does not review the app, and mail and calendar permissions need no admin consent by default. Very hard for customers' Microsoft 365 tenants: an unverified multitenant app usually needs each customer's admin to approve it, and publisher verification first needs Microsoft to verify your business in Partner Center.",
  lastChecked: READ,

  useCases: [
    {
      id: "own-org",
      label: "Read and send mail for people in my own organisation",
      whoConnects: "team",
      access: "readwrite",
      summary:
        "A single-tenant app registered in your company's Microsoft Entra tenant. Only your own colleagues sign in. Microsoft does not review it, and by default users can consent to their own mailbox and calendar. If your IT team has turned user consent off, an admin clicks Grant admin consent once.",
      scopes: [
        { name: "User.Read", tier: "delegated", purpose: "Sign the user in and read who they are (GET /me).", claimIds: SCOPE_CLAIMS.userRead },
        {
          name: "offline_access",
          tier: "delegated",
          purpose: "Get a refresh token so the agent keeps working after the 1-hour access token expires.",
          claimIds: SCOPE_CLAIMS.offline,
        },
        { name: "Mail.Read", tier: "delegated", purpose: "Read and search the signed-in user's messages, including bodies.", claimIds: SCOPE_CLAIMS.mailRead },
        { name: "Mail.Send", tier: "delegated", purpose: "Send mail as the signed-in user (a copy lands in Sent Items).", claimIds: SCOPE_CLAIMS.mailSend },
        {
          name: "Calendars.ReadWrite",
          tier: "delegated",
          purpose: "Read the user's calendar and create, update or cancel events.",
          claimIds: SCOPE_CLAIMS.calendars,
        },
      ],
      managedCovers: {
        value: "yes",
        note:
          "Composio's Outlook toolkit has a managed OAuth app whose default scope list includes all five scopes. Your colleagues would see Composio's app name, and if your tenant restricts user consent an admin must approve Composio's app instead of yours.",
        claimIds: ["c-composio-managed", "c-composio-scopes"],
      },
      stepIds: ["register-app", "add-redirect-secret", "add-permissions", "grant-own-admin-consent", "connect-test"],
      keywords: [
        "my team",
        "our company",
        "internal tool",
        "our microsoft 365",
        "office 365",
        "work email",
        "triage inbox",
        "draft replies",
        "schedule meetings",
        "single tenant",
      ],
    },
    {
      id: "customer-tenants",
      label: "Act in my customers' Microsoft 365 mailboxes and calendars",
      whoConnects: "customers",
      access: "readwrite",
      summary:
        "A multitenant app that people from any company's Microsoft Entra tenant can sign in to. Microsoft does not review the app, but tenant policies decide who can consent: in other tenants, an unverified multitenant app asking for mail access is stepped up to admin consent. Publisher verification (free, but it needs a verified Microsoft AI Cloud Partner Program account) lets users consent themselves where their tenant allows it. Until then, each customer's admin approves you with a one-click consent link.",
      scopes: [
        {
          name: "User.Read",
          tier: "delegated",
          purpose: "Sign the user in and read who they are and which tenant they belong to.",
          claimIds: SCOPE_CLAIMS.userRead,
        },
        { name: "offline_access", tier: "delegated", purpose: "Get a refresh token so the agent can act while the user is away.", claimIds: SCOPE_CLAIMS.offline },
        { name: "Mail.Read", tier: "delegated", purpose: "Read and search the user's messages.", claimIds: SCOPE_CLAIMS.mailRead },
        { name: "Mail.Send", tier: "delegated", purpose: "Send replies and follow-ups as the user.", claimIds: SCOPE_CLAIMS.mailSend },
        { name: "Calendars.ReadWrite", tier: "delegated", purpose: "Find free time and book or move meetings.", claimIds: SCOPE_CLAIMS.calendars },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio's managed app requests these scopes, but Composio's own FAQ says Outlook connections can still need admin approval in a customer's tenant, and no source says whether Composio's app is publisher verified.",
        test:
          "Connect a work account from a second Microsoft 365 tenant, with user consent settings at the default, through Composio managed auth. Check whether the consent screen shows a verified publisher or asks for admin approval",
        claimIds: ["c-composio-managed", "c-composio-scopes", "c-composio-admin-consent"],
      },
      stepIds: [
        "register-app",
        "add-redirect-secret",
        "add-permissions",
        "enroll-partner-program",
        "verify-publisher",
        "admin-consent-link",
        "connect-test",
      ],
      keywords: [
        "customers",
        "saas",
        "b2b",
        "other companies",
        "enterprise customers",
        "multitenant",
        "microsoft 365 customers",
        "sales assistant",
        "executive assistant",
        "verified publisher",
        "admin consent",
      ],
    },
    {
      id: "personal-accounts",
      label: "Read personal Outlook.com and Hotmail inboxes and calendars",
      whoConnects: "customers",
      access: "read",
      summary:
        "An app that accepts personal Microsoft accounts (Outlook.com, Hotmail, Live). Personal accounts have no tenant admin, and the mail and calendar permissions are available for consent in personal accounts, so users consent themselves. The consent screen says Unverified unless you complete publisher verification. Organisation-only scopes such as Mail.Read.Shared do not work for these accounts.",
      scopes: [
        { name: "User.Read", tier: "delegated", purpose: "Sign the user in and read their profile.", claimIds: SCOPE_CLAIMS.userRead },
        {
          name: "offline_access",
          tier: "delegated",
          purpose: "Get a refresh token for daily summaries without a new sign-in.",
          claimIds: SCOPE_CLAIMS.offline,
        },
        { name: "Mail.Read", tier: "delegated", purpose: "Read the inbox to summarise or search it.", claimIds: SCOPE_CLAIMS.mailRead },
        { name: "Calendars.Read", tier: "delegated", purpose: "Read upcoming events for a daily briefing.", claimIds: SCOPE_CLAIMS.calendars },
      ],
      managedCovers: {
        value: "unknown",
        note:
          "Composio's managed app requests these scopes, but its docs talk about personal Outlook.com accounts only when you bring your own app. No source says which account types Composio's managed app accepts.",
        test: "Connect a personal Outlook.com account through Composio managed auth and run one read-only mail tool",
        claimIds: ["c-composio-managed", "c-composio-scopes", "c-composio-personal-scopes"],
      },
      stepIds: ["register-app", "add-redirect-secret", "add-permissions", "connect-test"],
      keywords: [
        "personal",
        "outlook.com",
        "hotmail",
        "live.com",
        "consumers",
        "personal email",
        "inbox summary",
        "daily briefing",
        "read only",
      ],
    },
  ],
  defaultUseCase: "customer-tenants",

  steps: [
    {
      id: "register-app",
      title: "Register an app in Microsoft Entra ID",
      actor: "you",
      gate: "none",
      detail:
        "Create the app registration your users will see on Microsoft's consent screen. The choice that matters is Supported account types: it decides who can sign in and which login URL your code uses. Register it in your company's work tenant: an app registered with a personal Microsoft account can never be publisher verified, and an app cannot be moved between tenants later.",
      substeps: [
        "Sign in to the Microsoft Entra admin center (entra.microsoft.com) with a work or school account that has at least the Application Developer role. If you have several tenants, use the Settings icon to switch to your company's tenant.",
        "Browse to Entra ID > App registrations and select New registration.",
        "Name: the name users will see on the consent screen. You can change it later.",
        "Supported account types: your own organisation only → Single tenant only - <your tenant>. Customers' work or school accounts → Multiple Entra ID tenants. Work accounts and personal Outlook.com accounts → Any Entra ID Tenant + Personal Microsoft accounts. Personal accounts only → Personal accounts only.",
        "Select Register. On the Overview page, copy the Application (client) ID and the Directory (tenant) ID.",
      ],
      links: [
        { label: "Microsoft Entra admin center", url: "https://entra.microsoft.com/" },
        { label: "Microsoft Learn: Register an app in Microsoft Entra ID", url: MS_REGISTER },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-register" },
      agentCan:
        "Tell you which Supported account types option matches who will connect, and which login URL (tenant ID, organizations, consumers or common) goes with it.",
      youMust: "Sign in to Microsoft Entra with your own work account and click Register.",
      ifBlocked: [
        {
          symptom: "You cannot see New registration, or registration is refused.",
          cause: "Your account lacks the Application Developer role (or higher) in this tenant.",
          fix: "Ask a tenant admin to give you the Application Developer role, or to register the app and add you as an owner.",
          claimIds: ["c-ms-register"],
        },
        {
          symptom: "You registered the app while signed in with a personal Microsoft account.",
          cause: "Apps registered with a Microsoft account cannot be publisher verified, and an app cannot be moved to another tenant.",
          fix: "If customers' tenants are on your roadmap, register a new app in your company's work tenant and use that one.",
          claimIds: ["c-ms-pv-requirements", "c-ms-register"],
        },
      ],
      claimIds: ["c-ms-register", "c-ms-account-types", "c-ms-pv-requirements"],
    },
    {
      id: "add-redirect-secret",
      title: "Add your callback URL and a client secret",
      actor: "you",
      gate: "none",
      detail:
        "Microsoft only sends the authorization code to a redirect URI registered on the app, matched exactly. Add your server's callback as a Web redirect URI, then create a client secret for the token exchange. Microsoft shows the secret's value once, caps its life at 24 months and recommends under 12.",
      substeps: [
        "In App registrations, open your app. Under Manage, select Authentication.",
        "On the Redirect URI configuration tab, select Add Redirect URI, choose the Web tile, enter your server's callback (for example https://your-app.com/oauth/callback, or the redirect URI your integration platform shows you), and select Configure.",
        "Under Manage, select Certificates & secrets > Client secrets > New client secret. Add a description and pick an expiry (Microsoft recommends less than 12 months; the maximum is 24).",
        "Select Add and copy the secret's Value at once into your secret store. Use the Value, not the Secret ID: it is never shown again.",
        "Put a reminder in your calendar to rotate the secret before it expires: when it lapses, every connection stops working.",
      ],
      links: [
        { label: "Microsoft Learn: Add a redirect URI", url: MS_REDIRECT },
        { label: "Microsoft Learn: Add credentials to your app", url: MS_CREDS },
      ],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-redirect-secret" },
      youMust: "Create the secret and paste it into your secret store yourself. Never paste it into chat or a coding agent.",
      ifBlocked: [
        {
          symptom: "Sign-in fails with AADSTS50011 (reply address does not match).",
          cause: "The redirect_uri your code sends is not exactly one registered on the app.",
          fix: "Copy the redirect URI from your code or platform, character for character, into Authentication > Redirect URI configuration.",
          claimIds: ["c-ms-err-codes", "c-ms-redirect-exact"],
        },
        {
          symptom: "The token exchange fails with AADSTS7000215 (invalid client secret).",
          cause: "The Secret ID was used instead of the Value, or the secret expired.",
          fix: "Create a new client secret and copy its Value, not its Secret ID.",
          claimIds: ["c-ms-err-codes", "c-composio-secret-value"],
        },
      ],
      claimIds: ["c-ms-redirect", "c-ms-redirect-exact", "c-ms-secret", "c-ms-secret-prod", "c-composio-secret-value"],
    },
    {
      id: "add-permissions",
      title: "Add the Microsoft Graph delegated permissions",
      actor: "you",
      gate: "none",
      detail:
        "List the delegated permissions your agent uses on the app, so they appear on the consent screen and an admin can grant them in one click. By Microsoft's own table none of these mail or calendar permissions needs admin consent, but a tenant's policy can still require it.",
      substeps: [
        "Under Manage, select API permissions > Add a permission > Microsoft Graph > Delegated permissions.",
        "Search for and tick each scope on your path: User.Read (already added for new apps), offline_access, Mail.Read, Mail.Send and Calendars.ReadWrite (or Calendars.Read for read-only). Select Add permissions.",
        "Leave out anything the agent does not call. Mail.Send does not need Mail.ReadWrite, and Mail.ReadBasic is enough if the agent never reads message bodies.",
        "For personal Outlook.com accounts, avoid work-only permissions such as Mail.Read.Shared or Chat.ReadWrite.",
      ],
      links: [{ label: "Microsoft Graph permissions reference", url: MS_PERMS }],
      effortMinutes: { min: 5, max: 10, claimId: "c-est-permissions" },
      agentCan: "Read your agent's tool list and produce the smallest set of Microsoft Graph delegated permissions it needs.",
      agentPrompt:
        "List every Microsoft Graph endpoint our agent calls for Outlook mail and calendar. For each, give the least-privileged delegated permission from Microsoft's permissions reference (https://learn.microsoft.com/en-us/graph/permissions-reference), say whether it needs admin consent, and whether it works for personal Microsoft accounts. Output the final space-separated scope string for the authorize URL, always including offline_access and User.Read.",
      youMust: "Click Add permissions in the Entra admin center.",
      claimIds: [
        "c-ms-perm-mail-read",
        "c-ms-perm-mail-send",
        "c-ms-perm-calendars",
        "c-ms-perm-user-read",
        "c-ms-shared-work-only",
        "c-composio-personal-scopes",
      ],
    },
    {
      id: "grant-own-admin-consent",
      title: "If your tenant blocks user consent, grant admin consent once",
      actor: "you",
      gate: "none",
      detail:
        "By default, users can consent to an app reading their own mailbox, so most teams skip this. If your IT team has turned user consent off or limited it, an admin of your tenant grants consent for everyone in one click, and colleagues then connect without a prompt.",
      substeps: [
        "Have a colleague sign in through your app. If they see Need admin approval or Approval required, continue.",
        "An admin opens App registrations > your app > API permissions and selects Grant admin consent for <tenant name>, then Yes.",
        "Select Refresh and check that Status shows Granted for <tenant name> for each permission.",
        "Ask the colleague to start a fresh connection with their own account.",
      ],
      links: [{ label: "Microsoft Learn: Configure user consent settings", url: MS_USER_CONSENT }],
      effortMinutes: { min: 2, max: 5, claimId: "c-est-admin-consent" },
      youMust: "Get an admin of your own tenant to click Grant admin consent.",
      ifBlocked: [
        {
          symptom: "The admin approved inside a colleague's sign-in, and now the admin's mailbox is connected.",
          cause: "Approving inside someone else's sign-in attempt can connect the admin's own account.",
          fix: "Grant consent from API permissions instead, then have the colleague start a fresh connection with their own account.",
          claimIds: ["c-composio-admin-consent"],
        },
      ],
      claimIds: ["c-ms-user-consent-default", "c-ms-grant-admin-consent", "c-composio-admin-consent"],
    },
    {
      id: "enroll-partner-program",
      title: "Enroll in the Microsoft AI Cloud Partner Program and pass business verification",
      actor: "you",
      gate: "business-verification",
      detail:
        "Publisher verification needs the Partner One ID of a verified Microsoft AI Cloud Partner Program account. Microsoft checks your email, your identity, that you work for the business, and that the business is legally registered. It is free, and Partner Center says it takes three to five business days in most cases. Start it on day one.",
      substeps: [
        "Enroll your company in the Microsoft AI Cloud Partner Program in Partner Center, using a business email on your company's own domain (the domain you will use as the app's publisher domain).",
        "In Partner Center, go to Account settings > Legal info and open Verification Summary.",
        "Complete each check: email verification, identity verification (a government-issued ID that matches the user's name), employment verification (domain documents) and business verification (formation documents such as a certificate of incorporation).",
        "If the Entra tenant that holds your app is not the partner account's primary tenant, associate that tenant with the partner global account (PGA).",
        "Note the Partner One ID of the partner global account, not a location ID.",
      ],
      links: [
        { label: "Partner Center: Understand the verification process", url: PC_VERIFY },
        { label: "Microsoft Learn: Publisher verification requirements", url: MS_PUBVER },
      ],
      effortMinutes: { min: 30, max: 90, claimId: "c-est-partner" },
      wait: {
        min: { value: 3, unit: "business-days" },
        max: { value: 5, unit: "business-days" },
        known: true,
        claimIds: ["c-pc-verify-wait"],
      },
      agentCan: "Prepare a checklist of the documents each verification check asks for, and check that names and addresses match your registration records.",
      youMust: "Enroll, upload your company's legal documents and your own ID, and answer Microsoft's requests for more information.",
      ifBlocked: [
        {
          symptom: "Verification is still Pending after five business days.",
          cause: "Partner Center says some checks take longer when they need extra review or information.",
          fix: "Check the primary contact's inbox (and junk folder) and the ETA shown per check in Verification Summary. Meanwhile, onboard customers through their admins with the admin consent link.",
          claimIds: ["c-pc-verify-wait", "c-ms-admin-consent-button"],
        },
        {
          symptom: "Verification is Rejected.",
          cause: "Business name, address or documents did not match official records.",
          fix: "Fix the details so they match your registration records exactly, then submit a verification appeal from Partner Center.",
          claimIds: ["c-pc-verify-checks"],
        },
      ],
      claimIds: ["c-pc-verify-wait", "c-pc-verify-checks", "c-ms-pv-requirements"],
    },
    {
      id: "verify-publisher",
      title: "Mark the app as publisher verified",
      actor: "you",
      gate: "none",
      detail:
        "Link the verified Partner One ID to your app so the consent screen shows your company with a blue verified badge instead of Unverified. This takes the app out of the step-up rule for unverified multitenant apps, and lets tenants that allow consent for verified publishers let their users connect. Once the prerequisites are met, it takes minutes.",
      substeps: [
        "Make sure you hold Application Administrator or Cloud Application Administrator in Entra and a partner admin role in Partner Center, and sign in with multifactor authentication.",
        "In App registrations, open your app and select Branding & properties.",
        "Set the Publisher domain to your company's DNS-verified custom domain (it cannot be *.onmicrosoft.com). It must match the domain of the email used for your partner account.",
        "Select Add Partner ID to verify publisher near the bottom of the page, enter the Partner ID of your partner global account, and select Verify and save.",
        "Wait a few minutes, then check for the blue verified badge next to the Publisher display name. To see it on the consent screen, sign in once with prompt=consent (for testing only).",
      ],
      links: [
        { label: "Microsoft Learn: Mark an app as publisher verified", url: MS_MARKPUB },
        { label: "Microsoft Learn: Publisher verification overview", url: MS_PUBVER },
      ],
      effortMinutes: { min: 15, max: 45, claimId: "c-est-publisher" },
      youMust: "Sign in with MFA as an admin of both the app and the partner account, and click Verify and save.",
      ifBlocked: [
        {
          symptom: "Partner Center says the Partner One ID is invalid or that you do not have access to it.",
          cause: "A location ID was used, the signed-in user lacks the partner admin role, or the app's tenant is not linked to the partner account.",
          fix: "Use the partner global account's Partner One ID, get a partner admin role, and associate the app's tenant with the partner account.",
          claimIds: ["c-ms-pv-requirements", "c-ms-pv-roles"],
        },
        {
          symptom: "Verify and save refuses because of the publisher domain.",
          cause: "The publisher domain is *.onmicrosoft.com or does not match your partner account's email domain.",
          fix: "Add your company domain to the tenant as a DNS-verified custom domain, set it as the publisher domain, then try again.",
          claimIds: ["c-ms-pv-requirements"],
        },
      ],
      claimIds: ["c-ms-pv-steps", "c-ms-pv-minutes", "c-ms-pv-roles", "c-ms-pv-requirements", "c-ms-risk-stepup"],
    },
    {
      id: "admin-consent-link",
      title: "Give customer admins a one-click consent link",
      actor: "agent",
      gate: "none",
      detail:
        "Some customer tenants turn user consent off or allow it only for low-impact permissions, and unverified apps are stepped up to admin consent. Add a 'Connect for my whole organisation' button that sends an admin through the normal authorize request with prompt=consent, so one admin approval covers every user in that tenant.",
      substeps: [
        "Add an admin button next to the normal Connect Outlook button. It uses the same authorize URL with prompt=consent added.",
        "Tell admins to tick Consent on behalf of your organization on the consent screen; without it, consent covers only the admin's own account.",
        "When a user's sign-in returns an admin-consent error (for example AADSTS90094 or Need admin approval), show a page that explains this and offers to email the admin link.",
        "After the admin approves, have each user start a fresh connection with their own account.",
      ],
      links: [{ label: "Microsoft Learn: Convert an app to multitenant (admin consent)", url: MS_MULTITENANT }],
      agentCan: "Build the admin button, the error page and the email-your-admin flow.",
      agentPrompt:
        "In our Outlook connect flow (Microsoft identity platform v2.0, multitenant app), add a 'Connect for my whole organisation' button for admins. It must send the same authorize request as the normal Connect button (https://login.microsoftonline.com/organizations/oauth2/v2.0/authorize with our client_id, redirect_uri, scope, state and PKCE) plus prompt=consent. On the callback, if the error or error_description mentions admin consent (for example AADSTS90094) or Need admin approval, render a page that explains the user's organisation must approve the app and offers to email a link to the admin button. Keep the client secret on the server. Do not log tokens.",
      claimIds: ["c-ms-admin-consent-button", "c-ms-err-codes", "c-ms-consent-policies"],
    },
    {
      id: "connect-test",
      title: "Connect a test account and call Microsoft Graph",
      actor: "you",
      gate: "none",
      detail:
        "Run your authorize flow once with a real account, check the consent screen, and prove the token works by calling GET /me and listing one message. Check that a refresh token came back and that refreshing returns a new one, which you must store.",
      substeps: [
        "Use the login URL that matches the app's account type: your Directory (tenant) ID for a single-tenant app, organizations for work accounts only, consumers for personal accounts only, common for both.",
        "Sign in with a test account. Check that the consent screen shows your app name, the expected permissions, and your publisher (or Unverified).",
        "Exchange the code at once on your server, then call GET https://graph.microsoft.com/v1.0/me and GET https://graph.microsoft.com/v1.0/me/messages?$top=1.",
        "Check that the token response has a refresh_token. Refresh once, store the new refresh_token, and call /me again.",
        "Customer tenants: repeat with a work account from a second tenant, as a normal user and then with user consent turned off, to see what your customers will see.",
      ],
      links: [
        { label: "Microsoft Learn: Auth code flow", url: MS_AUTHCODE },
        { label: "Microsoft Graph: Get access on behalf of a user", url: MS_GRAPH_AUTH },
      ],
      effortMinutes: { min: 15, max: 30, claimId: "c-est-connect" },
      agentCan: "Write the authorize, callback, refresh and first-call code, and a script that prints the scopes the token was granted.",
      youMust: "Sign in and click Accept on Microsoft's consent screen.",
      ifBlocked: [
        {
          symptom: "Sign-in fails with AADSTS50194 (not configured as a multitenant application; /common not supported).",
          cause: "The app is single-tenant but the request goes to /common.",
          fix: "Use your Directory (tenant) ID in the login URL, or change Supported account types if outside users should sign in.",
          claimIds: ["c-ms-err-codes", "c-ms-tenant-values"],
        },
        {
          symptom: "The token response has no refresh_token.",
          cause: "offline_access was not in the scope list.",
          fix: "Add offline_access to the scope parameter and sign in again.",
          claimIds: ["c-ms-refresh-needs-offline"],
        },
        {
          symptom: "A work user sees Need admin approval or AADSTS90094.",
          cause:
            "Their tenant does not let users consent to this app: user consent is off, limited to verified publishers and low-impact permissions, or the app is an unverified multitenant app.",
          fix: "Send their admin the admin consent link, or finish publisher verification.",
          claimIds: ["c-ms-risk-stepup", "c-ms-consent-policies", "c-ms-err-codes"],
        },
        {
          symptom: "The code exchange fails with invalid_grant.",
          cause: "The authorization code expired or the PKCE code_verifier did not match.",
          fix: "Exchange the code as soon as the callback arrives, and send the same code_verifier you generated for that request.",
          claimIds: ["c-ms-code-lifetime"],
        },
      ],
      claimIds: ["c-ms-first-call", "c-ms-refresh-needs-offline", "c-ms-refresh-lifetime", "c-ms-tenant-values"],
    },
  ],

  claims: [
    // Composio
    {
      id: "c-composio-managed",
      text: "Composio's Outlook toolkit supports OAUTH2 and app-only S2S_OAUTH2, and has a Composio-managed OAuth app.",
      label: "official",
      sources: [{ url: COMPOSIO_OUTLOOK, quote: "Auth: OAUTH2, S2S_OAUTH2 ... Composio-managed OAuth available? Yes", fetchedAt: READ }],
    },
    {
      id: "c-composio-scopes",
      text: "Composio's default Outlook auth config requests twelve scopes, including Mail.Read, Mail.Send, Calendars.ReadWrite, offline_access and User.Read, and Composio says to request only what your workflow uses.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote:
            "The default auth config requests `Calendars.Read`, `Calendars.ReadWrite`, `Calendars.ReadWrite.Shared`, `Contacts.ReadWrite`, `Chat.ReadWrite`, `Mail.Read`, `Mail.ReadWrite`, `Mail.Send`, `MailboxSettings.Read`, `MailboxSettings.ReadWrite`, `offline_access`, and `User.Read`. Request only what your workflow uses",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-personal-scopes",
      text: "Composio says to leave out organisation-only scopes such as Chat.ReadWrite when users sign in with personal Outlook.com accounts.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote: "If users sign in with personal Outlook.com accounts, leave out organization-only scopes such as `Chat.ReadWrite` (Teams chat).",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-secret-value",
      text: "Use the client secret's Value, not its Secret ID; Azure shows the full value only once.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote: "Use the **Value**, not the **Secret ID**. Azure shows the full value only once; if you lose it, create a new secret.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-admin-consent",
      text: "Composio says admin approval on Outlook is a tenant-level problem: adding permissions is not admin consent, an admin approving mid-flow may connect the admin's own mailbox, and a verified publisher helps but does not remove admin consent in every tenant.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote: "Adding delegated permissions to an Azure app registration is not the same as granting tenant admin consent.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_OUTLOOK,
          quote:
            "If an admin signs in through the same OAuth attempt, that attempt may connect the admin's mailbox instead of the original user's mailbox.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_OUTLOOK,
          quote:
            "It does not remove the admin-consent requirement in every tenant; each Microsoft 365 tenant's user-consent policy and the exact scopes requested still decide whether admin approval is needed.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-issuer",
      text: "Composio's Outlook connection uses the common login endpoint unless you set its tenant field (issuer) to your Directory (tenant) ID; it also has a microsoft_cloud field for global or GCC High.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote:
            "The connection's tenant field (`issuer`) defaults to `common`. To restrict sign-in to one tenant, set it to your **Directory (tenant) ID** from the app's **Overview** page or a verified tenant domain.",
          fetchedAt: READ,
        },
        {
          url: COMPOSIO_OUTLOOK,
          quote:
            "Keep **Microsoft cloud environment** (`microsoft_cloud`) set to `global` for commercial Microsoft 365, or set `gcc_high` for Microsoft 365 US Government GCC High.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-composio-redirect-on-form",
      text: "Composio's Outlook steps say to enter the redirect URI under Redirect URI on the New registration form.",
      label: "official",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote: "Under **Redirect URI**, select the **Web** platform, enter `https://backend.composio.dev/api/v1/auth-apps/add`, and click **Register**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-callback-disagree",
      text: "Composio's Outlook page says to register https://backend.composio.dev/api/v1/auth-apps/add, but its white-labeling guide says to register https://backend.composio.dev/api/v3/toolkits/auth/callback and calls v1 a legacy default.",
      label: "docs-disagree",
      sources: [
        {
          url: COMPOSIO_OUTLOOK,
          quote:
            "The redirect URI you register must exactly match the `oauth_redirect_uri` field in your Composio auth config (default `https://backend.composio.dev/api/v1/auth-apps/add`).",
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

    // Microsoft: registration and credentials
    {
      id: "c-ms-register",
      text: "You register the app under Entra ID > App registrations > New registration with at least the Application Developer role; users see its name, and the app cannot be moved to another tenant later.",
      label: "official",
      sources: [
        { url: MS_REGISTER, quote: "The Azure account must be at least an Application Developer.", fetchedAt: READ },
        { url: MS_REGISTER, quote: "Browse to **Entra ID**>**App registrations** and select **New registration**.", fetchedAt: READ },
        { url: MS_REGISTER, quote: "App users can see this name, and you can change it at any time.", fetchedAt: READ },
        { url: MS_REGISTER, quote: "Once created, you can't move the application object between different tenants.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-account-types",
      text: "Supported account types decides who can sign in: single tenant, multiple Entra ID tenants, any tenant plus personal Microsoft accounts, or personal accounts only.",
      label: "official",
      sources: [
        {
          url: MS_REGISTER,
          quote:
            "Multiple Entra ID tenants | For multitenant apps when you want users in any Microsoft Entra tenant to be able to use your application.",
          fetchedAt: READ,
        },
        {
          url: MS_REGISTER,
          quote:
            "Any Entra ID Tenant + Personal Microsoft accounts | For multitenant apps that support both organizational and personal Microsoft accounts",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-redirect",
      text: "Redirect URIs are added afterwards on the app's Authentication page, Redirect URI configuration tab, by choosing a platform such as Web.",
      label: "official",
      sources: [
        {
          url: MS_REDIRECT,
          quote: "Redirect URIs are configured on the **Authentication** page in the Microsoft Entra admin center.",
          fetchedAt: READ,
        },
        { url: MS_REDIRECT, quote: "On the **Redirect URI configuration** tab, select **Add Redirect URI**.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-redirect-exact",
      text: "The redirect_uri in the authorize request must exactly match a redirect URI registered on the app.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote: "It must exactly match one of the redirect URIs you registered in the Microsoft Entra admin center, except it must be URL-encoded.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-secret",
      text: "A client secret lives at most 24 months, Microsoft recommends less than 12, and its value is never displayed again after you leave the page.",
      label: "official",
      sources: [
        {
          url: MS_CREDS,
          quote:
            "Client secret lifetime is limited to two years (24 months) or less. You can't specify a custom lifetime longer than 24 months. ... Microsoft recommends that you set an expiration value of less than 12 months.",
          fetchedAt: READ,
        },
        { url: MS_CREDS, quote: "This secret value is _never displayed again_ after you leave this page.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-secret-prod",
      text: "Microsoft says client secrets should not be used in production and recommends certificate or federated credentials instead.",
      label: "official",
      sources: [
        {
          url: MS_CREDS,
          quote:
            "Client secrets are less secure than certificate or federated credentials and therefore should **not be used** in production environments.",
          fetchedAt: READ,
        },
      ],
    },

    // Microsoft: permissions
    {
      id: "c-ms-perm-mail-read",
      text: "Delegated Mail.Read reads the signed-in user's mailbox, needs no admin consent, and is available to personal Microsoft accounts.",
      label: "official",
      sources: [
        { url: MS_PERMS, quote: "Allows the app to read the signed-in user's mailbox. AdminConsentRequired Yes No", fetchedAt: READ },
        { url: MS_PERMS, quote: "The Mail.Read delegated permission is available for consent in personal Microsoft accounts.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-perm-mail-send",
      text: "Delegated Mail.Send needs no admin consent, works for personal accounts, and can save a copy to Sent Items without Mail.ReadWrite.",
      label: "official",
      sources: [
        { url: MS_PERMS, quote: "Allows the app to send mail as users in the organization. AdminConsentRequired Yes No", fetchedAt: READ },
        { url: MS_PERMS, quote: "The Mail.Send delegated permission is available for consent in personal Microsoft accounts.", fetchedAt: READ },
        {
          url: MS_PERMS,
          quote:
            "With the Mail.Send permission, an app can send mail and save a copy to the user's Sent Items folder, even if the app isn't granted the Mail.ReadWrite or Mail.ReadWrite.Shared permission.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-perm-calendars",
      text: "Delegated Calendars.Read and Calendars.ReadWrite need no admin consent and are available to personal Microsoft accounts.",
      label: "official",
      sources: [
        { url: MS_PERMS, quote: "Allows the app to read events in user calendars. AdminConsentRequired Yes No", fetchedAt: READ },
        {
          url: MS_PERMS,
          quote: "Allows the app to create, read, update, and delete events in user calendars. AdminConsentRequired Yes No",
          fetchedAt: READ,
        },
        { url: MS_PERMS, quote: "The Calendars.Read delegated permission is available for consent in personal Microsoft accounts.", fetchedAt: READ },
        {
          url: MS_PERMS,
          quote: "The Calendars.ReadWrite delegated permission is available for consent in personal Microsoft accounts.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-perm-user-read",
      text: "Delegated User.Read signs the user in and reads their profile; it needs no admin consent and works for personal accounts.",
      label: "official",
      sources: [
        {
          url: MS_PERMS,
          quote:
            "Allows users to sign-in to the app, and allows the app to read the profile of signed-in users. It also allows the app to read basic company information of signed-in users. AdminConsentRequired - No",
          fetchedAt: READ,
        },
        { url: MS_PERMS, quote: "The User.Read delegated permission is available for consent in personal Microsoft accounts.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-shared-work-only",
      text: "Mail.Read.Shared (mail the user can access in other mailboxes) works only for work or school accounts.",
      label: "official",
      sources: [{ url: MS_PERMS, quote: "Mail.Read.Shared is only valid for work or school accounts.", fetchedAt: READ }],
    },
    {
      id: "c-ms-graph-default-resource",
      text: "A scope with no resource prefix, such as User.Read, is treated as a Microsoft Graph scope.",
      label: "official",
      sources: [
        {
          url: MS_SCOPES,
          quote:
            "if the resource identifier is omitted in the scope parameter, the resource is assumed to be Microsoft Graph. For example, `scope=User.Read` is equivalent to `https://graph.microsoft.com/User.Read`.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-offline-access",
      text: "offline_access is shown on the consent screen as Maintain access to data you have given it access to, and you request it explicitly to get a refresh token.",
      label: "official",
      sources: [
        {
          url: MS_SCOPES,
          quote: "On the consent page, this scope appears as the **Maintain access to data you have given it access to** permission.",
          fetchedAt: READ,
        },
        {
          url: MS_PERMS,
          quote:
            "With the Microsoft identity platform v2.0 endpoint, you specify the offline_access scope in the scope parameter to explicitly request a refresh token",
          fetchedAt: READ,
        },
      ],
    },

    // Microsoft: OAuth endpoints and tokens
    {
      id: "c-ms-endpoints",
      text: "The v2.0 authorize endpoint is https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize and the token endpoint is https://login.microsoftonline.com/{tenant}/oauth2/v2.0/token, called with a form-encoded POST.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote: "https://login.microsoftonline.com/{tenant}/oauth2/v2.0/authorize? client_id=00001111-aaaa-2222-bbbb-3333cccc4444 &response_type=code",
          fetchedAt: READ,
        },
        {
          url: MS_AUTHCODE,
          quote: "POST /{tenant}/oauth2/v2.0/token HTTP/1.1 Host: https://login.microsoftonline.com Content-Type: application/x-www-form-urlencoded",
          fetchedAt: READ,
        },
        {
          url: MS_AUTHCODE,
          quote: "access to XMLHttpRequest at 'https://login.microsoftonline.com/common/oauth2/v2.0/token'",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-tenant-values",
      text: "The {tenant} part of the URL decides who can sign in: common, organizations, consumers or a tenant ID; multitenant apps use common, or organizations if they do not support personal accounts.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote:
            "The `{tenant}` value in the path of the request can be used to control who can sign into the application. Valid values are `common`, `organizations`, `consumers`, and tenant identifiers.",
          fetchedAt: READ,
        },
        {
          url: MS_MULTITENANT,
          quote: "But you can replace it by `organizations` if your application doesn't support Microsoft personal accounts.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-pkce",
      text: "PKCE is recommended for all app types, confidential web apps included, and required for single-page apps.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote:
            "This parameter is now recommended for all application types, both public and confidential clients, and required by the Microsoft identity platform for single page apps using the authorization code flow.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-client-auth",
      text: "A web app sends client_secret URL-encoded in the token request body; HTTP Basic auth is also supported.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote:
            "Like all parameters here, the client secret must be URL-encoded before being sent. This step is done by the SDK. ... The Basic auth pattern of instead providing credentials in the Authorization header, per RFC 6749 is also supported.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-refresh-needs-offline",
      text: "A refresh token comes back only if offline_access was requested, and each refresh returns a new refresh token that should replace the old one.",
      label: "official",
      sources: [
        { url: MS_AUTHCODE, quote: "Note: Only provided if `offline_access` scope was requested.", fetchedAt: READ },
        {
          url: MS_AUTHCODE,
          quote: "Replace the old refresh token with this newly acquired refresh token to ensure your refresh tokens remain valid for as long as possible.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-refresh-lifetime",
      text: "Access tokens last about an hour; refresh tokens are typically valid for 90 days and can still expire or be revoked early.",
      label: "official",
      sources: [
        { url: MS_SCOPES, quote: "The access token is valid for around one hour.", fetchedAt: READ },
        { url: MS_SCOPES, quote: "The refresh token has a longer expiry than the access token and is typically valid for 90 days.", fetchedAt: READ },
        {
          url: MS_AUTHCODE,
          quote: "However, in some cases, refresh tokens expire, are revoked, or lack sufficient privileges for the action.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-code-lifetime",
      text: "Microsoft's protocol page says authorization codes expire after about 1 minute; the Microsoft Graph auth page says about 10 minutes.",
      label: "docs-disagree",
      sources: [
        { url: MS_AUTHCODE, quote: "Authorization codes are short lived. Typically, they expire after about 1 minute.", fetchedAt: READ },
        { url: MS_GRAPH_AUTH, quote: "Authorization codes are short lived, typically they expire after about 10 minutes.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-token-scope",
      text: "Microsoft's protocol page lists scope as optional in the code-for-token request; the Microsoft Graph auth page lists it as required.",
      label: "docs-disagree",
      sources: [
        {
          url: MS_AUTHCODE,
          quote: "`scope` | optional | A space-separated list of scopes. The scopes must all be from a single resource",
          fetchedAt: READ,
        },
        {
          url: MS_GRAPH_AUTH,
          quote:
            "scope | Required | A space-separated list of scopes. The scopes that your app requests in this leg must be equivalent to or a subset of the scopes that it requested in the authorization leg",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-no-token-parsing",
      text: "Microsoft says not to read or validate Microsoft Graph access tokens in your code: they may not be JWTs and may be encrypted for personal accounts.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote:
            "Tokens for Microsoft services can use a special format that will not validate as a JWT, and may also be encrypted for consumer (Microsoft account) users.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-use-library",
      text: "Microsoft recommends its authentication libraries (MSAL) over raw HTTP requests for the auth code flow.",
      label: "official",
      sources: [
        {
          url: MS_AUTHCODE,
          quote:
            "This article describes low-level protocol details required only when manually crafting and issuing raw HTTP requests to execute the flow, which we do **not** recommend.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-first-call",
      text: "GET https://graph.microsoft.com/v1.0/me returns the signed-in user's profile.",
      label: "official",
      sources: [
        { url: MS_GRAPH_AUTH, quote: "GET https://graph.microsoft.com/v1.0/me HTTP/1.1", fetchedAt: READ },
        { url: MS_GRAPH_AUTH, quote: "The following request gets the profile of the signed-in user.", fetchedAt: READ },
      ],
    },

    // Microsoft: consent
    {
      id: "c-ms-user-consent-default",
      text: "By default, users can consent to permissions that don't need admin consent, such as access to their own mailbox; Microsoft recommends tenants allow user consent only for verified publishers.",
      label: "official",
      sources: [
        {
          url: MS_USER_CONSENT,
          quote:
            "By default, all users are allowed to consent to applications for permissions that don't require administrator consent. For example, by default, a user can consent to allow an app to access their mailbox",
          fetchedAt: READ,
        },
        {
          url: MS_USER_CONSENT,
          quote: "we recommend that you allow user consent only for applications that have been published by a verified publisher.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-consent-policies",
      text: "Tenants can disable user consent, or allow it only for verified publishers and apps registered in the tenant, and only for permissions classified as low impact.",
      label: "official",
      sources: [
        {
          url: MS_USER_CONSENT,
          quote:
            "Allow limited user consent only for apps from verified publishers and apps that are registered in your tenant, and only for permissions that you classify as _low impact_.",
          fetchedAt: READ,
        },
        {
          url: MS_MULTITENANT,
          quote:
            "A tenant administrator can disable the ability for regular users to consent to applications. If this capability is disabled, admin consent is always required for the application to be used in the tenant.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-grant-admin-consent",
      text: "An admin grants consent for the whole tenant from the app's API permissions page with Grant admin consent for <tenant name>.",
      label: "official",
      sources: [
        { url: MS_REGISTER, quote: "Select **Grant admin consent for < tenant name >**, then select **Yes**.", fetchedAt: READ },
        {
          url: MS_REGISTER,
          quote: "Select **Refresh**, then verify that **Granted for < tenant name >** appears under **Status** for the permission.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-admin-consent-button",
      text: "Microsoft suggests a button that sends admins through the normal authorize request with prompt=consent; without it, an admin's consent covers only their own account.",
      label: "official",
      sources: [
        {
          url: MS_MULTITENANT,
          quote:
            "consider adding a button or link where the admin can initiate the action. The request your application sends for this action is the usual OAuth2/OpenID Connect authorization request that also includes the `prompt=consent` query string parameter.",
          fetchedAt: READ,
        },
        {
          url: MS_MULTITENANT,
          quote:
            "If an application requires admin consent and an admin signs in without the `prompt=consent` parameter being sent, when the admin successfully consents to the application it applies **only for their user account**.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-risk-stepup",
      text: "When risk-based step-up consent is on, users cannot consent to most multitenant apps registered after 8 November 2020 that are not publisher verified and ask for more than basic sign-in, in tenants other than the app's own.",
      label: "official",
      sources: [
        {
          url: MS_PUBVER,
          quote:
            "Beginning November 2020, if risk-based step-up consent is enabled, users can't consent to most newly registered multitenant apps that aren't publisher verified.",
          fetchedAt: READ,
        },
        {
          url: MS_PUBVER,
          quote:
            "which use OAuth 2.0 to request permissions that extend beyond the basic sign-in and read user profile, and which request consent from users in tenants that aren't the tenant where the app is registered.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-err-codes",
      text: "Microsoft's error reference: AADSTS50011 reply URL mismatch, AADSTS50194 single-tenant app on /common, AADSTS90094 admin consent required, AADSTS7000215 invalid client secret.",
      label: "official",
      sources: [
        {
          url: MS_ERRORS,
          quote:
            "isn't configured as a multitenant application. Usage of the /common endpoint isn't supported for such applications created after '{time}'. Use a tenant-specific endpoint or configure the application to be multitenant.",
          fetchedAt: READ,
        },
        { url: MS_ERRORS, quote: "AADSTS90094 AdminConsentRequired - Administrator consent is required.", fetchedAt: READ },
        { url: MS_ERRORS, quote: "AADSTS7000215 Invalid client secret is provided.", fetchedAt: READ },
        {
          url: MS_ERRORS,
          quote: "AADSTS50011 InvalidReplyTo - The reply address is missing, misconfigured, or doesn't match reply addresses configured for the app.",
          fetchedAt: READ,
        },
      ],
    },

    // Microsoft: publisher verification and Partner Center
    {
      id: "c-ms-pv-requirements",
      text: "Publisher verification needs a verified Microsoft AI Cloud Partner Program account (the partner global account's Partner One ID, not a location ID), an app registered with a work or school account, and a publisher domain that is not *.onmicrosoft.com.",
      label: "official",
      sources: [
        {
          url: MS_PUBVER,
          quote:
            "The developer must have a Partner One ID for a valid Microsoft AI Cloud Partner Program account that has completed the verification process.",
          fetchedAt: READ,
        },
        { url: MS_PUBVER, quote: "Apps that are registered by using a Microsoft account can't be publisher verified.", fetchedAt: READ },
        { url: MS_PUBVER, quote: "the app's publisher domain can't be *.onmicrosoft.com to be publisher verified", fetchedAt: READ },
        { url: MS_PUBVER, quote: "The CPP account you use for publisher verification can't be your partner location Partner One ID.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-pv-roles",
      text: "The person verifying needs Application Administrator or Cloud Application Administrator in Entra, a partner admin role in Partner Center, and must sign in with MFA.",
      label: "official",
      sources: [
        {
          url: MS_PUBVER,
          quote:
            "In Microsoft Entra ID, this user must be a member of one of the following roles: Application Administrator or Cloud Application Administrator.",
          fetchedAt: READ,
        },
        { url: MS_PUBVER, quote: "The user who initiates verification must sign in by using Microsoft Entra multifactor authentication.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-pv-minutes",
      text: "With the prerequisites met, publisher verification takes minutes and costs nothing.",
      label: "official",
      sources: [
        {
          url: MS_PUBVER,
          quote:
            "Developers who have already met these requirements can be verified in minutes. No charges are associated with completing the prerequisites for publisher verification.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-ms-pv-steps",
      text: "You verify the publisher from the app's Branding & properties page with Add Partner ID to verify publisher, then Verify and save.",
      label: "official",
      sources: [
        { url: MS_MARKPUB, quote: "Select **Add Partner ID to verify publisher** near the bottom of the page.", fetchedAt: READ },
        { url: MS_MARKPUB, quote: "Wait for the request to process, this may take a few minutes.", fetchedAt: READ },
      ],
    },
    {
      id: "c-ms-pv-national",
      text: "Publisher verification is not supported in national clouds.",
      label: "official",
      sources: [
        {
          url: MS_PUBVER,
          quote:
            "Publisher verification currently isn't supported in national clouds. Apps that are registered in national cloud tenants can't be publisher verified at this time.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-pc-verify-wait",
      text: "Partner Center verification takes three to five business days in most cases, and some checks can take longer.",
      label: "official",
      sources: [
        {
          url: PC_VERIFY,
          quote:
            "In most cases, the process takes three to five business days to complete. However, some checks might take longer if they require additional review or information.",
          fetchedAt: READ,
        },
      ],
    },
    {
      id: "c-pc-verify-checks",
      text: "Partner Center verification is several independent checks (email, identity, employment, business), and the business details must match official records exactly.",
      label: "official",
      sources: [
        {
          url: PC_VERIFY,
          quote:
            "Verification is made up of several independent checks. Each check confirms a different part of your account, and your account isn't fully verified until all required checks pass.",
          fetchedAt: READ,
        },
        {
          url: PC_VERIFY,
          quote: "Ensure your business name and address match official registration records exactly, without spelling errors or abbreviations.",
          fetchedAt: READ,
        },
      ],
    },

    // Estimates and gaps
    {
      id: "c-est-register",
      text: "Registering the app takes about 5–10 minutes.",
      label: "estimate",
      estimateReason: "One form with a name and one radio choice, then copying two IDs. Not timed by hand.",
    },
    {
      id: "c-est-redirect-secret",
      text: "Adding the redirect URI and a client secret takes about 5–10 minutes.",
      label: "estimate",
      estimateReason: "Two short panels in the same app registration; the secret is copied once. Not timed by hand.",
    },
    {
      id: "c-est-permissions",
      text: "Adding the delegated permissions takes about 5–10 minutes.",
      label: "estimate",
      estimateReason: "Searching for and ticking four or five permissions in one panel. Not timed by hand.",
    },
    {
      id: "c-est-admin-consent",
      text: "Granting admin consent in your own tenant takes an admin about 2–5 minutes once they act.",
      label: "estimate",
      estimateReason: "One button and a confirmation on the API permissions page; finding a free admin may take longer. Not timed by hand.",
    },
    {
      id: "c-est-partner",
      text: "Enrolling in the partner program and uploading verification documents takes about 30–90 minutes of your time.",
      label: "estimate",
      estimateReason:
        "Enrollment forms plus four checks that need a business email, a government ID, domain documents and formation documents; most of the time goes on finding the documents. Not timed by hand.",
    },
    {
      id: "c-est-publisher",
      text: "Setting the publisher domain and verifying the publisher takes about 15–45 minutes.",
      label: "estimate",
      estimateReason:
        "One page in Branding & properties, but adding and DNS-verifying a custom domain in the tenant can be needed first. Not timed by hand.",
    },
    {
      id: "c-est-connect",
      text: "The first test connection and Graph calls take about 15–30 minutes.",
      label: "estimate",
      estimateReason:
        "One sign-in, one code exchange, two read-only calls and one refresh; a second tenant for customer testing adds time. Not timed by hand.",
    },
    {
      id: "c-cnv-managed-verified",
      text: "No source says whether Composio's managed Outlook app is publisher verified, which decides what customers' users see on the consent screen.",
      label: "could-not-verify",
    },
    {
      id: "c-cnv-personal-unverified",
      text: "No source says whether personal Microsoft accounts face anything beyond the Unverified label when consenting to an unverified app.",
      label: "could-not-verify",
    },
  ],

  docs: [
    {
      url: MS_REGISTER,
      title: "Register an app in Microsoft Entra ID",
      publisher: "Microsoft Learn",
      summary: "The current New registration form, the four Supported account types options, and the Grant admin consent button. Start here.",
    },
    {
      url: MS_AUTHCODE,
      title: "Microsoft identity platform and OAuth 2.0 authorization code flow",
      publisher: "Microsoft Learn",
      summary:
        "The raw v2.0 authorize, token and refresh requests with every parameter and error code. Open it when writing or debugging your own flow.",
    },
    {
      url: MS_SCOPES,
      title: "Scopes and permissions in the Microsoft identity platform",
      publisher: "Microsoft Learn",
      summary: "How scope strings work, what offline_access does, and how long access and refresh tokens last.",
    },
    {
      url: MS_PERMS,
      title: "Microsoft Graph permissions reference",
      publisher: "Microsoft Learn",
      summary:
        "Every Graph permission, with whether it needs admin consent and whether personal accounts can grant it. Check it before you add a scope.",
    },
    {
      url: MS_USER_CONSENT,
      title: "Configure how users consent to applications",
      publisher: "Microsoft Learn",
      summary:
        "The tenant settings that decide whether users can consent themselves. Send it to a customer's IT team when they ask what your app needs.",
    },
    {
      url: MS_MULTITENANT,
      title: "Convert a single-tenant app to multitenant",
      publisher: "Microsoft Learn",
      summary: "The common and organizations endpoints, and how to build an admin consent button for customer tenants.",
    },
    {
      url: MS_PUBVER,
      title: "Publisher verification",
      publisher: "Microsoft Learn",
      summary: "What the blue verified badge changes, the partner program requirements, and the November 2020 rule for unverified multitenant apps.",
    },
    {
      url: MS_MARKPUB,
      title: "Mark an app as publisher verified",
      publisher: "Microsoft Learn",
      summary: "The click path in Branding & properties once your partner account is verified.",
    },
    {
      url: PC_VERIFY,
      title: "Understand the verification process",
      publisher: "Microsoft Partner Center",
      summary: "The email, identity, employment and business checks behind a partner account, and the three-to-five-business-day timeline.",
    },
    {
      url: COMPOSIO_OUTLOOK,
      title: "Outlook (toolkit page)",
      publisher: "Composio",
      summary:
        "Composio's Outlook auth schemes, managed app, default scopes, and FAQ on custom Entra apps and admin approval. Only needed if you connect through Composio.",
    },
  ],

  videos: [
    {
      youtubeId: "IYRN2jDl5dc",
      title: "Microsoft Publisher verification",
      channel: "Microsoft Security",
      official: true,
      note:
        "Microsoft's short explainer on what publisher verification is and why to do it, linked from the Microsoft Learn overview page. It predates the rename of the Microsoft Partner Network to the Microsoft AI Cloud Partner Program and the move to the Entra admin center, so names on screen differ.",
      checkedOn: READ,
    },
    {
      youtubeId: "wfqjGi92SBc",
      title: "App registration in Microsoft Entra ID | SC-300 | Episode 20",
      channel: "Microsoft Learn",
      official: true,
      note:
        "Microsoft Learn's walkthrough of app registrations from the SC-300 admin course. Aimed at admins rather than developers, and the Supported account types labels on screen may be older than today's (Single tenant only, Multiple Entra ID tenants, and so on).",
      checkedOn: READ,
    },
  ],

  oauth: {
    authorizeUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/authorize",
    tokenUrl: "https://login.microsoftonline.com/common/oauth2/v2.0/token",
    scopeParam: "scope",
    scopeSeparator: "space",
    extraAuthorizeParams: { response_mode: "query" },
    clientAuth: "body",
    tokenRequest: "form",
    refresh: "yes",
    pkce: "supported",
    firstCall: {
      method: "GET",
      url: "https://graph.microsoft.com/v1.0/me",
      what: "the signed-in user's profile (id, displayName, mail, userPrincipalName and a few more)",
    },
    notes: [
      "Replace common in both URLs to match the app's Supported account types: your Directory (tenant) ID for a single-tenant app (common fails with AADSTS50194), organizations for work or school accounts only, consumers for personal accounts only. common accepts both.",
      "Include offline_access in the scope or no refresh token comes back.",
      "Access tokens last about an hour. Refresh tokens are typically valid for 90 days, and each refresh returns a new one: store it and drop the old one.",
      "Redeem the code as soon as the callback arrives: Microsoft's pages say it expires after about 1 minute (protocol page) or 10 minutes (Graph page).",
      "The token request works without scope per the protocol page, but the Graph page lists it as required. If the token endpoint complains, send the same scope string you used in the authorize step.",
      "Treat Graph access tokens as opaque: they may not be JWTs and can be encrypted for personal accounts.",
      "Microsoft recommends its MSAL libraries over hand-written requests, and certificates over client secrets in production.",
    ],
    claimIds: [
      "c-ms-endpoints",
      "c-ms-tenant-values",
      "c-ms-err-codes",
      "c-ms-pkce",
      "c-ms-client-auth",
      "c-ms-refresh-needs-offline",
      "c-ms-refresh-lifetime",
      "c-ms-code-lifetime",
      "c-ms-token-scope",
      "c-ms-no-token-parsing",
      "c-ms-use-library",
      "c-ms-secret-prod",
      "c-ms-first-call",
    ],
  },

  composio: {
    toolkitSlug: "OUTLOOK",
    toolkitDocsUrl: COMPOSIO_OUTLOOK,
    authSchemes: ["OAUTH2", "S2S_OAUTH2"],
    managedOAuth: "yes",
    redirectUriInDocs: "https://backend.composio.dev/api/v1/auth-apps/add",
    fields: [
      "Client id",
      "Client secret (the Value)",
      "Redirect URI (oauth_redirect_uri)",
      "Microsoft cloud environment (microsoft_cloud): global or gcc_high",
      "Scopes",
      "Tenant (issuer), defaults to common",
    ],
    note:
      "Only if you connect through Composio: copy the redirect URI from your own Outlook auth config, register exactly that value as a Web redirect URI on the Entra app, and set oauth_redirect_uri to the same value. Composio's Outlook page prints /api/v1/auth-apps/add, while its white-labeling guide says /api/v3/toolkits/auth/callback. For a single-tenant app, set the issuer field to your Directory (tenant) ID: it defaults to common.",
    claimIds: ["c-composio-managed", "c-callback-disagree", "c-composio-issuer", "c-composio-scopes"],
  },

  switchPlan: {
    startOn: "own",
    switchWhen: [
      "Your own organisation and personal accounts need no Microsoft review, so start on your own app on day one.",
      "For customers' tenants, start the partner program enrollment on day one: a shared integration app does not avoid customer admin approval either.",
    ],
    switchCost: [
      "Every user who connected through another OAuth app (such as Composio's managed app) has to sign in again on yours",
      "Customer tenants whose admin approved the other app have to approve yours too",
    ],
    claimIds: ["c-composio-admin-consent", "c-pc-verify-wait", "c-ms-user-consent-default"],
  },

  guidance: [
    {
      title: "Pick the account type from who will connect",
      items: [
        "Only your colleagues: Single tenant only, login URL with your Directory (tenant) ID. No publisher verification needed.",
        "Other companies' work accounts: Multiple Entra ID tenants, login URL with organizations.",
        "Personal Outlook.com, Hotmail and Live accounts as well: Any Entra ID Tenant + Personal Microsoft accounts, login URL with common.",
        "You cannot move the app to another tenant later, so register it in your company's work tenant.",
      ],
      claimIds: ["c-ms-account-types", "c-ms-tenant-values", "c-ms-register"],
    },
    {
      title: "Ask for the least you need",
      items: [
        "Mail.Read, Mail.Send, Calendars.Read, Calendars.ReadWrite and User.Read need no admin consent by Microsoft's table, and all work for personal accounts.",
        "Mail.Send alone can send and save to Sent Items; you do not need Mail.ReadWrite to send.",
        "Shared mailboxes (Mail.Read.Shared) and Teams chat only work for work or school accounts.",
        "Tenants that limit user consent to low-impact permissions may still send your users to their admin, so every extra scope can cost you a customer approval.",
      ],
      claimIds: ["c-ms-perm-mail-read", "c-ms-perm-mail-send", "c-ms-perm-calendars", "c-ms-shared-work-only", "c-ms-consent-policies"],
    },
    {
      title: "Before you sell to Microsoft 365 customers",
      items: [
        "A business email on your own domain, and that domain added to your Entra tenant as a DNS-verified custom domain.",
        "A Microsoft AI Cloud Partner Program account with all verification checks passed, and its partner global account's Partner One ID.",
        "Someone who is Application Administrator (or Cloud Application Administrator) in Entra and a partner admin in Partner Center, with MFA on.",
        "An admin consent button and an error page for tenants that require admin approval, because a verified badge does not override every tenant's policy.",
      ],
      claimIds: ["c-ms-pv-requirements", "c-ms-pv-roles", "c-pc-verify-checks", "c-composio-admin-consent"],
    },
    {
      title: "What an agent can do and where you take over",
      items: [
        "An agent can choose the permissions, write the authorize, callback, refresh and first-call code, and build the admin consent button and error page.",
        "You sign in to Entra, create and store the client secret, upload legal and ID documents to Partner Center, and click Accept on consent screens.",
        "A customer's admin, not you, grants consent in their tenant when their policy requires it.",
      ],
      claimIds: ["c-ms-admin-consent-button", "c-pc-verify-checks"],
    },
  ],

  gotchas: [
    {
      title: "A single-tenant app fails on /common, and Composio uses /common by default",
      detail:
        "Microsoft rejects a single-tenant app on the common endpoint with AADSTS50194. Use your Directory (tenant) ID in the login URL. Composio's Outlook connection uses common unless you set its issuer field to the tenant ID, so set it when you bring a single-tenant app.",
      claimIds: ["c-ms-err-codes", "c-composio-issuer"],
    },
    {
      title: "'Admin consent: No' does not mean customers' users can consent",
      detail:
        "Microsoft's permissions table says Mail.Read, Mail.Send and Calendars.ReadWrite need no admin consent. In other tenants, an unverified multitenant app asking for them is still stepped up to admin consent when risk-based step-up is on, and many tenants allow user consent only for verified publishers and low-impact permissions, or not at all.",
      claimIds: ["c-ms-perm-mail-read", "c-ms-risk-stepup", "c-ms-consent-policies"],
    },
    {
      title: "Microsoft's pages disagree on how long an authorization code lasts",
      detail:
        "The identity platform protocol page says about 1 minute; the Microsoft Graph auth page says about 10 minutes. Build for 1 minute: exchange the code in the callback request itself.",
      claimIds: ["c-ms-code-lifetime"],
    },
    {
      title: "Microsoft's pages disagree on whether the token request needs scope",
      detail:
        "The protocol page lists scope as optional when you redeem the code; the Microsoft Graph page lists it as required. The generated code leaves it out; add the same scope string if the token endpoint rejects the request.",
      claimIds: ["c-ms-token-scope"],
    },
    {
      title: "Microsoft says not to use client secrets in production",
      detail:
        "Microsoft's credentials page says client secrets should not be used in production and recommends certificates or federated credentials. Composio's custom-app setup and the code on this page use a client secret. If you keep one, it expires after at most 24 months: rotate it before then or every connection breaks.",
      claimIds: ["c-ms-secret-prod", "c-ms-secret", "c-composio-secret-value"],
    },
    {
      title: "The redirect URI is no longer on Microsoft's registration form",
      detail:
        "Composio's steps say to enter the redirect URI under Redirect URI on the New registration form. Microsoft's current quickstart has no such field: redirect URIs are added afterwards under Authentication > Redirect URI configuration > Add Redirect URI.",
      claimIds: ["c-composio-redirect-on-form", "c-ms-redirect", "c-ms-register"],
    },
    {
      title: "Composio's docs give two different callback URLs",
      detail:
        "Composio's Outlook page says to register https://backend.composio.dev/api/v1/auth-apps/add. Its white-labeling guide says https://backend.composio.dev/api/v3/toolkits/auth/callback and calls v1 a legacy default. Copy the value from your own auth config, register exactly that, and set oauth_redirect_uri to the same value.",
      claimIds: ["c-callback-disagree"],
    },
    {
      title: "Publisher verification is not available in national clouds",
      detail:
        "Apps registered in national cloud tenants cannot be publisher verified. If your customers are on a government cloud (Composio offers a gcc_high setting), plan on admin consent in every tenant.",
      claimIds: ["c-ms-pv-national", "c-composio-issuer"],
    },
  ],

  couldNotVerify: [
    "Whether Composio's managed Outlook app is publisher verified, and so whether customers' users can consent to it without their admin.",
    "Which account types Composio's managed Outlook app accepts (work accounts, personal accounts, or both).",
    "Whether personal Microsoft accounts face anything beyond the Unverified label when consenting to an unverified app.",
    "Whether Microsoft 365 GCC High counts as a national cloud for publisher verification; Microsoft's page says only 'national clouds'.",
    "How long Partner Center verification takes when a check needs extra review: the page gives 3–5 business days for most cases and no upper bound otherwise.",
    "Which callback URL the Composio dashboard shows today for a new Outlook auth config (v1 or v3). The docs disagree and the dashboard was not checked.",
  ],

  handsOn: { status: "not-run" },
} satisfies GuideInput;

export default guide;
