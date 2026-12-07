import type { OAuthInfo } from "../guide-schema";
import type { Snapshot } from "./types";

/** The provider's authorize URL for the new app, to prove the client and redirect URI are accepted. Never consented to. */
export function buildAuthorizeUrl(o: OAuthInfo, clientId: string, redirectUri: string, scopes: string[]): string {
  const u = new URL(o.authorizeUrl);
  u.searchParams.set("response_type", "code");
  u.searchParams.set("client_id", clientId);
  u.searchParams.set("redirect_uri", redirectUri);
  if (scopes.length) u.searchParams.set(o.scopeParam, scopes.join(o.scopeSeparator === "comma" ? "," : " "));
  for (const [k, v] of Object.entries(o.extraAuthorizeParams)) u.searchParams.set(k, v);
  u.searchParams.set("state", "setup-agent-check");
  // URLSearchParams writes spaces as "+"; most providers read %20 more reliably.
  return u.toString().replace(/\+/g, "%20");
}

const FAIL_RE =
  /invalid_client|invalid client|client[^.]{0,40}not (be )?found|unknown client|redirect_uri|redirect uri[^.]{0,60}(mismatch|not (registered|allowed|match|valid))|redirect[^.]{0,30}mismatch|invalid_scope|invalid scope|invalid_request/i;
/** The worker closes the check tab after a pass or a fail, so nobody approves the app by accident. */
const CLOSED = "I closed that tab without approving anything.";
const CONSENT_RE = /\b(allow|authorize|authorise|continue|accept|approve|grant)\b/i;

export function classifyAuthorizeResult(snap: Snapshot): { result: "pass" | "fail" | "unclear"; reason: string } {
  const text = `${snap.title} ${snap.headings.join(" ")} ${snap.text}`;
  const m = FAIL_RE.exec(text);
  if (m) {
    const at = Math.max(0, m.index - 80);
    return { result: "fail", reason: `The provider rejected the request: "…${text.slice(at, m.index + 160).trim()}…" ${CLOSED}` };
  }
  // Consent first: a signed-in person's consent page can still carry sign-in links or wording.
  if (snap.elements.some((e) => (e.tag === "button" || e.role === "button" || e.type === "submit") && CONSENT_RE.test(e.label)))
    return { result: "pass", reason: `The provider showed its consent screen for your app, so the client ID and redirect URI were accepted. ${CLOSED}` };
  if (snap.signals.signIn || snap.signals.password)
    return { result: "pass", reason: `The provider showed its sign-in screen for your app, so the client ID and redirect URI were accepted. ${CLOSED}` };
  return { result: "unclear", reason: "No error and no consent screen yet. Look at the tab: an error names the problem; a consent screen means it works." };
}
