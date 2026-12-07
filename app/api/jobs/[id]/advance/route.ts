import { NextResponse } from "next/server";
import { cors, preflight } from "@/lib/cors";
import { advanceJob } from "@/lib/agent/runner";
import { toPublic } from "@/lib/agent/types";

/** One step per request, so a slow step can never take the whole run down with it. */
export const maxDuration = 120;

export const POST = cors(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const job = await advanceJob(id);
  if (!job) return NextResponse.json({ error: "This run does not exist or has expired (runs are kept for a day)." }, { status: 404 });
  return NextResponse.json(toPublic(job));
});

export const OPTIONS = preflight;
