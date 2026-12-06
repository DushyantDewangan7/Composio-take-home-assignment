import { Guide, type GuideInput } from "../lib/guide-schema";

type StepIn = GuideInput["steps"][number];

type UseCaseIn = GuideInput["useCases"][number];

/** A small valid guide with one use case over the given steps. */
export function makeGuide(
  steps: StepIn[],
  opts: {
    managed?: "yes" | "no" | "unknown";
    covers?: "yes" | "no" | "unknown";
    coversClaim?: string;
    coversTest?: string;
    claims?: GuideInput["claims"];
    switchCost?: string[];
    whoConnects?: UseCaseIn["whoConnects"];
    scopes?: UseCaseIn["scopes"];
  } = {},
): Guide {
  const claims: GuideInput["claims"] = opts.claims ?? [
    { id: "c-a", text: "a", label: "official", sources: [{ url: "https://example.com/a", quote: "quoted text a", fetchedAt: "2026-12-06" }] },
    { id: "c-b", text: "b", label: "official", sources: [{ url: "https://example.com/b", quote: "quoted text b", fetchedAt: "2026-12-06" }] },
    { id: "c-est", text: "est", label: "estimate", estimateReason: "guess" },
    { id: "c-checked", text: "managed covers", label: "checked" },
  ];
  return Guide.parse({
    id: "test",
    kind: "library",
    status: "docs-checked",
    app: { name: "Test App", provider: "Test" },
    oneLiner: "x",
    lastChecked: "2026-12-06",
    useCases: [
      {
        id: "uc",
        label: "Use case",
        whoConnects: opts.whoConnects ?? "customers",
        access: "read",
        summary: "s",
        scopes: opts.scopes ?? [],
        managedCovers: {
          value: opts.covers ?? "unknown",
          note: "n",
          test: opts.coversTest,
          claimIds: opts.coversClaim ? [opts.coversClaim] : [],
        },
        stepIds: steps.map((s) => s.id),
      },
    ],
    defaultUseCase: "uc",
    steps,
    claims,
    composio: { toolkitSlug: "TEST", managedOAuth: opts.managed ?? "no" },
    switchPlan: { startOn: "own", switchCost: opts.switchCost ?? ["Every user reconnects"] },
  } satisfies GuideInput);
}

export const blocked = [{ symptom: "s", cause: "c", fix: "f", claimIds: ["c-a"] }];
