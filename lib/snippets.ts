import type { UseCase } from "./guide-schema";
import type { CodeLang } from "./highlight";

/**
 * Docs-style code for connecting a toolkit through Composio with your OWN OAuth app.
 * Every call below was checked against Composio's docs on 6 Dec 2026
 * (@composio/core 0.33.0, composio 0.35.1 for Python, REST v3.1):
 *   docs/authentication/programmatic-auth-configs, controlling-scopes,
 *   white-labeling-authentication, manually-authenticating, sessions/executing-tools,
 *   and the toolkit pages for the first-tool slugs.
 * The snippets type-check against those SDK versions; they were not run against a live project.
 */

export interface SnippetVariant {
  id: "ts" | "py" | "curl";
  label: string;
  lang: CodeLang;
  file?: string;
  code: string;
}
export interface SnippetStep {
  id: string;
  title: string;
  text: string;
  variants: SnippetVariant[];
  source?: string;
  sourceLabel?: string;
  note?: string;
}

const DOCS = "https://docs.composio.dev";
/** The callback Composio's general guides tell you to register. Some toolkit pages still print the v1 path. */
export const COMPOSIO_CALLBACK = "https://backend.composio.dev/api/v3/toolkits/auth/callback";

/** A read-only first tool per library toolkit; slug and inputs taken from its Composio toolkit page. */
const FIRST_TOOL: Record<string, { slug: string; args: Record<string, string | number>; what: string }> = {
  github: { slug: "GITHUB_GET_THE_AUTHENTICATED_USER", args: {}, what: "the connected user's GitHub profile" },
  gmail: { slug: "GMAIL_GET_PROFILE", args: { user_id: "me" }, what: "the mailbox address and message counts" },
  slack: { slug: "SLACK_LIST_ALL_CHANNELS", args: { limit: 20 }, what: "the channels the user can see" },
  notion: { slug: "NOTION_SEARCH_NOTION_PAGE", args: { fetch_type: "pages", page_size: 5 }, what: "the pages the user shared with your app" },
  hubspot: { slug: "HUBSPOT_GET_ACCOUNT_INFO", args: {}, what: "the HubSpot account ID, time zone and currency" },
  metaads: { slug: "METAADS_GET_AD_ACCOUNTS", args: { limit: 5, fields: "id,name,currency" }, what: "the ad accounts the user can reach" },
};

/** Only real OAuth scope strings go into code; descriptive capabilities (Notion) stay in the dashboard. */
function oauthScopes(useCase: UseCase): string[] {
  return [...new Set(useCase.scopes.map((s) => s.name.trim()).filter((n) => /^[\w.:/-]+$/.test(n)))];
}

const lit = (v: string | number) => (typeof v === "number" ? String(v) : JSON.stringify(v));
const tsObject = (o: Record<string, string | number>) =>
  Object.keys(o).length ? `{ ${Object.entries(o).map(([k, v]) => `${k}: ${lit(v)}`).join(", ")} }` : "{}";
const pyDict = (o: Record<string, string | number>) =>
  Object.keys(o).length ? `{${Object.entries(o).map(([k, v]) => `"${k}": ${lit(v)}`).join(", ")}}` : "{}";

export function hasFirstTool(toolkit: string) {
  return Boolean(FIRST_TOOL[toolkit.toLowerCase()]);
}

