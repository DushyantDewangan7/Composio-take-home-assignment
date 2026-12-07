import { describe, expect, it } from "vitest";
import { envLookup } from "../lib/store";

describe("envLookup", () => {
  const names = ["UPSTASH_REDIS_REST_URL", "KV_REST_API_URL"];
  it("prefers the exact names", () => {
    expect(envLookup({ KV_REST_API_URL: "a", X_KV_REST_API_URL: "b" }, names, ["KV_REST_API_URL"])).toBe("a");
  });
  it("finds a Vercel-prefixed variable", () => {
    expect(envLookup({ UPSTASH_REDIS_REST_KV_REST_API_URL: "https://x.upstash.io" }, names, ["KV_REST_API_URL"])).toBe("https://x.upstash.io");
  });
  it("skips blanks and read-only tokens", () => {
    const env = { UPSTASH_REDIS_REST_TOKEN: "", P_KV_REST_API_READ_ONLY_TOKEN: "ro", P_KV_REST_API_TOKEN: "rw" };
    expect(envLookup(env, ["UPSTASH_REDIS_REST_TOKEN"], ["KV_REST_API_TOKEN"])).toBe("rw");
  });
});
