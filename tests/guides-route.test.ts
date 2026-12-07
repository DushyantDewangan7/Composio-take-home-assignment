import { describe, expect, it } from "vitest";
import { GET, OPTIONS } from "../app/api/guides/[id]/route";
import { corsHeaders } from "../lib/cors";

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const req = (origin?: string, method = "GET") =>
  new Request("http://localhost/api/guides/x", { method, headers: origin ? { Origin: origin } : {} });

describe("GET /api/guides/[id]", () => {
  it("returns a library guide as JSON", async () => {
    const res = await GET(req(), ctx("github"));
    expect(res.status).toBe(200);
    const j = (await res.json()) as { guide: { app: { name: string } } };
    expect(j.guide.app.name).toBe("GitHub");
  });
  it("404s an unknown guide", async () => {
    const res = await GET(req(), ctx("nope-not-a-guide"));
    expect(res.status).toBe(404);
  });
  it("lets the extension read it", async () => {
    const res = await GET(req("chrome-extension://abcdef"), ctx("github"));
    expect(res.headers.get("Access-Control-Allow-Origin")).toBe("chrome-extension://abcdef");
  });
  it("does not allow other websites", async () => {
    const res = await GET(req("https://evil.example"), ctx("github"));
    expect(res.headers.get("Access-Control-Allow-Origin")).toBeNull();
  });
  it("answers the preflight", async () => {
    const res = await OPTIONS(req("chrome-extension://abcdef", "OPTIONS"));
    expect(res.status).toBe(204);
    expect(res.headers.get("Access-Control-Allow-Methods")).toContain("POST");
  });
});

describe("corsHeaders", () => {
  it("allows only extension origins", () => {
    expect(corsHeaders("chrome-extension://x")["Access-Control-Allow-Origin"]).toBe("chrome-extension://x");
    expect(corsHeaders(null)["Access-Control-Allow-Origin"]).toBeUndefined();
    expect(corsHeaders("https://evil.example")["Access-Control-Allow-Origin"]).toBeUndefined();
  });
});