export function buildSnippets({ appName, toolkit, useCase }: { appName: string; toolkit: string; useCase: UseCase }): SnippetStep[] {
  const slug = toolkit.toLowerCase();
  const ENV = slug.toUpperCase().replace(/[^A-Z0-9]+/g, "_");
  const scopes = oauthScopes(useCase).join(",");
  const tool = FIRST_TOOL[slug];
  const toolSlug = tool?.slug ?? `${ENV}_TOOL_SLUG`;
  const toolArgs = tool?.args ?? {};
  const userId = "user-123";

  const scopeTs = scopes ? `\n    // Only what this path needs. Leave out to use the toolkit's defaults.\n    scopes: ${JSON.stringify(scopes)},` : "";
  const scopePy = scopes ? `\n            # Only what this path needs. Leave out to use the toolkit's defaults.\n            "scopes": ${JSON.stringify(scopes)},` : "";
  const scopeCurl = scopes ? `,\n        "scopes": ${JSON.stringify(scopes)}` : "";

  return [
    {
      id: "setup",
      title: "Install the SDK and set your keys",
      text: `Run this on your server only: the Composio key and the ${appName} client secret never go to a browser or a model. The later steps continue in the same file.`,
      source: `${DOCS}/docs/quickstart`,
      sourceLabel: "Quickstart",
      note: "TypeScript: the SDK is ESM-only and needs Node.js 22.22.3 or newer.",
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          file: "connect.ts",
          code: `// npm install @composio/core
import { Composio } from "@composio/core";

// Reads COMPOSIO_API_KEY from the environment when apiKey is left out.
const composio = new Composio({ apiKey: process.env.COMPOSIO_API_KEY });`,
        },
        {
          id: "py",
          label: "Python",
          lang: "python",
          file: "connect.py",
          code: `# pip install composio
import os
from typing import cast

from composio import Composio
from composio.client.types import auth_config_create_params as auth_types

composio = Composio()  # reads COMPOSIO_API_KEY from the environment`,
        },
        {
          id: "curl",
          label: "cURL",
          lang: "bash",
          file: "connect.sh",
          code: `# Needs curl 7.76 or newer and jq.
export COMPOSIO_API_KEY="..."        # Composio project API key, sent as x-api-key
export ${ENV}_CLIENT_ID="..."        # from your own ${appName} OAuth app
export ${ENV}_CLIENT_SECRET="..."
COMPOSIO_BASE="https://backend.composio.dev/api/v3.1"`,
        },
      ],
    },
    {
      id: "auth-config",
      title: `Create an auth config that uses your ${appName} app`,
      text: `This tells Composio to send users through your OAuth app instead of its managed one. Register the redirect URI below with ${appName} first: the two must match character for character.`,
      source: `${DOCS}/docs/authentication/programmatic-auth-configs`,
      sourceLabel: "Programmatic auth configs",
      note:
        slug === "slack"
          ? "Slack has bot and user scopes. Composio's credentials accept both scopes and user_scopes, and its Slack toolkit acts as the user: check Composio's Slack page for which your tools need."
          : "Save the returned ac_… ID. Changing scopes later only affects new connections.",
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          code: `// Must equal the redirect URI registered in your ${appName} app.
const REDIRECT_URI = "${COMPOSIO_CALLBACK}";

const authConfig = await composio.authConfigs.create("${slug}", {
  type: "use_custom_auth",
  authScheme: "OAUTH2",
  name: "${appName} (our OAuth app)",
  credentials: {
    client_id: process.env.${ENV}_CLIENT_ID!,
    client_secret: process.env.${ENV}_CLIENT_SECRET!,
    oauth_redirect_uri: REDIRECT_URI,${scopeTs}
  },
});

console.log(authConfig.id); // ac_..., save it as ${ENV}_AUTH_CONFIG_ID`,
        },
        {
          id: "py",
          label: "Python",
          lang: "python",
          code: `# Must equal the redirect URI registered in your ${appName} app.
REDIRECT_URI = "${COMPOSIO_CALLBACK}"

auth_config = composio.auth_configs.create(
    toolkit="${slug}",
    options={
        "type": "use_custom_auth",
        "auth_scheme": "OAUTH2",
        "name": "${appName} (our OAuth app)",
        # The generated credentials type omits OAuth client fields the API accepts.
        "credentials": cast(auth_types.AuthConfigUnionMember1Credentials, {
            "client_id": os.environ["${ENV}_CLIENT_ID"],
            "client_secret": os.environ["${ENV}_CLIENT_SECRET"],
            "oauth_redirect_uri": REDIRECT_URI,${scopePy}
        }),
    },
)

print(auth_config.id)  # ac_..., save it as ${ENV}_AUTH_CONFIG_ID`,
        },
        {
          id: "curl",
          label: "cURL",
          lang: "bash",
          code: `# Must equal the redirect URI registered in your ${appName} app.
# (If a secret contains quotes, build the body with jq -n --arg instead.)
REDIRECT_URI="${COMPOSIO_CALLBACK}"

${ENV}_AUTH_CONFIG_ID=$(curl -s --fail-with-body -X POST "$COMPOSIO_BASE/auth_configs" \\
  -H "x-api-key: $COMPOSIO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "toolkit": {"slug": "${slug}"},
    "auth_config": {
      "type": "use_custom_auth",
      "authScheme": "OAUTH2",
      "name": "${appName} (our OAuth app)",
      "credentials": {
        "client_id": "'"$${ENV}_CLIENT_ID"'",
        "client_secret": "'"$${ENV}_CLIENT_SECRET"'",
        "oauth_redirect_uri": "'"$REDIRECT_URI"'"${scopeCurl}
      }
    }
  }' | jq -r '.auth_config.id')

echo "$${ENV}_AUTH_CONFIG_ID"   # ac_...`,
        },
      ],
    },
    {
      id: "connect",
      title: "Send a user to connect",
      text: `Composio returns a hosted Connect Link. The user approves your app on ${appName}'s consent screen, then lands back on your callback URL.`,
      source: `${DOCS}/docs/authentication/white-labeling-authentication`,
      sourceLabel: "White-labeling authentication",
      note: "The callback's query parameters are hints, not proof. Confirm the connection on your server (next step).",
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          code: `const request = await composio.connectedAccounts.link(
  "${userId}", // your own user ID, taken from your session
  authConfig.id,
  { callbackUrl: "https://your-app.com/connections/callback" },
);

// Store request.id against the user before redirecting.
console.log(request.id);          // ca_...
console.log(request.redirectUrl); // send the browser here`,
        },
        {
          id: "py",
          label: "Python",
          lang: "python",
          code: `request = composio.connected_accounts.link(
    user_id="${userId}",  # your own user ID, taken from your session
    auth_config_id=auth_config.id,
    callback_url="https://your-app.com/connections/callback",
)

# Store request.id against the user before redirecting.
print(request.id)            # ca_...
print(request.redirect_url)  # send the browser here`,
        },
        {
          id: "curl",
          label: "cURL",
          lang: "bash",
          code: `LINK=$(curl -s --fail-with-body -X POST "$COMPOSIO_BASE/connected_accounts/link" \\
  -H "x-api-key: $COMPOSIO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "auth_config_id": "'"$${ENV}_AUTH_CONFIG_ID"'",
    "user_id": "${userId}",
    "callback_url": "https://your-app.com/connections/callback"
  }')

CONNECTED_ACCOUNT_ID=$(echo "$LINK" | jq -r .connected_account_id)   # ca_..., store it
echo "$LINK" | jq -r .redirect_url                                 # send the browser here`,
        },
      ],
    },
    {
      id: "wait",
      title: "Confirm the connection is active",
      text: "Wait for ACTIVE before you run tools. A user who closes the consent screen leaves the account INITIATED until it expires.",
      source: `${DOCS}/docs/authentication/manually-authenticating`,
      sourceLabel: "Manually authenticating users",
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          code: `// Polls until ACTIVE; throws on FAILED, EXPIRED or REVOKED, or after 120 s.
const account = await composio.connectedAccounts.waitForConnection(request.id, 120_000);
console.log(account.status); // "ACTIVE"`,
        },
        {
          id: "py",
          label: "Python",
          lang: "python",
          code: `# Polls until ACTIVE; raises on timeout or if the account fails, expires or is revoked.
account = composio.connected_accounts.wait_for_connection(request.id, timeout=120)
print(account.status)  # "ACTIVE"`,
        },
        {
          id: "curl",
          label: "cURL",
          lang: "bash",
          code: `# REST has no blocking wait: poll every 2 s, for up to 2 minutes.
for _ in $(seq 60); do
  STATUS=$(curl -s --fail-with-body "$COMPOSIO_BASE/connected_accounts/$CONNECTED_ACCOUNT_ID" \\
    -H "x-api-key: $COMPOSIO_API_KEY" | jq -r .status)
  case "$STATUS" in
    ACTIVE) echo "ACTIVE"; break ;;
    FAILED|EXPIRED|INACTIVE|REVOKED) echo "Connection ended: $STATUS" >&2; exit 1 ;;
  esac
  sleep 2
done`,
        },
      ],
    },
    {
      id: "run",
      title: "Run a first tool for that user",
      text: tool
        ? `A session scopes tools to one user and your auth config. ${toolSlug} is read-only and returns ${tool.what}.`
        : `A session scopes tools to one user and your auth config. Replace ${toolSlug} with a read-only tool from Composio's ${appName} toolkit page.`,
      source: tool ? `${DOCS}/toolkits/${slug}` : `${DOCS}/docs/sessions/executing-tools`,
      sourceLabel: tool ? `${appName} toolkit` : "Executing tools",
      note: "Check resultType (result_type in Python and REST), not a top-level successful field: a call can be completed, failed or blocked.",
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          code: `const session = await composio.create("${userId}", {
  authConfigs: { ${/^[a-z_$][\w$]*$/i.test(slug) ? slug : JSON.stringify(slug)}: authConfig.id },
});

const result = await session.execute("${toolSlug}", ${tsObject(toolArgs)});
if (result.resultType !== "completed") throw new Error(result.error ?? "Tool call failed");
console.log(result.data);`,
        },
        {
          id: "py",
          label: "Python",
          lang: "python",
          code: `session = composio.create(
    user_id="${userId}",
    auth_configs={"${slug}": auth_config.id},
)

result = session.execute("${toolSlug}", arguments=${pyDict(toolArgs)})
if result.result_type != "completed":
    raise RuntimeError(result.error or "Tool call failed")
print(result.data)`,
        },
        {
          id: "curl",
          label: "cURL",
          lang: "bash",
          code: `SESSION_ID=$(curl -s --fail-with-body -X POST "$COMPOSIO_BASE/tool_router/session" \\
  -H "x-api-key: $COMPOSIO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"user_id": "${userId}", "auth_configs": {"${slug}": "'"$${ENV}_AUTH_CONFIG_ID"'"}}' \\
  | jq -r .session_id)

curl -s --fail-with-body -X POST "$COMPOSIO_BASE/tool_router/session/$SESSION_ID/execute" \\
  -H "x-api-key: $COMPOSIO_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"tool_slug": "${toolSlug}", "arguments": ${JSON.stringify(toolArgs)}}' \\
  | jq '{result_type, data, error}'`,
        },
      ],
    },
  ];
}
