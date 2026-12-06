import { NextResponse } from "next/server";
import { loadJob } from "@/lib/agent/runner";
import { toPublic } from "@/lib/agent/types";

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const job = await loadJob(id);
  if (!job) return NextResponse.json({ error: "This run does not exist or has expired (runs are kept for a day)." }, { status: 404 });
  return NextResponse.json(toPublic(job));
}
