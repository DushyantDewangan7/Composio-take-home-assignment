import { describe, expect, it } from "vitest";
import { computeHeadline, weakestLabel } from "../lib/headline";
import { formatDayRange, formatDays, toDays, largerBound } from "../lib/waits";
import { blocked, makeGuide } from "./helpers";

const create = { id: "create", title: "Create the app", actor: "you" as const, gate: "none" as const, detail: "d", effortMinutes: { min: 10, max: 20, claimId: "c-est" } };

describe("wait conversion", () => {
  it("converts units exactly as the rule says", () => {
    expect(toDays({ value: 10, unit: "business-days" })).toBe(14);
    expect(toDays({ value: 3, unit: "business-days" })).toBe(5);
    expect(toDays({ value: 6, unit: "weeks" })).toBe(42);
    expect(toDays({ value: 12, unit: "hours" })).toBe(0.5);
    expect(toDays({ value: null, unit: "weeks" })).toBeNull();
  });
  it("takes the larger bound when docs disagree", () => {
    expect(largerBound({ value: 10, unit: "days" }, { value: 10, unit: "business-days" })).toEqual({ value: 10, unit: "business-days" });
    expect(largerBound(null, { value: 2, unit: "weeks" })).toEqual({ value: 2, unit: "weeks" });
  });
});

describe("difficulty ladder", () => {
  it("no gate is Easy and launches with your own app", () => {
    const h = computeHeadline(makeGuide([create]));
    expect(h.difficulty.value).toBe("Easy");
    expect(h.verdict.kind).toBe("own");
    expect(h.wait.text).toBe("No approval step");
  });
  it("an install or rate cap is Medium", () => {
    const h = computeHeadline(makeGuide([create, { id: "cap", title: "Testing cap", actor: "provider", gate: "install-cap", detail: "d", ifBlocked: blocked, claimIds: ["c-a"] }]));
    expect(h.difficulty.value).toBe("Medium");
    expect(h.verdict.kind).toBe("own");
    expect(h.verdict.detail).toContain("Testing cap");
  });
  it("a review known to take 14 days or less is Hard", () => {
    const h = computeHeadline(
      makeGuide([create, { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, wait: { min: null, max: { value: 10, unit: "business-days" }, known: true, claimIds: ["c-a"] } }]),
    );
    expect(h.difficulty.value).toBe("Hard");
    expect(h.wait.value.maxDays).toBe(14);
  });
  it("a longer or unknown review, or business verification, is Very hard", () => {
    const long = computeHeadline(
      makeGuide([create, { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, wait: { min: null, max: { value: 10, unit: "weeks" }, known: true, claimIds: ["c-a"] } }]),
    );
    expect(long.difficulty.value).toBe("Very hard");
    const unknown = computeHeadline(makeGuide([create, { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked }]));
    expect(unknown.difficulty.value).toBe("Very hard");
    const bv = computeHeadline(makeGuide([create, { id: "bv", title: "Verify business", actor: "you", gate: "business-verification", detail: "d", ifBlocked: blocked }]));
    expect(bv.difficulty.value).toBe("Very hard");
  });
});

describe("approval wait tile", () => {
  it("never says there is no approval when a gate makes you wait", () => {
    const h = computeHeadline(makeGuide([create, { id: "bv", title: "Verify business", actor: "you", gate: "business-verification", detail: "d", ifBlocked: blocked }]));
    expect(h.wait.text).not.toMatch(/no approval/i);
    expect(h.wait.text).toBe("Unknown");
    expect(h.wait.label).toBe("could-not-verify");
  });
  it("adds + unknown when one wait has no number", () => {
    const h = computeHeadline(
      makeGuide([
        create,
        { id: "bv", title: "Verify business", actor: "you", gate: "business-verification", detail: "d", ifBlocked: blocked },
        { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, wait: { min: null, max: { value: 7, unit: "days" }, known: true, claimIds: ["c-a"] } },
      ]),
    );
    expect(h.wait.text).toContain("+ unknown");
    expect(h.wait.detail).toContain("Verify business");
  });
  it("is at least the longest minimum and at most the sum of maximums", () => {
    const h = computeHeadline(
      makeGuide([
        { id: "r1", title: "R1", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, wait: { min: { value: 2, unit: "days" }, max: { value: 10, unit: "business-days" }, known: true, claimIds: ["c-a"] } },
        { id: "r2", title: "R2", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, wait: { min: { value: 5, unit: "days" }, max: { value: 10, unit: "weeks" }, known: true, claimIds: ["c-b"] } },
      ]),
    );
    expect(h.wait.value.minDays).toBe(5);
    expect(h.wait.value.maxDays).toBe(14 + 70);
  });
});

