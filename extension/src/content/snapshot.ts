import type { ElementInfo, Snapshot } from "../../../lib/setup-agent/types";

/**
 * A compact, redacted picture of the page for the model: what it says and every control on it.
 * Secret values never leave this function: passwords, client secrets, tokens and codes become "[redacted]".
 */

const CONTROLS = [
  "input:not([type=hidden])",
  "textarea",
  "select",
  "button",
  "[contenteditable=true]",
  "[role=button]",
  "[role=checkbox]",
  "[role=radio]",
  "[role=switch]",
  "[role=combobox]",
  "[role=tab]",
  "a[href][aria-haspopup]",
].join(",");

const SECRET_RE = /secret|token|api[-_ ]?key|password|passcode|passphrase|\botp\b|one[- ]time|private[-_ ]?key/i;
const OTP_RE = /two[- ]factor|\b2fa\b|one[- ]time (pass)?code|verification code|authentication code|security code/i;
const SIGNIN_PATH_RE = /\/(login|log-in|signin|sign-in|sign_in|session|auth\/login)(\/|$|\?)/i;
const SIGNIN_HEAD_RE = /^(sign in|log in|login|sign into|welcome back)/i;
const CAPTCHA_RE = /recaptcha|hcaptcha|turnstile|captcha|arkoselabs|funcaptcha/i;

const clean = (s: string | null | undefined, max = 200) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

function hidden(el: Element): boolean {
  if (el.closest("[hidden],[aria-hidden=true],[inert]")) return true;
  const win = el.ownerDocument.defaultView;
  for (let n: Element | null = el; n; n = n.parentElement) {
    const st = win?.getComputedStyle(n);
    if (st && (st.display === "none" || st.visibility === "hidden")) return true;
  }
  return false;
}

function labelOf(el: Element): string {
  const doc = el.ownerDocument;
  const id = el.getAttribute("id");
  if (id) {
    const l = doc.querySelector(`label[for="${CSS.escape(id)}"]`);
    if (l?.textContent?.trim()) return clean(l.textContent);
  }
  const wrap = el.closest("label");
  if (wrap && wrap.textContent?.trim()) return clean(wrap.textContent);
  const aria = el.getAttribute("aria-label");
  if (aria?.trim()) return clean(aria);
  const by = el.getAttribute("aria-labelledby");
  if (by) {
    const t = by
      .split(/\s+/)
      .map((i) => doc.getElementById(i)?.textContent ?? "")
      .join(" ");
    if (t.trim()) return clean(t);
  }
  const tag = el.tagName.toLowerCase();
  if (tag === "button" || el.getAttribute("role") === "button" || el.getAttribute("role") === "tab") return clean(el.textContent);
  const ph = el.getAttribute("placeholder");
  if (ph?.trim()) return clean(ph);
  return clean(el.getAttribute("title"));
}

/**
 * Text just before the element: its nearest earlier sibling with text, else its parent's text. Consoles often wrap
 * an input in empty boxes with the label one level up (Asana's "App name"), so climb a few levels looking.
 */
function nearTextOf(el: Element): string {
  let node: Element = el;
  for (let depth = 0; depth < 4; depth++) {
    let prev = node.previousElementSibling;
    while (prev && !prev.textContent?.trim()) prev = prev.previousElementSibling;
    if (prev) return clean(prev.textContent, 120);
    const parent = node.parentElement;
    if (!parent || parent === el.ownerDocument.body) break;
    if (parent.textContent?.trim()) return clean(parent.textContent, 120);
    node = parent;
  }
  return "";
}

/** Ids stay stable while the page lives; numbering continues after the highest id already on the page. */
function idCounter(doc: Document): () => string {
  let n = 0;
  for (const el of Array.from(doc.querySelectorAll("[data-sa-id]"))) n = Math.max(n, Number(el.getAttribute("data-sa-id")!.slice(1)) || 0);
  return () => `e${++n}`;
}

/** The element's role; inputs that suggest options as you type count as comboboxes (you pick from their list). */
function roleOf(el: Element): string {
  const role = el.getAttribute("role");
  if (role) return role;
  const auto = (el.getAttribute("aria-autocomplete") ?? "").toLowerCase();
  return auto === "list" || auto === "both" || (el.tagName.toLowerCase() === "input" && el.hasAttribute("list")) ? "combobox" : "";
}

