import type { Guide } from "../../../lib/guide-schema";
import type { DecideInput } from "../../../lib/setup-agent/prompt";
import type { Decision } from "../../../lib/setup-agent/types";

/** Calls to the OAuth Launch Check site. Errors carry the site's own message. */

export const DEFAULT_SITE = "https://composiotakehomeassignment.vercel.app";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call<T>(site: string, path: string, init?: RequestInit): Promise<T> {
  // The site's functions stop at 60 s; never wait longer than that, or a dropped connection freezes the run.
  const res = await fetch(`${site.replace(/\/$/, "")}${path}`, {
    signal: AbortSignal.timeout(75_000),
    ...init,
    headers: { "Content-Type": "application/json", ...(init?.headers ?? {}) },
  }).catch((e: Error) => {
    throw new Error(e.name === "TimeoutError" ? "The site took too long to answer." : `Couldn't reach the site (${e.message}).`);
  });
  const j = (await res.json().catch(() => ({}))) as T & { error?: string; retryInSec?: number };
  if (!res.ok) throw Object.assign(new Error(j.error ?? `HTTP ${res.status}`), { status: res.status, retryInSec: j.retryInSec });
  return j;
}

export type StartResult = { kind: "guide"; guideId: string; useCaseId?: string } | { kind: "job"; jobId: string };

export async function startPlan(
  site: string,
  body: { input: string; whoConnects: "team" | "customers"; access: "read" | "write" | "readwrite"; task: string },
): Promise<StartResult> {
  const j = await call<{ kind: string; id?: string; uc?: string; guideId?: string; jobId?: string }>(site, "/api/jobs", {
    method: "POST",
    body: JSON.stringify(body),
  });
  if (j.kind === "library" && j.id) return { kind: "guide", guideId: j.id, useCaseId: j.uc };
  if (j.kind === "cached" && j.guideId) return { kind: "guide", guideId: j.guideId };
  if (j.kind === "job" && j.jobId) return { kind: "job", jobId: j.jobId };
  throw new Error("The site gave an answer the extension doesn't understand.");
}

interface PublicJob {
  status: "running" | "waiting" | "done" | "failed";
  stepIndex: number;
  totalSteps: number;
  guideId?: string;
  retryInMs?: number;
  busy?: boolean;
  log: { name: string; status: string; note: string }[];
  notice?: { message: string };
}

/** Drive the live guide writer to the end, the same way the site's run page does. Returns the guide id. */
export async function pollJob(site: string, jobId: string, onProgress: (note: string) => void): Promise<string> {
  let j = await call<PublicJob>(site, `/api/jobs/${jobId}`);
  let idle = 1000;
  while (j.status === "running" || j.status === "waiting") {
    if (j.status === "waiting" && j.retryInMs) {
      await sleep(Math.min(j.retryInMs, 15000));
    }
    const prev = j;
    j = await call<PublicJob>(site, `/api/jobs/${jobId}/advance`, { method: "POST" });
    const last = j.log.at(-1);
    onProgress(`Writing the plan: step ${Math.min(j.stepIndex + 1, j.totalSteps)} of ${j.totalSteps}${last ? ` (${last.note})` : ""}`);
    const moved = j.stepIndex !== prev.stepIndex || j.log.length !== prev.log.length || j.status !== prev.status;
    if (!moved || j.busy) {
      await sleep(idle);
      idle = Math.min(idle * 2, 5000);
    } else idle = 1000;
  }
  if (j.guideId) return j.guideId;
  throw new Error(j.notice?.message ?? "The live agent couldn't write a guide for this app.");
}

export async function getGuide(site: string, id: string): Promise<Guide> {
  return (await call<{ guide: Guide }>(site, `/api/guides/${encodeURIComponent(id)}`)).guide;
}

export async function assist(site: string, input: DecideInput): Promise<{ decision: Decision; model: string }> {
  return call(site, "/api/assist", { method: "POST", body: JSON.stringify({ kind: "decide", input }) });
}
