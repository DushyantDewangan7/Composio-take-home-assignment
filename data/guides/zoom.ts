import type { GuideInput } from "../../lib/guide-schema";

// STUB: replaced by the full guide. See data/guides/AUTHORING.md.
const guide = {
  id: "zoom",
  kind: "library",
  status: "docs-checked",
  app: { name: "Zoom", provider: "Zoom" },
  oneLiner: "Guide in progress.",
  lastChecked: "2026-12-06",
  useCases: [
    {
      id: "default",
      label: "Connect Zoom",
      whoConnects: "team",
      access: "read",
      summary: "Guide in progress.",
      managedCovers: { value: "unknown", note: "Not checked yet." },
      stepIds: ["create-app"],
    },
  ],
  defaultUseCase: "default",
  steps: [{ id: "create-app", title: "Create the OAuth app", actor: "you", gate: "none", detail: "Guide in progress." }],
  composio: { toolkitSlug: "ZOOM", managedOAuth: "unknown" },
  switchPlan: { startOn: "managed" },
} satisfies GuideInput;

export default guide;
