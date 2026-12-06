import type { GuideInput } from "../../lib/guide-schema";

// STUB: replaced by the full guide. See data/guides/AUTHORING.md.
const guide = {
  id: "twitter",
  kind: "library",
  status: "docs-checked",
  app: { name: "X (Twitter)", provider: "X" },
  oneLiner: "Guide in progress.",
  lastChecked: "2026-12-06",
  useCases: [
    {
      id: "default",
      label: "Connect X (Twitter)",
      whoConnects: "team",
      access: "read",
      summary: "Guide in progress.",
      managedCovers: { value: "unknown", note: "Not checked yet." },
      stepIds: ["create-app"],
    },
  ],
  defaultUseCase: "default",
  steps: [{ id: "create-app", title: "Create the OAuth app", actor: "you", gate: "none", detail: "Guide in progress." }],
  composio: { toolkitSlug: "TWITTER", managedOAuth: "unknown" },
  switchPlan: { startOn: "managed" },
} satisfies GuideInput;

export default guide;
