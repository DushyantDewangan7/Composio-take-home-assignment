import { NextResponse } from "next/server";
import { cors, preflight } from "@/lib/cors";
import { z } from "zod";
import { ALIASES, getLibraryGuide } from "@/data/guides";
import { checkIpLimit } from "@/lib/budget";
import { Access, WhoConnects } from "@/lib/guide-schema";
import { matchLibraryId, parseAppInput, pickUseCaseForTask, slugify } from "@/lib/match";
import { createJob, type IndexEntry } from "@/lib/agent/runner";
import { msg } from "@/lib/agent/errors";
import { publicUrlProblem } from "@/lib/reader";
import { getStore } from "@/lib/store";

const Body = z.object({
  input: z.string().trim().min(2, "Type an app name or website.").max(200),
  whoConnects: WhoConnects,
  access: Access.default("read"),
  task: z.string().max(200).default(""),
  /** Skip the library and the cache: watch the agent build a guide from scratch. */
  force: z.boolean().default(false),
});

export const POST = cors(async (req: Request) => {
  const parsed = Body.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Bad request" }, { status: 400 });
  const body = parsed.data;

  // A typed address must be a public website: the agent reads it from this server.
  const typed = parseAppInput(body.input);
  if (typed.url && publicUrlProblem(typed.url))
    return NextResponse.json(
      { error: "That address is not a public website. Type the app's name, or its public website (for example miro.com)." },
      { status: 400 },
    );

  if (!body.force) {
    const libId = matchLibraryId(body.input, ALIASES);
    const lib = libId ? getLibraryGuide(libId) : undefined;
    if (lib) {
      const pick = pickUseCaseForTask(lib, body.whoConnects, body.task, body.access);
      return NextResponse.json({ kind: "library", id: lib.id, uc: pick.useCase.id, reason: pick.reason });
    }
    const slug = slugify(typed.name);
    const cached = await getStore().get<Partial<IndexEntry>>(`idx:${slug}`);
    // Only these fields: older entries may still carry another visitor's free-text task.
    if (cached?.guideId)
      return NextResponse.json({
        kind: "cached",
        guideId: cached.guideId,
        builtOn: cached.builtOn,
        whoConnects: cached.whoConnects,
        access: cached.access,
      });
  }

  // Each step runs in its own request; on Vercel those can land on different instances.
  if (process.env.VERCEL && getStore().kind === "memory")
    return NextResponse.json(
      { error: "Live guides are switched off on this deployment: it has no Redis to keep a run between steps. The checked guides below still work." },
      { status: 503 },
    );

  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || req.headers.get("x-real-ip") || "local";
  const limit = await checkIpLimit(ip);
  if (!limit.ok) return NextResponse.json({ error: msg.ipLimit(limit.limit, limit.resetAt) }, { status: 429 });

  const job = await createJob(body);
  return NextResponse.json({ kind: "job", jobId: job.id });
});

export const OPTIONS = preflight;
