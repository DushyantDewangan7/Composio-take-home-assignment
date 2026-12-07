import { NextResponse } from "next/server";
import { dailyBudget, modelAttemptsToday } from "@/lib/budget";
import { modelChain } from "@/lib/llm";
import { getStore } from "@/lib/store";

/** Which keys are configured (yes/no only) and today's model budget. Makes no model call. */
export async function GET() {
  const store = getStore();
  let storeOk = true;
  try {
    await store.set("health:ping", Date.now(), 60);
  } catch {
    storeOk = false;
  }
  return NextResponse.json({
    store: { kind: store.kind, ok: storeOk },
    keys: {
      gemini: Boolean(process.env.GEMINI_API_KEY),
      groq: Boolean(process.env.GROQ_API_KEY),
      openrouter: Boolean(process.env.OPENROUTER_API_KEY),
      tavily: Boolean(process.env.TAVILY_API_KEY),
      jina: Boolean(process.env.JINA_API_KEY),
      composio: Boolean(process.env.COMPOSIO_API_KEY),
    },
    models: modelChain(),
    modelAttemptsToday: storeOk ? await modelAttemptsToday() : null,
    dailyBudget: dailyBudget(),
  });
}
