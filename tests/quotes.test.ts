import { describe, expect, it } from "vitest";
import { quoteMatches, quoteMatchesContiguous } from "../lib/quotes";

const page = `## Review times\n\nMost submissions get a decision **within a week**. If your app uses [Facebook Login](https://x.com/login), you must provide a screencast.\n\nApp Review – what’s needed`;

describe("quote matcher", () => {
  it("matches across markdown, links and typographic quotes", () => {
    expect(quoteMatches("Most submissions get a decision within a week.", page)).toBe(true);
    expect(quoteMatches("If your app uses Facebook Login, you must provide a screencast", page)).toBe(true);
    expect(quoteMatches("App Review - what's needed", page)).toBe(true);
  });
  it("rejects paraphrases and very short fragments", () => {
    expect(quoteMatches("Most apps get a decision in about a week", page)).toBe(false);
    expect(quoteMatches("a week", page)).toBe(false);
  });
  it("accepts ellipses only when the parts appear in order", () => {
    expect(quoteMatches("Most submissions get a decision … you must provide a screencast", page)).toBe(true);
    expect(quoteMatches("you must provide a screencast … Most submissions get a decision", page)).toBe(false);
  });
});

describe("contiguous quote matcher (model-written quotes)", () => {
  it("accepts a contiguous quote across markdown", () => {
    expect(quoteMatchesContiguous("Most submissions get a decision within a week.", page)).toBe(true);
  });
  it("rejects stitched quotes, which can flip the meaning", () => {
    const p = "Verification is not required for internal apps.";
    expect(quoteMatchesContiguous("Verification is … required for internal apps", p)).toBe(false);
    expect(quoteMatchesContiguous("Verification is ... required for internal apps", p)).toBe(false);
    expect(quoteMatchesContiguous("Verification is [...] required for internal apps", p)).toBe(false);
    // The shared matcher still accepts library-style ellipses.
    expect(quoteMatches("Verification is … required for internal apps", p)).toBe(true);
  });
  it("does not match a number inside a longer number", () => {
    const p = "Reviews take 15 business days for most apps.";
    expect(quoteMatchesContiguous("5 business days for most apps", p)).toBe(false);
    expect(quoteMatchesContiguous("Reviews take 15 business days for most apps", p)).toBe(true);
    expect(quoteMatchesContiguous("review usually takes up to 1", "The review usually takes up to 1.5 weeks.")).toBe(false);
    // A later, real occurrence still counts.
    expect(quoteMatchesContiguous("5 business days for most apps", "Some take 15 business days. Expect 5 business days for most apps.")).toBe(true);
  });
  it("rejects very short quotes", () => {
    expect(quoteMatchesContiguous("a week", page)).toBe(false);
  });
});
