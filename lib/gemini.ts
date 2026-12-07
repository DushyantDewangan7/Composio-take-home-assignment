/**
 * Minimal Gemini REST client: one attempt per call, never a retry inside a request.
 * The caller decides what to do on a 429, a 503 or a timeout.
 */
export type GeminiResult =
  | {
      ok: true;
      text: string;
      ms: number;
      model: string;
      /** Why the model stopped. "MAX_TOKENS" means the text was cut off at the output limit. */
      finishReason?: string;
    }
  | {
      ok: false;
      kind: "rate" | "overloaded" | "timeout" | "error" | "no-key";
      status?: number;
      /** From the 429 body's RetryInfo when Google sends one. */
      retryAfterSec?: number;
      /** "per-minute" / "per-day" when the 429 body names the quota. */
      quota?: string;
      message: string;
      ms: number;
      model: string;
    };

/** Output limit per call. On thinking models, thinking tokens count toward it too. */
export const MAX_OUTPUT_TOKENS = 12000;

/** Gemini models in fallback order (lib/llm.ts adds Groq and OpenRouter after them). */
export function geminiModels(): string[] {
  return (process.env.GEMINI_MODELS ?? "gemini-3.8-flash,gemini-3.5-flash,gemini-3.5-flash-lite")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);
}

export async function generateJson(args: {
  model: string;
  system: string;
  prompt: string;
  timeoutMs: number;
}): Promise<GeminiResult> {
  const key = process.env.GEMINI_API_KEY;
  const t0 = Date.now();
  const model = args.model;
  if (!key) return { ok: false, kind: "no-key", message: "GEMINI_API_KEY is not set", ms: 0, model };
  const generationConfig: Record<string, unknown> = {
    responseMimeType: "application/json",
    temperature: 0.2,
    maxOutputTokens: MAX_OUTPUT_TOKENS,
  };
  if (process.env.GEMINI_THINKING_LEVEL) generationConfig.thinkingConfig = { thinkingLevel: process.env.GEMINI_THINKING_LEVEL };
  let res: Response;
  try {
    res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: args.system }] },
        contents: [{ role: "user", parts: [{ text: args.prompt }] }],
        generationConfig,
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
  const ms = Date.now() - t0;
  const bodyText = await res.text();
  if (!res.ok) {
    let message = `HTTP ${res.status}`;
    let retryAfterSec: number | undefined;
    let quota: string | undefined;
    try {
      const j = JSON.parse(bodyText) as { error?: { message?: string; details?: Record<string, unknown>[] } };
      message = j.error?.message?.slice(0, 300) ?? message;
      for (const d of j.error?.details ?? []) {
        const delay = d.retryDelay;
        if (typeof delay === "string") retryAfterSec = Math.ceil(parseFloat(delay));
        const violations = d.violations as { quotaId?: string }[] | undefined;
        const id = violations?.[0]?.quotaId ?? "";
        if (/PerDay/i.test(id)) quota = "per-day";
        else if (/PerMinute/i.test(id)) quota = "per-minute";
      }
    } catch {
      /* body was not JSON */
    }
    // 500 and 503 both move down the model chain (Google's advice for either); the status is kept for the message.
    const kind = res.status === 429 ? "rate" : res.status === 503 || res.status === 500 ? "overloaded" : "error";
    return { ok: false, kind, status: res.status, retryAfterSec, quota, message, ms, model };
  }
  try {
    const j = JSON.parse(bodyText) as {
      candidates?: { content?: { parts?: { text?: string; thought?: boolean }[] }; finishReason?: string }[];
    };
    const cand = j.candidates?.[0];
    const text = (cand?.content?.parts ?? [])
      .filter((p) => !p.thought)
      .map((p) => p.text ?? "")
      .join("");
    if (!text) return { ok: false, kind: "error", message: `empty answer (finish reason: ${cand?.finishReason ?? "none"})`, ms, model };
    return { ok: true, text, ms, model, finishReason: cand?.finishReason };
  } catch {
    return { ok: false, kind: "error", message: "answer was not JSON", ms, model };
  }
}