describe("verdict", () => {
  const slow = { id: "rev", title: "Review", actor: "provider" as const, gate: "review" as const, detail: "d", ifBlocked: blocked };
  it("unknown managed coverage never says yes on the managed app", () => {
    const h = computeHeadline(makeGuide([create, slow], { managed: "yes", covers: "unknown" }));
    expect(h.verdict.kind).toBe("test-managed");
  });
  it("says yes on the managed app only when a source backs it", () => {
    expect(computeHeadline(makeGuide([create, slow], { managed: "yes", covers: "yes", coversClaim: "c-checked" })).verdict.kind).toBe("managed");
    expect(computeHeadline(makeGuide([create, slow], { managed: "yes", covers: "yes", coversClaim: "c-est" })).verdict.kind).toBe("test-managed");
    expect(computeHeadline(makeGuide([create, slow], { managed: "yes", covers: "yes" })).verdict.kind).toBe("test-managed");
  });
  it("is not this week when there is no managed app and a long wait", () => {
    const h = computeHeadline(makeGuide([create, slow], { managed: "no" }));
    expect(h.verdict.kind).toBe("not-yet");
    // The provider's review cannot be started; the developer starts their own first step.
    expect(h.verdict.startStep?.id).toBe("create");
    expect(h.verdict.detail).toContain('Start "Create the app" today.');
  });
  it("points 'start' at the submit step before a provider review, never at the review", () => {
    const submit = { id: "submit", title: "Submit for review", actor: "you" as const, gate: "none" as const, detail: "d" };
    const h = computeHeadline(makeGuide([create, submit, slow], { managed: "no" }));
    expect(h.verdict.startStep?.id).toBe("submit");
    expect(h.verdict.startStep?.actor).not.toBe("provider");
    expect(h.verdict.detail).toContain('Work toward "Submit for review" today');
    expect(h.verdict.detail).not.toContain('Start "Review"');
  });
  it("names the longest wait as the long wait, not the first one", () => {
    const quick = { id: "quick", title: "Quick check", actor: "provider" as const, gate: "review" as const, detail: "d", ifBlocked: blocked, claimIds: ["c-a"], wait: { min: null, max: { value: 1, unit: "days" as const }, known: true, claimIds: ["c-a"] } };
    const long = { id: "long", title: "Long review", actor: "provider" as const, gate: "review" as const, detail: "d", ifBlocked: blocked, claimIds: ["c-b"], wait: { min: null, max: { value: 8, unit: "weeks" as const }, known: true, claimIds: ["c-b"] } };
    const h = computeHeadline(makeGuide([create, quick, long], { managed: "yes", covers: "yes", coversClaim: "c-checked" }));
    expect(h.verdict.kind).toBe("managed");
    expect(h.verdict.detail).toContain('"Long review" is the long wait');
    expect(h.verdict.startStep?.actor).not.toBe("provider");
  });
  it("test-managed uses the use case's own test when it has one, and links no step", () => {
    const generic = computeHeadline(makeGuide([create, slow], { managed: "yes", covers: "unknown" }));
    expect(generic.verdict.detail).toContain("Test it today: connect once with managed auth");
    expect(generic.verdict.detail).not.toContain("covers these scopes");
    expect(generic.verdict.startStep).toBeNull();
    const own = computeHeadline(
      makeGuide([create, slow], { managed: "yes", covers: "unknown", coversTest: "Call conversations.history 3 times in a minute and look for ratelimited errors" }),
    );
    expect(own.verdict.detail).toContain("Test it today. Call conversations.history 3 times in a minute and look for ratelimited errors.");
    expect(own.verdict.detail).not.toContain("consent screen");
  });
});

describe("founder summary", () => {
  const long = { id: "rev", title: "App review", actor: "provider" as const, gate: "review" as const, detail: "d", ifBlocked: blocked, claimIds: ["c-a"], wait: { min: null, max: { value: 6, unit: "weeks" as const }, known: true, claimIds: ["c-a"] } };
  it("never says 'from day one' after 'Not this week'", () => {
    for (const managed of ["no", "unknown"] as const) {
      const h = computeHeadline(makeGuide([create, long], { managed, switchCost: [] }));
      expect(h.verdict.kind).toBe("not-yet");
      expect(h.founderSummary.join(" ")).not.toContain("from day one");
    }
    const no = computeHeadline(makeGuide([create, long], { managed: "no", switchCost: [] }));
    expect(no.founderSummary[2]).toContain("Composio has no managed app for Test App");
    expect(no.founderSummary[2]).toContain('start "Create the app" today');
    const unknown = computeHeadline(makeGuide([create, long], { managed: "unknown", switchCost: [] }));
    expect(unknown.founderSummary[2]).toBe("We have not confirmed whether Composio offers a managed app for Test App.");
  });
  it("says 'from day one' only when your own app launches this week", () => {
    const h = computeHeadline(makeGuide([create], { managed: "unknown", switchCost: [] }));
    expect(h.verdict.kind).toBe("own");
    expect(h.founderSummary[2]).toBe("We can start on our own app from day one.");
  });
});

