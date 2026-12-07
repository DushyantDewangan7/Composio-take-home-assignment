import { NextResponse } from "next/server";
import { getLibraryGuide } from "@/data/guides";
import { loadGeneratedGuide } from "@/lib/agent/runner";
import { cors, preflight } from "@/lib/cors";

/** A guide as JSON (checked library guide, or one the live agent wrote), for the setup extension. */
export const GET = cors(async (_req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params;
  const guide = getLibraryGuide(id) ?? (await loadGeneratedGuide(id));
  if (!guide) return NextResponse.json({ error: "No guide with that id. Generated guides are kept for 30 days." }, { status: 404 });
  return NextResponse.json({ guide });
});

export const OPTIONS = preflight;
