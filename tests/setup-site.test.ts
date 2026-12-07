import { describe, expect, it } from "vitest";
import { injectSiteHelper, parseSiteStart } from "../extension/src/background/site";

const ok = { type: "siteStart", app: "LinkedIn", guideId: "gen_1", consoleUrl: "https://www.linkedin.com/developers/apps/new" };

describe("parseSiteStart", () => {
  it("accepts a start from our site", () => {
    expect(parseSiteStart(ok, "https://composiotakehomeassignment.vercel.app/g/gen_1")).toEqual({
      app: "LinkedIn",
      guideId: "gen_1",
      consoleUrl: ok.consoleUrl,
      site: "https://composiotakehomeassignment.vercel.app",
    });
    expect(parseSiteStart(ok, "http://localhost:3000/g/gen_1")?.site).toBe("http://localhost:3000");
    expect(parseSiteStart({ ...ok, useCaseId: "customers" }, "http://localhost:3000/g/gen_1")?.useCaseId).toBe("customers");
  });
  it("ignores other sites, bad console URLs and missing fields", () => {
    expect(parseSiteStart(ok, "https://evil.example/")).toBeNull();
    expect(parseSiteStart(ok, "https://composiotakehomeassignment.vercel.app.evil.example/")).toBeNull();
    expect(parseSiteStart(ok, undefined)).toBeNull();
    expect(parseSiteStart({ ...ok, consoleUrl: "javascript:alert(1)" }, "http://localhost:3000/")).toBeNull();
    expect(parseSiteStart({ ...ok, consoleUrl: "http://linkedin.com" }, "http://localhost:3000/")).toBeNull();
    expect(parseSiteStart({ type: "siteStart", app: "X" }, "http://localhost:3000/")).toBeNull();
  });
});

describe("injectSiteHelper", () => {
  it("loads the helper into our site's tabs that were open before the install", async () => {
    const calls: number[] = [];
    let asked: string[] = [];
    const n = await injectSiteHelper({
      tabs: { query: async (q: { url: string[] }) => ((asked = q.url), [{ id: 1 }, { id: 2 }, {}]) },
      scripting: {
        executeScript: async (o: { target: { tabId: number }; files: string[] }) => {
          if (o.target.tabId === 2) throw new Error("tab is gone");
          calls.push(o.target.tabId);
          expect(o.files).toEqual(["site.js"]);
        },
      },
    });
    expect(asked).toEqual(["https://composiotakehomeassignment.vercel.app/*", "http://localhost:3000/*"]);
    expect(calls).toEqual([1]);
    expect(n).toBe(1);
  });
});