export function takeSnapshot(doc: Document, maxChars = 12000): Snapshot {
  const url = doc.location?.href ?? "";
  let origin = "";
  try {
    origin = new URL(url).origin;
  } catch {
    /* about:blank in tests */
  }
  const elements: ElementInfo[] = [];
  const nextId = idCounter(doc);
  let password = false;
  let otp = false;
  let payment = false;

  for (const el of Array.from(doc.querySelectorAll(CONTROLS))) {
    if (hidden(el)) continue;
    let id = el.getAttribute("data-sa-id");
    if (!id) {
      id = nextId();
      el.setAttribute("data-sa-id", id);
    }
    const tag = el.tagName.toLowerCase();
    const type = (el.getAttribute("type") ?? (tag === "select" ? "select" : tag === "textarea" ? "textarea" : "")).toLowerCase();
    const label = labelOf(el);
    const keyText = `${label} ${el.getAttribute("name") ?? ""} ${el.getAttribute("id") ?? ""} ${el.getAttribute("autocomplete") ?? ""}`;
    const isPassword = type === "password";
    const secret = isPassword || (tag !== "button" && SECRET_RE.test(keyText));
    if (isPassword) password = true;
    if (/one-time-code/.test(el.getAttribute("autocomplete") ?? "") || OTP_RE.test(label)) otp = true;
    if (/cc-number|cc-csc/.test(el.getAttribute("autocomplete") ?? "") || /card number|cvc|cvv/i.test(label)) payment = true;

    let value = "";
    if (tag === "select") value = clean((el as HTMLSelectElement).selectedOptions?.[0]?.textContent);
    else if (type === "checkbox" || type === "radio") value = (el as HTMLInputElement).checked ? "checked" : "";
    else if (tag === "input" || tag === "textarea") value = (el as HTMLInputElement).value ?? "";
    else if (el.getAttribute("contenteditable") === "true") value = clean(el.textContent, 500);
    else if (el.getAttribute("aria-checked")) value = el.getAttribute("aria-checked") === "true" ? "checked" : "";

    elements.push({
      id,
      tag,
      type,
      role: roleOf(el),
      label,
      nearText: label ? "" : nearTextOf(el),
      required: el.hasAttribute("required") || el.getAttribute("aria-required") === "true",
      value: secret ? "[redacted]" : value.slice(0, 500),
      options: tag === "select" ? Array.from((el as HTMLSelectElement).options).map((o) => clean(o.textContent, 120)).slice(0, 60) : [],
      secret,
      disabled: (el as HTMLInputElement).disabled === true || el.getAttribute("aria-disabled") === "true",
    });
  }

  const frames = Array.from(doc.querySelectorAll("iframe"))
    .map((f) => f.getAttribute("src") ?? "")
    .filter(Boolean);
  const captcha =
    frames.some((s) => CAPTCHA_RE.test(s)) || Boolean(doc.querySelector(".g-recaptcha,.h-captcha,.cf-turnstile,[data-sitekey]"));
  const headings = Array.from(doc.querySelectorAll("h1,h2,h3,[role=heading]"))
    .map((h) => clean(h.textContent))
    .filter(Boolean)
    .slice(0, 40);
  const main = doc.querySelector("main,[role=main]") ?? doc.body;
  const fullText = clean(main?.textContent, 100000);
  if (OTP_RE.test(headings.join(" "))) otp = true;
  let path = "";
  try {
    path = new URL(url).pathname;
  } catch {
    /* ignore */
  }
  const signIn = SIGNIN_PATH_RE.test(path) || SIGNIN_HEAD_RE.test(headings[0] ?? "");

  const snap: Snapshot = {
    url: url.slice(0, 2000),
    origin,
    title: clean(doc.title, 300),
    headings,
    text: "",
    elements,
    frames: frames.map((f) => {
      try {
        return new URL(f, url || "https://x").origin;
      } catch {
        return "";
      }
    }).filter(Boolean).slice(0, 20),
    signals: { password, captcha, otp, payment, signIn },
  };
  return fitToSize(snap, fullText, maxChars);
}

/** Fill the remaining budget with page text; if controls alone are too big, trim them. */
function fitToSize(snap: Snapshot, fullText: string, maxChars: number): Snapshot {
  const size = () => JSON.stringify(snap).length;
  if (size() > maxChars) {
    for (const e of snap.elements) {
      e.nearText = e.nearText.slice(0, 40);
      e.options = e.options.slice(0, 15);
      e.value = e.value.slice(0, 200);
    }
    while (size() > maxChars && snap.elements.length) snap.elements.pop();
  }
  snap.text = fullText.slice(0, Math.max(0, maxChars - size() - 20));
  while (size() > maxChars) snap.text = snap.text.slice(0, -200);
  return snap;
}
