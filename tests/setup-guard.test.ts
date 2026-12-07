import { describe, expect, it } from "vitest";
import { classifyAction, detectHandover } from "../lib/setup-agent/guard";
import type { Action, ElementInfo, Snapshot } from "../lib/setup-agent/types";

const el = (id: string, over: Partial<ElementInfo> = {}): ElementInfo => ({
  id,
  tag: "input",
  type: "text",
  role: "",
  label: "",
  nearText: "",
  required: false,
  value: "",
  options: [],
  secret: false,
  disabled: false,
  ...over,
});
const snap = (elements: ElementInfo[], over: Partial<Snapshot> = {}): Snapshot => ({
  url: "https://github.com/settings/applications/new",
  origin: "https://github.com",
  title: "New OAuth app",
  headings: [],
  text: "",
  elements,
  frames: [],
  signals: { password: false, captcha: false, otp: false, payment: false, signIn: false },
  ...over,
});
const opts = { providerOrigin: "https://github.com", autoFill: true };
const act = (kind: Action["kind"], id: string, value?: string): Action => ({ kind, id, value, reason: "test" });

describe("classifyAction", () => {
  it("auto-fills a normal field only in auto-fill mode", () => {
    const s = snap([el("e1", { label: "Application name" })]);
    expect(classifyAction(act("fill", "e1", "Acme"), s, opts).risk).toBe("auto");
    expect(classifyAction(act("fill", "e1", "Acme"), s, { ...opts, autoFill: false }).risk).toBe("confirm");
  });

  it("blocks anything on a password or secret field", () => {
    const s = snap([el("e1", { type: "password", label: "Password" }), el("e2", { secret: true, label: "Client secret" })]);
    expect(classifyAction(act("fill", "e1", "x"), s, opts).risk).toBe("blocked");
    expect(classifyAction(act("click", "e2"), s, opts).risk).toBe("blocked");
  });

  it.each(["Create", "Register application", "Submit for review", "Publish", "Delete app", "I agree", "Accept", "Pay now", "Upgrade", "Verify"])(
    "blocks a click on '%s'",
    (label) => {
      const s = snap([el("e1", { tag: "button", type: "submit", label })]);
      expect(classifyAction(act("click", "e1"), s, opts).risk).toBe("blocked");
    },
  );

  it("blocks a final word that only appears in the nearby text", () => {
    const s = snap([el("e1", { tag: "button", label: "", nearText: "Create app" })]);
    expect(classifyAction(act("click", "e1"), s, opts).risk).toBe("blocked");
  });

  it("blocks clicks that would show or make a secret, so it never lands on a page the model reads", () => {
    const s = snap([
      el("e1", { tag: "button", label: "Generate client secret" }),
      el("e2", { tag: "button", label: "Show token" }),
      el("e3", { tag: "button", label: "Reveal API key" }),
      el("e4", { tag: "button", label: "OAuth settings" }),
    ]);
    for (const id of ["e1", "e2", "e3"]) expect(classifyAction(act("click", id), s, opts).risk, id).toBe("blocked");
    expect(classifyAction(act("click", "e4"), s, opts).risk).toBe("confirm");
  });

  it("blocks ticking a terms checkbox", () => {
    const s = snap([el("e1", { type: "checkbox", label: "I have read the Platform Terms" })]);
    expect(classifyAction(act("check", "e1"), s, opts).risk).toBe("blocked");
  });

  it("asks before navigation clicks, even in auto-fill mode", () => {
    const s = snap([el("e1", { tag: "button", label: "Next" }), el("e2", { role: "tab", tag: "div", label: "OAuth" })]);
    expect(classifyAction(act("click", "e1"), s, opts).risk).toBe("confirm");
    expect(classifyAction(act("click", "e2"), s, opts).risk).toBe("confirm");
  });

  it("asks before clicking an unlabelled or foreign-language button", () => {
    const s = snap([el("e1", { tag: "button", label: "" }), el("e2", { tag: "button", label: "Erstellen" })]);
    expect(classifyAction(act("click", "e1"), s, opts).risk).toBe("confirm");
    expect(classifyAction(act("click", "e2"), s, opts).risk).toBe("confirm");
  });

  it("blocks an element that is not on the page", () => {
    const r = classifyAction(act("fill", "e99", "x"), snap([el("e1")]), opts);
    expect(r).toEqual({ risk: "blocked", reason: "element not on the page" });
  });

  it("blocks work on another site", () => {
    const s = snap([el("e1")], { origin: "https://evil.example" });
    expect(classifyAction(act("fill", "e1", "x"), s, opts).risk).toBe("blocked");
  });

  it("does not block words that merely contain a final word", () => {
    const s = snap([el("e1", { tag: "button", label: "Recreate preview" }), el("e2", { label: "Verification URL" })]);
    expect(classifyAction(act("click", "e1"), s, opts).risk).toBe("confirm");
    expect(classifyAction(act("fill", "e2", "https://x"), s, opts).risk).toBe("auto");
  });
});

describe("detectHandover", () => {
  const base = snap([]);
  it.each([
    ["password", "Sign in"],
    ["captcha", "CAPTCHA"],
    ["otp", "one-time code"],
    ["payment", "payment"],
    ["signIn", "Sign in"],
  ] as const)("hands over on %s", (signal, words) => {
    const r = detectHandover({ ...base, signals: { ...base.signals, [signal]: true } });
    expect(r?.reason).toContain(words);
  });
  it("lets the agent work otherwise", () => {
    expect(detectHandover(base)).toBeNull();
  });
});
