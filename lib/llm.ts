/**
 * One entry point for every model call: Gemini first, then Groq, then OpenRouter's free models.
 * A model reference is a bare Gemini model name ("gemini-3.5-flash") or "groq:<id>" / "openrouter:<id>".
 * One attempt per call, never a retry inside: the caller walks modelChain() on 429, 503 or timeout.
 */
import { generateJson as geminiGenerate, geminiModels, MAX_OUTPUT_TOKENS, type GeminiResult } from "./gemini";

export type ModelRef = string;
export type ModelResult = GeminiResult;

type Compat = "groq" | "openrouter" | "glm";

const COMPAT: Record<Compat, { url: string | (() => string); keyEnv: string; modelsEnv: string; defaults: string }> = {
  groq: {
    url: "https://api.groq.com/openai/v1/chat/completions",
    keyEnv: "GROQ_API_KEY",
    modelsEnv: "GROQ_MODELS",
    defaults: "openai/gpt-oss-120b",
  },
  openrouter: {
    url: "https://openrouter.ai/api/v1/chat/completions",
    keyEnv: "OPENROUTER_API_KEY",
    modelsEnv: "OPENROUTER_MODELS",
    defaults: "nvidia/nemotron-3-ultra-550b-a55b:free",
  },
  /** GLM through a LiteLLM proxy (USE_LITELM=true): OpenAI-compatible, keyed and addressed by the ANTHROPIC_* settings. */
  glm: {
    url: () => `${(process.env.ANTHROPIC_BASE_URL ?? "").replace(/\/+$/, "")}/v1/chat/completions`,
    keyEnv: "ANTHROPIC_API_KEY",
    modelsEnv: "GLM_MODELS",
    defaults: "glm-5,glm-4-7,glm-4-7-flash",
  },
};

const glmOn = () => process.env.USE_LITELM === "true" && Boolean(process.env.ANTHROPIC_API_KEY && process.env.ANTHROPIC_BASE_URL);

const list = (s: string) =>
  s
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

/**
 * Models to try, in order. With the GLM proxy on: Gemini first, then GLM as its backup, and nothing else.
 * Otherwise: Gemini, then Groq, then OpenRouter, for whichever keys are set.
 */
export function modelChain(): ModelRef[] {
  const out: ModelRef[] = process.env.GEMINI_API_KEY ? geminiModels() : [];
  if (glmOn()) return [...out, ...list(process.env.GLM_MODELS ?? COMPAT.glm.defaults).map((m) => `glm:${m}`)];
  for (const p of ["groq", "openrouter"] as const) {
    const c = COMPAT[p];
    if (process.env[c.keyEnv]) out.push(...list(process.env[c.modelsEnv] ?? c.defaults).map((m) => `${p}:${m}`));
  }
  return out;
}

/** The setup agent's per-page calls: ASSIST_MODELS (fast models first) when set, else the normal chain. */
export function assistChain(): ModelRef[] {
  return process.env.ASSIST_MODELS ? list(process.env.ASSIST_MODELS) : modelChain();
}

export function hasAnyModelKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || glmOn());
}

export function siteUrl(): string {
  return process.env.SITE_URL ?? (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "http://localhost:3000");
}

export async function generateJson(args: { model: ModelRef; system: string; prompt: string; timeoutMs: number }): Promise<ModelResult> {
  const m = /^(groq|openrouter|glm):(.+)$/.exec(args.model);
  if (!m) return geminiGenerate(args);
  const provider = m[1] as Compat;
  const c = COMPAT[provider];
  const model = args.model;
  const key = process.env[c.keyEnv];
  if (!key) return { ok: false, kind: "no-key", message: `${c.keyEnv} is not set`, ms: 0, model };
  const headers: Record<string, string> = { "Content-Type": "application/json", Authorization: `Bearer ${key}` };
  if (provider === "openrouter") {
    headers["HTTP-Referer"] = siteUrl();
    headers["X-Title"] = "OAuth Launch Check";
  }
  const t0 = Date.now();
  let res: Response;
  try {
    res = await fetch(typeof c.url === "function" ? c.url() : c.url, {
      method: "POST",
      headers,
      body: JSON.stringify({
        model: m[2],
        messages: [
          { role: "system", content: args.system },
          { role: "user", content: args.prompt },
        ],
        response_format: { type: "json_object" },
        temperature: 0.2,
        max_tokens: Math.min(MAX_OUTPUT_TOKENS, 8000),
      }),
      signal: AbortSignal.timeout(args.timeoutMs),
    });
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return {
      ok: false,
      kind: timeout ? "timeout" : "error",
      message: timeout ? `no answer within ${Math.round(args.timeoutMs / 1000)} s` : "network error",
      ms: Date.now() - t0,
      model,
    };
  }
  // The timeout also covers reading the answer: a slow model can stall mid-download, which must count as a timeout.
  let bodyText: string;
  try {
    bodyText = await res.text();
  } catch (e) {
    const timeout = e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
    return { ok: false, kind: timeout ? "timeout" : "error", message: timeout ? `no answer within ${Math.round(args.timeoutMs / 1000)} s` : "the answer broke off", ms: Date.now() - t0, model };
  }
  const ms = Date.now() - t0;
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    try {
      message = (JSON.parse(bodyText) as { error?: { message?: string } }).error?.message?.slice(0, 300) ?? message;
    } catch {
      /* not JSON */
    }
    const retry = Number(res.headers.get("retry-after"));
    const kind = res.status === 429 ? "rate" : res.status >= 500 ? "overloaded" : "error";
    return { ok: false, kind, status: res.status, retryAfterSec: Number.isFinite(retry) && retry > 0 ? retry : undefined, message, ms, model };
  }
  try {
    const j = JSON.parse(bodyText) as { choices?: { message?: { content?: string }; finish_reason?: string }[] };
    const choice = j.choices?.[0];
    const text = choice?.message?.content ?? "";
    if (!text) return { ok: false, kind: "error", message: `empty answer (finish reason: ${choice?.finish_reason ?? "none"})`, ms, model };
    const finishReason = choice?.finish_reason === "length" ? "MAX_TOKENS" : choice?.finish_reason === "stop" ? "STOP" : choice?.finish_reason;
    return { ok: true, text, ms, model, finishReason };
  } catch {
    return { ok: false, kind: "error", message: "answer was not JSON", ms, model };
  }
}