describe("wait text never shows less than the rung used", () => {
  it("prints days unless the wait is a whole number of weeks", () => {
    expect(formatDays(14)).toBe("2 weeks");
    expect(formatDays(15)).toBe("15 days");
    expect(formatDays(30)).toBe("30 days");
    expect(formatDays(42)).toBe("6 weeks");
    expect(formatDays(60)).toBe("60 days");
  });
  it("a 15-day review is Very hard and never reads as 2 weeks", () => {
    const h = computeHeadline(
      makeGuide([create, { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, claimIds: ["c-a"], wait: { min: null, max: { value: 15, unit: "days" }, known: true, claimIds: ["c-a"] } }]),
    );
    expect(h.difficulty.value).toBe("Very hard");
    expect(h.difficulty.detail).toContain("up to 15 days");
    expect(h.difficulty.detail).not.toContain("2 weeks");
    expect(h.wait.text).toBe("up to 15 days");
  });
  it("formats both ends of a range in one unit", () => {
    const r = (min: number, max: number, unit: "minutes" | "hours" | "business-days") =>
      formatDayRange(toDays({ value: min, unit }), toDays({ value: max, unit }));
    expect(r(10, 12, "business-days")).toBe("14–17 days");
    expect(r(12, 24, "hours")).toBe("12–24 hours");
    expect(r(15, 30, "minutes")).toBe("up to 1 hour");
    expect(r(2, 4, "hours")).toBe("2–4 hours");
    expect(formatDayRange(14, 70)).toBe("2–10 weeks");
    expect(formatDayRange(15, 16)).toBe("15–16 days");
  });
  it("reads a missing minimum as an upper bound and never prints 0 days", () => {
    expect(formatDayRange(null, 42)).toBe("up to 6 weeks");
    expect(formatDayRange(0, 0)).toBe("same day");
    expect(formatDayRange(null, null)).toBe("unknown");
  });
  it("orders a wait whose minimum is larger than its maximum, and counts the larger as the upper bound", () => {
    expect(formatDayRange(6, 2)).toBe("2–6 days");
    const h = computeHeadline(
      makeGuide([create, { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, claimIds: ["c-a"], wait: { min: { value: 6, unit: "days" }, max: { value: 2, unit: "days" }, known: true, claimIds: ["c-a"] } }]),
    );
    expect(h.wait.value.maxDays).toBe(6);
    expect(h.wait.text).toBe("2–6 days");
    expect(h.verdict.kind).not.toBe("own");
  });
});

describe("labels", () => {
  it("the weakest label wins", () => {
    expect(weakestLabel(["official", "estimate", "checked"])).toBe("estimate");
    expect(weakestLabel(["tested", "official"])).toBe("official");
    expect(weakestLabel([])).toBeNull();
  });
  it("your work shows Estimate when any effort is an estimate", () => {
    const h = computeHeadline(makeGuide([create]));
    expect(h.work.label).toBe("estimate");
    expect(h.work.text).toBe("10–20 min");
  });
  it("a tile built from a step that cites nothing shows Could not verify, not no label", () => {
    const h = computeHeadline(
      makeGuide([create, { id: "rev", title: "Review", actor: "provider", gate: "review", detail: "d", ifBlocked: blocked, wait: { min: null, max: { value: 3, unit: "days" }, known: true, claimIds: [] } }]),
    );
    expect(h.difficulty.label).toBe("could-not-verify");
    expect(h.wait.label).toBe("could-not-verify");
    expect(h.blockers.label).toBe("could-not-verify");
    // Empty states stay untagged.
    const easy = computeHeadline(makeGuide([create]));
    expect(easy.difficulty.label).toBeNull();
    expect(easy.wait.label).toBeNull();
    expect(easy.blockers.label).toBeNull();
  });
  it("agent-drafts-you-submit counts as your work, not the agent's", () => {
    const h = computeHeadline(makeGuide([create, { id: "draft", title: "Write the policy", actor: "agent-drafts-you-submit", gate: "none", detail: "d", effortMinutes: { min: 30, max: 60, claimId: "c-est" } }]));
    expect(h.split.agent).toBe(0);
    expect(h.split.drafts).toBe(1);
    expect(h.work.value.max).toBe(80);
  });
});
