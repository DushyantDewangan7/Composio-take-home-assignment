import type { Guide, Step } from "../guide-schema";
import type { PlanStep } from "./types";

const WHO: Record<Step["actor"], PlanStep["who"]> = {
  agent: "agent",
  "agent-drafts-you-submit": "agent",
  you: "you",
  provider: "provider",
};

export function pickUseCase(guide: Guide, ucId?: string) {
  return guide.useCases.find((u) => u.id === ucId) ?? guide.useCases.find((u) => u.id === guide.defaultUseCase) ?? guide.useCases[0];
}

const hostOf = (url: string) => {
  try {
    return new URL(url).host;
  } catch {
    return "";
  }
};

/**
 * Steps that happen in Composio, not in the provider's console: the run ends once the provider's OAuth app is set up.
 * "Add Composio's redirect URL to the Slack app" stays (it happens in Slack); "Paste … into Composio" goes.
 */
export function isComposioStep(step: Step, appName: string): boolean {
  if (/(in|into) Composio/i.test(step.title)) return true;
  const hosts = step.links.map((l) => hostOf(l.url));
  if (hosts.includes("dashboard.composio.dev")) return true;
  if (/^connect/i.test(step.title)) return true;
  return hosts.length > 0 && hosts.every((h) => h.endsWith("composio.dev")) && !step.title.toLowerCase().includes(appName.toLowerCase());
}

/** The chosen path's provider-side steps, in order, as the agent's checklist (all steps if none are provider-side). */
export function planFromGuide(guide: Guide, ucId?: string): { useCaseId: string; steps: PlanStep[]; scopes: string[] } {
  const uc = pickUseCase(guide, ucId);
  const byId = new Map(guide.steps.map((s) => [s.id, s]));
  const all = uc.stepIds.map((id) => byId.get(id)).filter((s): s is Step => Boolean(s));
  const own = all.filter((s) => !isComposioStep(s, guide.app.name));
  const steps = (own.length ? own : all)
    .map((s) => ({
      id: s.id,
      title: s.title,
      who: WHO[s.actor],
      detail: s.detail,
      substeps: s.substeps,
      links: s.links.map((l) => l.url),
      gate: s.gate,
    }));
  return { useCaseId: uc.id, steps, scopes: uc.scopes.map((s) => s.name) };
}

/** For an app nobody has written a guide for: the shape every OAuth client setup shares. */
export function fallbackPlan(appName: string): PlanStep[] {
  return [
    {
      id: "open-console",
      title: `Open ${appName}'s developer console and start a new app`,
      who: "you",
      detail: `Sign in to ${appName}'s developer portal and choose the option that creates an app, integration or OAuth client.`,
      substeps: [],
      links: [],
      gate: "none",
    },
    {
      id: "fill-app",
      title: `Fill in the ${appName} app's details`,
      who: "agent",
      detail: "Name, website, description, privacy policy and terms URLs, support email, redirect URIs and scopes, from your answers.",
      substeps: [],
      links: [],
      gate: "none",
    },
    {
      id: "copy-client-id",
      title: `Create the ${appName} app and copy its client ID`,
      who: "you",
      detail: "You press the final create button. The agent then finds the client ID; copy the client secret yourself.",
      substeps: [],
      links: [],
      gate: "none",
    },
  ];
}
