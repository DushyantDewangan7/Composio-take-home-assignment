import { describe, expect, it } from "vitest";
import { integrityProblems, type Quantity } from "../lib/guide-schema";
import { blocked, makeGuide } from "./helpers";

const review = (wait: { min: Quantity | null; max: Quantity | null }, claimIds: string[] = ["c-a"]) => ({
  id: "rev",
  title: "Review",
  actor: "provider" as const,
  gate: "review" as const,
  detail: "d",
  ifBlocked: blocked,
  claimIds,
  wait: { known: true, claimIds, ...wait },
});

describe("integrity problems", () => {
  it("flags a wait whose minimum is larger than its maximum", () => {
    const g = makeGuide([review({ min: { value: 6, unit: "days" }, max: { value: 2, unit: "days" } })]);
    expect(integrityProblems(g)).toContain("step rev wait min is larger than max");
    // Compared in days, not as raw numbers: 5 business days is 7 days.
    const mixed = makeGuide([review({ min: { value: 5, unit: "business-days" }, max: { value: 5, unit: "days" } })]);
    expect(integrityProblems(mixed)).toContain("step rev wait min is larger than max");
    const ok = makeGuide([review({ min: { value: 5, unit: "days" }, max: { value: 2, unit: "weeks" } })]);
    expect(integrityProblems(ok)).toEqual([]);
  });
  it("flags a gate step that cites no claim, on the step or its wait", () => {
    const g = makeGuide([review({ min: null, max: { value: 3, unit: "days" } }, [])]);
    expect(integrityProblems(g)).toContain("gate step rev cites no claim");
    const waitOnly = makeGuide([{ ...review({ min: null, max: { value: 3, unit: "days" } }), claimIds: [] }]);
    expect(integrityProblems(waitOnly)).toEqual([]);
  });
});
