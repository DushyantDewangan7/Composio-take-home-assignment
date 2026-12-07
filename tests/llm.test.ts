import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { assistChain, generateJson, hasAnyModelKey, modelChain } from "../lib/llm";

const KEYS = [
  "ASSIST_MODELS", "GEMINI_API_KEY", "GEMINI_MODELS", "GROQ_API_KEY", "GROQ_MODELS", "OPENROUTER_API_KEY", "OPENROUTER_MODELS",
  "USE_LITELM", "ANTHROPIC_API_KEY", "ANTHROPIC_BASE_URL", "GLM_MODELS",
];
let saved: Record<string, string | undefined>;
beforeEach(() => {
  saved = Object.fromEntries(KEYS.map((k) => [k, process.env[k]]));
  for (const k of KEYS) delete process.env[k];
});
afterEach(() => {
  for (const k of KEYS) (saved[k] === undefined ? delete process.env[k] : (process.env[k] = saved[k]));
  vi.unstubAllGlobals();
});

function stubFetch(status: number, body: unknown) {
  const fn = vi.fn(async () => new Response(JSON.stringify(body), { status }));
  vi.stubGlobal("fetch", fn);
  return fn;
}
const okChat = { choices: [{ message: { content: '{"a":1}' }, finish_reason: "stop" }] };

describe("modelChain", () => {
  it("lists only Gemini models when only Gemini has a key", () => {
    process.env.GEMINI_API_KEY = "g";
    process.env.GEMINI_MODELS = "a,b";
    expect(modelChain()).toEqual(["a", "b"]);
  });
  it("adds Groq then OpenRouter after Gemini when their keys are set", () => {
    process.env.GEMINI_API_KEY = "g";
    process.env.GROQ_API_KEY = "q";
    process.env.OPENROUTER_API_KEY = "o";
    const chain = modelChain();
    expect(chain.slice(-2)).toEqual(["groq:openai/gpt-oss-120b", "openrouter:nvidia/nemotron-3-ultra-550b-a55b:free"]);
    expect(chain[0]).not.toContain(":");
  });
  it("skips Gemini entries without a Gemini key", () => {
    process.env.GROQ_API_KEY = "q";
    process.env.GROQ_MODELS = "x, y";
    expect(modelChain()).toEqual(["groq:x", "groq:y"]);
  });
  it("hasAnyModelKey is true for any one provider", () => {
    expect(hasAnyModelKey()).toBe(false);
    process.env.OPENROUTER_API_KEY = "o";
    expect(hasAnyModelKey()).toBe(true);
  });
});

describe("GLM through the LiteLLM proxy", () => {
  const glmOn = () => Object.assign(process.env, { USE_LITELM: "true", ANTHROPIC_API_KEY: "lk", ANTHROPIC_BASE_URL: "https://proxy.example/" });
  it("puts GLM after Gemini and leaves out Groq and OpenRouter", () => {
    glmOn();
    Object.assign(process.env, { GEMINI_API_KEY: "g", GEMINI_MODELS: "gem-a,gem-b", GROQ_API_KEY: "q", OPENROUTER_API_KEY: "o" });
    expect(modelChain()).toEqual(["gem-a", "gem-b", "glm:glm-5", "glm:glm-4-7", "glm:glm-4-7-flash"]);
  });
  it("takes GLM_MODELS, and counts the proxy key as a model key", () => {
    glmOn();
    process.env.GLM_MODELS = "glm-4-7-flash";
    expect(modelChain()).toEqual(["glm:glm-4-7-flash"]);
    expect(hasAnyModelKey()).toBe(true);
  });
  it("is off unless USE_LITELM is true", () => {
    Object.assign(process.env, { ANTHROPIC_API_KEY: "lk", ANTHROPIC_BASE_URL: "https://proxy.example" });
    expect(modelChain()).toEqual([]);
  });
  it("calls the proxy's chat completions with the bare GLM model name", async () => {
    glmOn();
    const fn = stubFetch(200, okChat);
    const r = await generateJson({ model: "glm:glm-5", system: "s", prompt: "p", timeoutMs: 1000 });
    expect(r.ok).toBe(true);
    const [url, init] = fn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://proxy.example/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer lk");
    expect(JSON.parse(String(init.body)).model).toBe("glm-5");
  });
});

