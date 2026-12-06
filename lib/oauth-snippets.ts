import type { OAuthInfo, UseCase } from "./guide-schema";
import type { SnippetStep, SnippetVariant } from "./snippets";

/**
 * The provider's own OAuth 2.0 authorization-code flow, written from a guide's `oauth` block:
 * send the user to approve, swap the code for tokens, refresh, make a first call.
 * Plain fetch / requests / curl, so it works with or without any integration platform.
 */

const CALLBACK = "https://your-app.com/oauth/callback";

function scopesFor(useCase: UseCase): string[] {
  return [...new Set(useCase.scopes.map((s) => s.name.trim()).filter((n) => /^[\w.:/-]+$/.test(n)))];
}

const q = (s: string) => JSON.stringify(s);

export function buildOAuthSnippets({
  appName,
  envPrefix,
  oauth,
  useCase,
}: {
  appName: string;
  envPrefix: string;
  oauth: OAuthInfo;
  useCase: UseCase;
}): SnippetStep[] {
  const ENV = envPrefix;
  const scopes = scopesFor(useCase).join(oauth.scopeSeparator === "comma" ? "," : " ");
  const pkce = oauth.pkce === "required" || oauth.pkce === "supported";
  const basic = oauth.clientAuth === "basic";
  const extras = Object.entries(oauth.extraAuthorizeParams);
  const hdrs = Object.entries(oauth.headers ?? {});
  const okField = oauth.okField;

  // ---------- 1. authorize ----------
  const tsAuthParams = [
    `  response_type: "code",`,
    `  client_id: process.env.${ENV}_CLIENT_ID!,`,
    `  redirect_uri: ${q(CALLBACK)},`,
    ...(scopes ? [`  ${/^\w+$/.test(oauth.scopeParam) ? oauth.scopeParam : q(oauth.scopeParam)}: ${q(scopes)},`] : []),
    `  state, // check it in your callback`,
    ...(pkce ? [`  code_challenge: challenge,`, `  code_challenge_method: "S256",`] : []),
    ...extras.map(([k, v]) => `  ${/^\w+$/.test(k) ? k : q(k)}: ${q(v)},`),
  ].join("\n");
  const pyAuthParams = [
    `    "response_type": "code",`,
    `    "client_id": os.environ["${ENV}_CLIENT_ID"],`,
    `    "redirect_uri": ${q(CALLBACK)},`,
    ...(scopes ? [`    ${q(oauth.scopeParam)}: ${q(scopes)},`] : []),
    `    "state": state,  # check it in your callback`,
    ...(pkce ? [`    "code_challenge": challenge,`, `    "code_challenge_method": "S256",`] : []),
    ...extras.map(([k, v]) => `    ${q(k)}: ${q(v)},`),
  ].join("\n");
  const curlAuthParams = [
    `response_type=code`,
    `client_id=$${ENV}_CLIENT_ID`,
    `redirect_uri=${encodeURIComponent(CALLBACK)}`,
    ...(scopes ? [`${oauth.scopeParam}=${encodeURIComponent(scopes)}`] : []),
    `state=$STATE`,
    ...(pkce ? [`code_challenge=$CHALLENGE`, `code_challenge_method=S256`] : []),
    ...extras.map(([k, v]) => `${k}=${encodeURIComponent(v)}`),
  ].join("&");

  const authorize: SnippetStep = {
    id: "oauth-authorize",
    title: `Send the user to ${appName} to approve your app`,
    text: `Your "Connect ${appName}" button redirects here. The redirect URI must be one you registered on the app, character for character.`,
    variants: [
      {
        id: "ts",
        label: "TypeScript",
        lang: "typescript",
        file: "oauth.ts",
        code: `import { ${pkce ? "createHash, " : ""}randomBytes } from "node:crypto";

const state = randomBytes(16).toString("hex"); // save in the user's session
${pkce ? `const verifier = randomBytes(32).toString("base64url"); // save it too (PKCE)
const challenge = createHash("sha256").update(verifier).digest("base64url");
` : ""}
const url = new URL(${q(oauth.authorizeUrl)});
url.search = new URLSearchParams({
${tsAuthParams}
}).toString();

// Redirect the browser to url.toString()`,
      },
      {
        id: "py",
        label: "Python",
        lang: "python",
        file: "oauth.py",
        code: `import os, secrets${pkce ? ", hashlib, base64" : ""}
from urllib.parse import urlencode

state = secrets.token_hex(16)  # save in the user's session
${pkce ? `verifier = secrets.token_urlsafe(48)  # save it too (PKCE)
challenge = base64.urlsafe_b64encode(hashlib.sha256(verifier.encode()).digest()).rstrip(b"=").decode()
` : ""}
url = ${q(oauth.authorizeUrl)} + "?" + urlencode({
${pyAuthParams}
})

# Redirect the browser to url`,
      },
      {
        id: "curl",
        label: "cURL",
        lang: "bash",
        code: `# There is no request to make here: open this URL in the user's browser.
STATE=$(openssl rand -hex 16)
echo "${oauth.authorizeUrl}?${curlAuthParams}"`,
      },
    ],
  };

  // ---------- 2. exchange ----------
  const bodyFields = (grant: "code" | "refresh") =>
    grant === "code"
      ? [...(oauth.tokenRequest === "query" ? [] : [`grant_type: "authorization_code"`]), `code`, `redirect_uri: ${q(CALLBACK)}`, ...(pkce ? [`code_verifier: verifier`] : [])]
      : [`grant_type: "refresh_token"`, `refresh_token: tokens.refresh_token`];
  const tsClient = basic ? [] : [`client_id: process.env.${ENV}_CLIENT_ID!`, `client_secret: process.env.${ENV}_CLIENT_SECRET!`];
  const tsRequest = (grant: "code" | "refresh") => {
    const fields = [...bodyFields(grant), ...tsClient];
    const headers = [
      `Accept: "application/json"`,
      ...(oauth.tokenRequest === "json" ? [`"Content-Type": "application/json"`] : oauth.tokenRequest === "form" ? [`"Content-Type": "application/x-www-form-urlencoded"`] : []),
      ...(basic ? [`Authorization: "Basic " + Buffer.from(\`\${process.env.${ENV}_CLIENT_ID}:\${process.env.${ENV}_CLIENT_SECRET}\`).toString("base64")`] : []),
      ...hdrs.map(([k, v]) => `${q(k)}: ${q(v)}`),
    ];
    if (oauth.tokenRequest === "query")
      return `const tokenUrl = new URL(${q(oauth.tokenUrl)});
tokenUrl.search = new URLSearchParams({
  ${fields.join(",\n  ")},
}).toString();
const res = await fetch(tokenUrl, { headers: { ${headers.join(", ")} } });`;
    const body =
      oauth.tokenRequest === "json"
        ? `JSON.stringify({\n    ${fields.join(",\n    ")},\n  })`
        : `new URLSearchParams({\n    ${fields.join(",\n    ")},\n  })`;
    return `const res = await fetch(${q(oauth.tokenUrl)}, {
  method: "POST",
  headers: {
    ${headers.join(",\n    ")},
  },
  body: ${body},
});`;
  };

  const pyFields = (grant: "code" | "refresh") => [
    ...(grant === "code"
      ? [...(oauth.tokenRequest === "query" ? [] : [`"grant_type": "authorization_code"`]), `"code": code`, `"redirect_uri": ${q(CALLBACK)}`, ...(pkce ? [`"code_verifier": verifier`] : [])]
      : [`"grant_type": "refresh_token"`, `"refresh_token": tokens["refresh_token"]`]),
    ...(basic ? [] : [`"client_id": os.environ["${ENV}_CLIENT_ID"]`, `"client_secret": os.environ["${ENV}_CLIENT_SECRET"]`]),
  ];
  const pyRequest = (grant: "code" | "refresh") => {
    const arg = oauth.tokenRequest === "json" ? "json" : oauth.tokenRequest === "query" ? "params" : "data";
    const method = oauth.tokenRequest === "query" ? "get" : "post";
    return `res = requests.${method}(
    ${q(oauth.tokenUrl)},
    ${arg}={
        ${pyFields(grant).join(",\n        ")},
    },
    headers={"Accept": "application/json"${hdrs.map(([k, v]) => `, ${q(k)}: ${q(v)}`).join("")}},${basic ? `\n    auth=(os.environ["${ENV}_CLIENT_ID"], os.environ["${ENV}_CLIENT_SECRET"]),` : ""}
    timeout=10,
)
res.raise_for_status()`;
  };

  const curlRequest = (grant: "code" | "refresh") => {
    const fields =
      grant === "code"
        ? [...(oauth.tokenRequest === "query" ? [] : [`grant_type=authorization_code`]), `code=$CODE`, `redirect_uri=${CALLBACK}`, ...(pkce ? [`code_verifier=$VERIFIER`] : [])]
        : [`grant_type=refresh_token`, `refresh_token=$REFRESH_TOKEN`];
    const client = basic ? [] : [`client_id=$${ENV}_CLIENT_ID`, `client_secret=$${ENV}_CLIENT_SECRET`];
    const all = [...fields, ...client];
    if (oauth.tokenRequest === "json") {
      const json = `{${all.map((f) => {
        const [k, ...v] = f.split("=");
        return `"${k}": "${v.join("=").replace(/^\$(\w+)$/, `'"$$$1"'`)}"`;
      }).join(", ")}}`;
      return `curl -s --fail-with-body -X POST ${q(oauth.tokenUrl)} \\
  -H "Accept: application/json" -H "Content-Type: application/json" \\${hdrs.map(([k, v]) => `\n  -H "${k}: ${v}" \\`).join("")}${basic ? `\n  -u "$${ENV}_CLIENT_ID:$${ENV}_CLIENT_SECRET" \\` : ""}
  -d '${json}'`;
    }
    const flag = "--data-urlencode";
    return `curl -s --fail-with-body ${oauth.tokenRequest === "query" ? "--get " : "-X POST "}${q(oauth.tokenUrl)} \\
  -H "Accept: application/json" \\${hdrs.map(([k, v]) => `\n  -H "${k}: ${v}" \\`).join("")}${basic ? `\n  -u "$${ENV}_CLIENT_ID:$${ENV}_CLIENT_SECRET" \\` : ""}
${all.map((f) => `  ${flag} "${f}"`).join(" \\\n")}`;
  };

  const exchange: SnippetStep = {
    id: "oauth-exchange",
    title: "Swap the code for tokens on your server",
    text: `${appName} sends the browser back to your callback with ?code=…&state=…. Check that state matches the one you saved, then exchange the code. Never do this in the browser: it needs your client secret.`,
    note: basic
      ? `${appName}'s token endpoint takes the client ID and secret as HTTP Basic auth.`
      : oauth.clientAuth === "unknown"
        ? "If the token endpoint rejects the request, send the client ID and secret with HTTP Basic auth instead."
        : undefined,
    variants: [
      {
        id: "ts",
        label: "TypeScript",
        lang: "typescript",
        code: `// In your callback route: code and state come from the query string.
${tsRequest("code")}
if (!res.ok) throw new Error(\`Token exchange failed: \${res.status} \${await res.text()}\`);
const tokens = await res.json();${okField ? `\nif (tokens.${okField} !== true) throw new Error(\`Token exchange failed: \${JSON.stringify(tokens)}\`); // HTTP 200 can still be an error` : ""} // access_token${oauth.refresh !== "no" ? ", refresh_token" : ""}, expires_in…
// Store the tokens encrypted, against your own user ID.`,
      },
      {
        id: "py",
        label: "Python",
        lang: "python",
        code: `# pip install requests. In your callback route: code and state come from the query string.
import requests

${pyRequest("code")}
tokens = res.json()${okField ? `\nif tokens.get(${q(okField)}) is not True:  # HTTP 200 can still be an error\n    raise RuntimeError(f"Token exchange failed: {tokens}")` : ""}  # access_token${oauth.refresh !== "no" ? ", refresh_token" : ""}, expires_in…
# Store the tokens encrypted, against your own user ID.`,
      },
      {
        id: "curl",
        label: "cURL",
        lang: "bash",
        code: `CODE="..."   # from the callback's ?code= parameter
${curlRequest("code")}${okField ? ` | jq -e '.${okField} == true'   # HTTP 200 can still be an error` : ""}`,
      },
    ],
  };

  const steps: SnippetStep[] = [authorize, exchange];

  // ---------- 3. refresh ----------
  if (oauth.refresh === "yes" || oauth.refresh === "optional") {
    steps.push({
      id: "oauth-refresh",
      title: "Refresh the access token before it expires",
      text:
        oauth.refresh === "optional"
          ? `${appName} issues refresh tokens only when the app or request asks for them; see the notes below.`
          : "Use the refresh token when the access token is close to expiring, and store the new tokens you get back.",
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          code: `${tsRequest("refresh")}
const refreshed = await res.json(); // keep a new refresh_token if one is returned`,
        },
        { id: "py", label: "Python", lang: "python", code: `${pyRequest("refresh")}\nrefreshed = res.json()  # keep a new refresh_token if one is returned` },
        { id: "curl", label: "cURL", lang: "bash", code: `REFRESH_TOKEN="..."\n${curlRequest("refresh")}` },
      ],
    });
  }

  // ---------- 4. first call ----------
  if (oauth.firstCall) {
    const fc = oauth.firstCall;
    steps.push({
      id: "oauth-first-call",
      title: "Make a first API call",
      text: `A cheap read-only call that proves the token works: it returns ${fc.what}.`,
      variants: [
        {
          id: "ts",
          label: "TypeScript",
          lang: "typescript",
          code: `const me = await fetch(${q(fc.url)}, {${fc.method === "POST" ? `\n  method: "POST",` : ""}
  headers: { Authorization: \`Bearer \${tokens.access_token}\`${hdrs.map(([k, v]) => `, ${q(k)}: ${q(v)}`).join("")} },
});
console.log(await me.json());`,
        },
        {
          id: "py",
          label: "Python",
          lang: "python",
          code: `me = requests.${fc.method.toLowerCase()}(
    ${q(fc.url)},
    headers={"Authorization": f"Bearer {tokens['access_token']}"${hdrs.map(([k, v]) => `, ${q(k)}: ${q(v)}`).join("")}},
    timeout=10,
)
print(me.json())`,
        },
        {
          id: "curl",
          label: "cURL",
          lang: "bash",
          code: `curl -s --fail-with-body${fc.method === "POST" ? " -X POST" : ""} ${q(fc.url)} \\
  -H "Authorization: Bearer $ACCESS_TOKEN"${hdrs.map(([k, v]) => ` \\\n  -H "${k}: ${v}"`).join("")}`,
        },
      ],
    });
  }

  return steps;
}

export type { SnippetVariant };
