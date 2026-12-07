import { NextResponse } from "next/server";
import { z } from "zod";
import { checkIpLimit } from "@/lib/budget";
import { cors, preflight } from "@/lib/cors";
import { assistChain, generateJson } from "@/lib/llm";
import { buildDecidePrompt, DECIDE_SYSTEM, parseDecision } from "@/lib/setup-agent/prompt";
import { Snapshot } from "@/lib/setup-agent/types";

/**
 * The setup extension's model call. The prompt is built here, not by the caller, so this is not an open
 * proxy to the models. Nothing is stored. Secrets are redacted in the browser before the snapshot is sent.
 */
export const maxDuration = 60;

/** A page decision is small: a healthy model answers in a few seconds, so a stuck one is dropped quickly. */
const PER_MODEL_TIMEOUT_MS = 15_000;
const MAX_MODELS = 3;
const PER_10_MIN = 60;

const PlanStepIn = z.object({
  id: z.string().max(80),
  title: z.string().max(300),
  who: z.enum(["agent", "you", "provider"]),
  detail: z.string().max(3000),
  substeps: z.array(z.string().max(500)).max(30),
  links: z.array(z.string().max(500)).max(20),
  gate: z.string().max(40),
});
const Body = z.object({
  kind: z.literal("decide"),
  input: z.object({
    app: z.string().min(1).max(120),
    step: PlanStepIn.nullable(),
    profile: z.record(z.string().max(60), z.union([z.string().max(2000), z.array(z.string().max(500)).max(40)])),
    snapshot: Snapshot.refine((s) => JSON.stringify(s).length <= 13_000, "The page snapshot is too large."),
    done: z.array(z.string().max(300)).max(40),
  }),
});

export const POST = cors(async (req: Request) => {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, { status: 400 });
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const limit = await checkIpLimit(ip, "assist", PER_10_MIN);
  if (!limit.ok)
    return NextResponse.json(
      { error: `That's ${PER_10_MIN} agent steps in 10 minutes from your network. Try again after ${limit.resetAt.toISOString().slice(11, 16)} UTC.` },
      { status: 429 },
    );

  const { input } = parsed.data;
  const prompt = buildDecidePrompt(input);
  let retryInSec = 60;
  const tried: string[] = [];
  for (const model of assistChain().slice(0, MAX_MODELS)) {
    const res = await generateJson({ model, system: DECIDE_SYSTEM, prompt, timeoutMs: PER_MODEL_TIMEOUT_MS });
    if (res.ok) {
      const decision = parseDecision(res.text, input.snapshot);
      if (decision.handoff?.reason.includes("couldn't be read")) {
        tried.push(`${model}: unreadable answer`);
        continue;
      }
      return NextResponse.json({ decision, model });
    }
    tried.push(`${model}: ${res.kind}`);
    if (res.retryAfterSec) retryInSec = Math.max(retryInSec, res.retryAfterSec);
  }
  if (tried.length === 0) return NextResponse.json({ error: "No model key is set on this deployment." }, { status: 503 });
  return NextResponse.json(
    {
      error: `All free model quotas are used up right now. Try again in about ${Math.ceil(retryInSec / 60)} minutes.`,
      retryInSec,
      tried,
    },
    { status: 503 },
  );
});

export const OPTIONS = preflight;
