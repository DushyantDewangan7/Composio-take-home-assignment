import { describe, expect, it } from "vitest";
import { ALIASES, getLibraryGuide } from "../data/guides";
import { matchLibraryId, pickUseCaseForTask } from "../lib/match";

describe("library matching by URL", () => {
  it("does not open a library guide for user content on a library app's hosting domain", () => {
    expect(matchLibraryId("https://acme.notion.site/API-Docs", ALIASES)).toBeNull();
    expect(matchLibraryId("acme.notion.site", ALIASES)).toBeNull();
    expect(matchLibraryId("https://someapp.github.io/docs", ALIASES)).toBeNull();
  });
  it("does not open Meta Ads for other Meta products", () => {
    expect(matchLibraryId("https://developers.facebook.com/docs/whatsapp", ALIASES)).toBeNull();
    expect(matchLibraryId("https://developers.facebook.com/docs/whatsapp/cloud-api", ALIASES)).toBeNull();
    expect(matchLibraryId("https://developers.facebook.com/docs/instagram-platform", ALIASES)).toBeNull();
    expect(matchLibraryId("https://developers.facebook.com/docs/instagram-api", ALIASES)).toBeNull();
    expect(matchLibraryId("https://developers.meta.com/horizon", ALIASES)).toBeNull();
  });
  it("still opens library guides for their own URLs and typed names", () => {
    expect(matchLibraryId("https://developers.facebook.com/docs/marketing-api/get-started", ALIASES)).toBe("meta-ads");
    expect(matchLibraryId("https://business.facebook.com/settings", ALIASES)).toBe("meta-ads");
    expect(matchLibraryId("Facebook Ads", ALIASES)).toBe("meta-ads");
    expect(matchLibraryId("https://developers.google.com/gmail/api", ALIASES)).toBe("gmail");
    expect(matchLibraryId("gmail.com", ALIASES)).toBe("gmail");
    expect(matchLibraryId("notion.so", ALIASES)).toBe("notion");
    expect(matchLibraryId("https://developers.notion.com/docs", ALIASES)).toBe("notion");
    expect(matchLibraryId("https://docs.github.com/en/apps", ALIASES)).toBe("github");
    expect(matchLibraryId("https://api.slack.com/apps", ALIASES)).toBe("slack");
    expect(matchLibraryId("https://docs.slack.dev/authentication", ALIASES)).toBe("slack");
    expect(matchLibraryId("acme.slack.com", ALIASES)).toBe("slack");
    expect(matchLibraryId("https://developers.hubspot.com/docs", ALIASES)).toBe("hubspot");
    expect(matchLibraryId("Notion", ALIASES)).toBe("notion");
  });
});

describe("use case picker", () => {
  const slack = getLibraryGuide("slack")!;
  const gmail = getLibraryGuide("gmail")!;
  const REASONS = ["task", "audience", "default"];

  it("follows the access answer when no task word matches", () => {
    const post = pickUseCaseForTask(slack, "customers", "post daily standup summaries", "write");
    expect(post.useCase.id).toBe("post-for-customers");
    expect(pickUseCaseForTask(slack, "customers", "", "write").useCase.id).toBe("post-for-customers");
    const send = pickUseCaseForTask(gmail, "customers", "", "write");
    expect(send.useCase.id).toBe("send-for-customers");
    // The task's words did not decide, so the page must not say they did.
    expect(post.reason).not.toBe("task");
    expect(send.reason).not.toBe("task");
    expect(REASONS).toContain(post.reason);
    expect(REASONS).toContain(send.reason);
  });
  it("keeps the default when it fits the access asked for", () => {
    expect(pickUseCaseForTask(gmail, "customers", "", "read")).toEqual({ useCase: expect.objectContaining({ id: "read-for-customers" }), reason: "default" });
    // No readwrite path for customers: the default read path is the stricter one.
    expect(pickUseCaseForTask(gmail, "customers", "", "readwrite").useCase.id).toBe("read-for-customers");
  });
  it("lets task words decide over the access answer", () => {
    const pick = pickUseCaseForTask(gmail, "customers", "triage the inbox", "write");
    expect(pick).toEqual({ useCase: expect.objectContaining({ id: "read-for-customers" }), reason: "task" });
  });
});
