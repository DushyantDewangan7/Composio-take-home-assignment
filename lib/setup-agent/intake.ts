import type { Guide } from "../guide-schema";
import { pickUseCase } from "./plan";
import type { IntakeField, Profile } from "./types";

export const COMPOSIO_CALLBACK = "https://backend.composio.dev/api/v3/toolkits/auth/callback";

/** What the agent asks before it touches the console: the basics, plus anything this provider's guide says it asks for. */
export function intakeFields(guide: Guide | null, ucId?: string): IntakeField[] {
  const uc = guide ? pickUseCase(guide, ucId) : null;
  const scopeNames = uc?.scopes.map((s) => s.name) ?? [];
  const fields: IntakeField[] = [
    { key: "appName", label: "App name", hint: "What your users see on the consent screen.", kind: "text", required: true },
    { key: "company", label: "Company or developer name", hint: "Shown as the app's publisher.", kind: "text", required: true },
    { key: "website", label: "Website / homepage URL", hint: "https://…", kind: "url", required: true },
    { key: "description", label: "Short description", hint: "One or two sentences on what your agent does with the access.", kind: "text", required: true },
    { key: "privacyPolicyUrl", label: "Privacy policy URL", hint: "A public page. Most providers require it before review.", kind: "url", required: true },
    { key: "termsUrl", label: "Terms of service URL", hint: "A public page.", kind: "url", required: true },
    {
      key: "redirectUris",
      label: "OAuth callback / redirect URI(s)",
      hint: `Where the provider sends users back. Using Composio? It is usually ${COMPOSIO_CALLBACK}: copy the exact value from your auth config.`,
      kind: "list",
      required: true,
    },
    { key: "supportEmail", label: "Support / contact email", hint: "Shown to users and used by reviewers.", kind: "email", required: true },
    { key: "logoUrl", label: "Logo URL (optional)", hint: "A square PNG. Some consoles need you to upload the file yourself.", kind: "url", required: false },
    {
      key: "scopes",
      label: "Scopes",
      hint: scopeNames.length ? `This path asks for: ${scopeNames.join(", ")}` : "The permissions your agent needs, as the provider names them.",
      kind: "list",
      required: true,
    },
  ];
  if (guide) {
    const text = JSON.stringify([guide.steps, guide.guidance]).toLowerCase();
    if (text.includes("data deletion"))
      fields.push({ key: "dataDeletionUrl", label: "Data deletion URL", hint: "A page (or callback) explaining how users delete their data.", kind: "url", required: true });
    if (text.includes("authorized domain"))
      fields.push({ key: "authorizedDomains", label: "Authorized domains", hint: "The domains of your website, policy pages and redirect URIs.", kind: "list", required: true });
    if (text.includes("bot token") && text.includes("user token")) {
      fields.push({ key: "botScopes", label: "Bot token scopes", hint: "Scopes the app's bot uses.", kind: "list", required: false });
      fields.push({ key: "userScopes", label: "User token scopes", hint: "Scopes used on behalf of the signed-in user.", kind: "list", required: false });
    }
  }
  return fields;
}

const empty = (v: Profile[string] | undefined) => (Array.isArray(v) ? v.filter((x) => x.trim()).length === 0 : !v?.trim());

export function missingFields(fields: IntakeField[], p: Profile): IntakeField[] {
  return fields.filter((f) => f.required && empty(p[f.key]));
}
