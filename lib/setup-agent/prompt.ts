import { Decision, type PlanStep, type Profile, type Snapshot } from "./types";

export interface DecideInput {
  app: string;
  step: PlanStep | null;
  profile: Profile;
  snapshot: Snapshot;
  /** Short notes on what was already done in this run, newest last. */
  done: string[];
}

export const DECIDE_SYSTEM = `You are the OAuth Setup Agent, working inside a developer's browser on a provider's developer console.
Your job: set up the developer's OAuth app by filling in the form on the current page with the developer's answers.

Rules you must follow:
- Use only values from PROFILE, PLAN STEP or PAGE. Never invent a value. If a field on this page needs something PROFILE does not have, add it to "ask" (field, label, why) instead of filling it.
- Fill every field on this page that the developer's answers cover, in one answer.
- Never type passwords, secrets, tokens or one-time codes. Never touch elements whose value is "[redacted]".
- Never tick terms or policy agreements and never press final buttons (create, register, submit, publish, save and deploy, pay, verify, allow). When the form is ready, set "handoff" with a reason telling the person which button to press.
- You may propose navigation clicks (tabs, "Next", menu items) when the plan step needs another page.
- If the page shows the app's client ID, put it in "clientId". Never report a client secret.
- If the page needs the person (sign-in, CAPTCHA, 2FA, payment, a choice only they can make), set "handoff" with a short reason and propose no actions.
- Set "stepDone" true only when the plan step's work on the provider side is visibly finished.
- "message" is one or two plain sentences to the developer about what you are doing.

Return JSON only, exactly this shape:
{"message": string, "actions": [{"kind": "fill"|"select"|"check"|"addListItem"|"click", "id": string, "value": string, "reason": string}], "ask": [{"field": string, "label": string, "why": string}], "handoff": {"reason": string} | null, "stepDone": boolean, "clientId": string | null}
Element ids are the "id" values in PAGE.elements. For list fields (redirect URIs, scopes) use one "addListItem" per value, or one "fill" if the field takes a comma- or space-separated list.`;

export function buildDecidePrompt(input: DecideInput): string {
  const step = input.step
    ? { title: input.step.title, who: input.step.who, detail: input.step.detail, substeps: input.step.substeps }
    : { title: `Set up an OAuth app for ${input.app} with the developer's details`, who: "agent", detail: "No guide step matches this page: work from the page itself.", substeps: [] };
  return [
    `APP: ${input.app}`,
    `PLAN STEP: ${JSON.stringify(step)}`,
    `PROFILE: ${JSON.stringify(input.profile)}`,
    `ALREADY DONE: ${JSON.stringify(input.done.slice(-15))}`,
    `PAGE: ${JSON.stringify(input.snapshot)}`,
  ].join("\n\n");
}

const UNREADABLE: Decision = {
  message: "I couldn't read the model's answer.",
  actions: [],
  ask: [],
  handoff: { reason: "The model's answer couldn't be read; try again." },
  stepDone: false,
  clientId: null,
};

function pageHas(snap: Snapshot, value: string): boolean {
  if (!value) return false;
  return snap.text.includes(value) || snap.title.includes(value) || snap.elements.some((e) => e.value === value || e.label.includes(value));
}

/** Validate the model's answer against the page. Never throws. */
export function parseDecision(text: string, snap: Snapshot): Decision {
  let raw: unknown;
  try {
    raw = JSON.parse(text.trim().replace(/^```(?:json)?\s*|\s*```$/g, ""));
  } catch {
    return UNREADABLE;
  }
  const r = Decision.safeParse(raw);
  if (!r.success) return UNREADABLE;
  const ids = new Set(snap.elements.filter((e) => !e.secret).map((e) => e.id));
  const d = r.data;
  return {
    ...d,
    actions: d.actions.filter((a) => ids.has(a.id)),
    clientId: d.clientId && pageHas(snap, d.clientId) ? d.clientId : null,
  };
}

/** Where a proposed value came from. Anything "model" needs the person's approval. */
export function valueSource(value: string, profile: Profile, step: PlanStep | null, snap: Snapshot): "profile" | "plan" | "page" | "model" {
  const v = value.trim();
  if (!v) return "model";
  for (const p of Object.values(profile)) {
    const list = Array.isArray(p) ? p : [p];
    if (list.some((x) => x.trim() === v) || (Array.isArray(p) && p.join(",") === v) || (Array.isArray(p) && p.join(" ") === v)) return "profile";
  }
  if (step && JSON.stringify(step).includes(v)) return "plan";
  if (pageHas(snap, v)) return "page";
  return "model";
}