describe("assistChain", () => {
  it("uses ASSIST_MODELS when set", () => {
    process.env.GEMINI_API_KEY = "g";
    process.env.ASSIST_MODELS = "gemini-3.5-flash, groq:x";
    expect(assistChain()).toEqual(["gemini-3.5-flash", "groq:x"]);
  });
  it("falls back to the normal chain", () => {
    process.env.GEMINI_API_KEY = "g";
    process.env.GEMINI_MODELS = "a";
    expect(assistChain()).toEqual(["a"]);
  });
});

describe("generateJson when the answer stalls mid-download", () => {
  it("reports a timeout instead of throwing", async () => {
    process.env.OPENROUTER_API_KEY = "ok";
    const stalled = new Response("{}", { status: 200 });
    Object.defineProperty(stalled, "text", { value: () => Promise.reject(new DOMException("The operation was aborted due to timeout", "TimeoutError")) });
    vi.stubGlobal("fetch", vi.fn(async () => stalled));
    const r = await generateJson({ model: "openrouter:slow/model:free", system: "s", prompt: "p", timeoutMs: 1000 });
    expect(r).toMatchObject({ ok: false, kind: "timeout" });
    vi.unstubAllGlobals();
  });
});

describe("generateJson on OpenAI-compatible providers", () => {
  it("calls Groq's chat completions in JSON mode with a bearer key", async () => {
    process.env.GROQ_API_KEY = "qk";
    const fetchFn = stubFetch(200, okChat);
    const res = await generateJson({ model: "groq:x", system: "sys", prompt: "hi", timeoutMs: 1000 });
    expect(res).toMatchObject({ ok: true, text: '{"a":1}', model: "groq:x" });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer qk");
    const body = JSON.parse(String(init.body));
    expect(body.model).toBe("x");
    expect(body.response_format).toEqual({ type: "json_object" });
    expect(body.messages).toEqual([
      { role: "system", content: "sys" },
      { role: "user", content: "hi" },
    ]);
  });
  it("calls OpenRouter with its attribution headers", async () => {
    process.env.OPENROUTER_API_KEY = "ok";
    const fetchFn = stubFetch(200, okChat);
    await generateJson({ model: "openrouter:y:free", system: "s", prompt: "p", timeoutMs: 1000 });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://openrouter.ai/api/v1/chat/completions");
    const h = init.headers as Record<string, string>;
    expect(h["X-Title"]).toBe("OAuth Launch Check");
    expect(h["HTTP-Referer"]).toMatch(/^https?:\/\//);
    expect(JSON.parse(String(init.body)).model).toBe("y:free");
  });
  it("maps 429 to rate and 503 to overloaded", async () => {
    process.env.GROQ_API_KEY = "qk";
    stubFetch(429, { error: { message: "slow down" } });
    expect(await generateJson({ model: "groq:x", system: "s", prompt: "p", timeoutMs: 1000 })).toMatchObject({ ok: false, kind: "rate" });
    stubFetch(503, {});
    expect(await generateJson({ model: "groq:x", system: "s", prompt: "p", timeoutMs: 1000 })).toMatchObject({ ok: false, kind: "overloaded" });
  });
  it("reports a timeout", async () => {
    process.env.GROQ_API_KEY = "qk";
    vi.stubGlobal("fetch", vi.fn(async () => {
      throw Object.assign(new Error("t"), { name: "TimeoutError" });
    }));
    expect(await generateJson({ model: "groq:x", system: "s", prompt: "p", timeoutMs: 1000 })).toMatchObject({ ok: false, kind: "timeout" });
  });
  it("reports a missing key instead of calling", async () => {
    const fetchFn = stubFetch(200, okChat);
    expect(await generateJson({ model: "openrouter:y", system: "s", prompt: "p", timeoutMs: 1000 })).toMatchObject({ ok: false, kind: "no-key" });
    expect(fetchFn).not.toHaveBeenCalled();
  });
  it("still sends bare model names to Gemini", async () => {
    process.env.GEMINI_API_KEY = "gk";
    const fetchFn = stubFetch(200, { candidates: [{ content: { parts: [{ text: "{}" }] }, finishReason: "STOP" }] });
    const res = await generateJson({ model: "gemini-3.5-flash", system: "s", prompt: "p", timeoutMs: 1000 });
    expect(res.ok).toBe(true);
    expect(String((fetchFn.mock.calls[0] as unknown as [string])[0])).toContain("generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent");
  });
});
