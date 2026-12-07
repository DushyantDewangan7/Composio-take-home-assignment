import type { Action, Risk, Snapshot } from "./types";

/**
 * The safety rules, enforced in code. The model's prompt repeats them, but nothing here trusts the model.
 * A click is never automatic; final, irreversible or legal clicks are always the person's.
 */

/** Whole words that mark a click as final: create, submit, publish, pay, agree... */
export const BLOCKED_CLICK_WORDS = [
  "create",
  "register",
  "submit",
  "publish",
  "deploy",
  "delete",
  "remove",
  "revoke",
  "agree",
  "accept",
  "consent",
  "pay",
  "purchase",
  "buy",
  "subscribe",
  "upgrade",
  "verify",
  "confirm",
  "install",
  "authorize",
  "allow",
];
const TERMS_WORDS = ["terms", "policy", "policies", "agree", "accept", "consent", "acknowledge", "conditions"];

const hasWord = (text: string, words: string[]) => {
  const t = text.toLowerCase();
  return words.some((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(t));
};

const SECRET_CLICK = /\b(secret|token|api[- ]?key|private[- ]?key|password)s?\b/i;

export function classifyAction(a: Action, snap: Snapshot, opts: { providerOrigin: string; autoFill: boolean }): { risk: Risk; reason: string } {
  if (snap.origin !== opts.providerOrigin) return { risk: "blocked", reason: `this page is on ${snap.origin}, not the provider's console` };
  const el = snap.elements.find((e) => e.id === a.id);
  if (!el) return { risk: "blocked", reason: "element not on the page" };
  if (el.secret || el.type === "password") return { risk: "blocked", reason: "passwords and secrets are yours to handle" };
  if (el.disabled) return { risk: "blocked", reason: "that control is disabled" };
  const words = `${el.label} ${el.nearText} ${el.value}`;

  if (a.kind === "click") {
    // A secret shown after this click would sit in the page text the model reads: the person does it.
    if (SECRET_CLICK.test(`${el.label} ${el.nearText}`)) return { risk: "blocked", reason: "client secrets and tokens are yours to handle: click it yourself and copy it straight to where it goes" };
    if (hasWord(words, BLOCKED_CLICK_WORDS)) return { risk: "blocked", reason: `"${(el.label || el.nearText).trim()}" is a final step: please click it yourself` };
    return { risk: "confirm", reason: "clicks always need your OK" };
  }
  if (a.kind === "check" && (el.type === "checkbox" || el.role === "checkbox") && hasWord(`${el.label} ${el.nearText}`, TERMS_WORDS))
    return { risk: "blocked", reason: "agreeing to terms is yours to do" };
  return opts.autoFill ? { risk: "auto", reason: "fill in the provider's form" } : { risk: "confirm", reason: "you asked to approve each change" };
}

export function detectHandover(snap: Snapshot): { reason: string } | null {
  const s = snap.signals;
  if (s.captcha) return { reason: "Solve the CAPTCHA on the page, then I'll carry on." };
  if (s.otp) return { reason: "Enter the one-time code (2FA) yourself, then I'll carry on." };
  if (s.payment) return { reason: "This page asks for payment details: that's for you to do." };
  if (s.password || s.signIn) return { reason: "Sign in to continue. I never type passwords; I'll carry on once you're in." };
  return null;
}
