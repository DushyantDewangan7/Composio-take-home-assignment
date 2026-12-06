"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { Circle, CircleCheck, CircleExclamationPoint, CircleX, FileText, Hourglass, LoaderCircle, RotateCcwClock } from "lucide-react";
import { STEP_LABELS, STEP_NAMES, type PublicJob, type StepName } from "@/lib/agent/types";
import { AppLogo } from "./AppLogo";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const STATE_ICON = {
  pending: Circle,
  running: LoaderCircle,
  waiting: Hourglass,
  ok: CircleCheck,
  cached: RotateCcwClock,
  warn: CircleExclamationPoint,
  failed: CircleX,
} as const;

export function LiveRun({ jobId }: { jobId: string }) {
  const router = useRouter();
  const [job, setJob] = useState<PublicJob | null>(null);
  const [netError, setNetError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [startedAt] = useState(() => Date.now());
  const [stepStartedAt, setStepStartedAt] = useState(() => Date.now());
  const alive = useRef(true);
  const looping = useRef(false);

  const call = useCallback(
    async (method: "GET" | "POST") => {
      const res = await fetch(method === "GET" ? `/api/jobs/${jobId}` : `/api/jobs/${jobId}/advance`, { method });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw Object.assign(new Error(j.error ?? `HTTP ${res.status}`), { status: res.status });
      // Waits are timed from the server's countdown, not by comparing clocks.
      const out = j as PublicJob & { busy?: boolean; retryInMs?: number };
      if (out.status === "waiting" && typeof out.retryInMs === "number") out.waitUntil = Date.now() + out.retryInMs;
      return out;
    },
    [jobId],
  );

  const loop = useCallback(async () => {
    if (looping.current) return;
    looping.current = true;
    setNetError(null);
    try {
      let j = await call("GET");
      if (!alive.current) return;
      setJob(j);
      let idle = 1000;
      while (alive.current && (j.status === "running" || j.status === "waiting")) {
        if (j.status === "waiting" && j.waitUntil && j.waitUntil > Date.now()) {
          await sleep(Math.min(1000, j.waitUntil - Date.now()));
          continue;
        }
        const prev = j;
        j = await call("POST");
        if (!alive.current) return;
        setJob(j);
        // No progress (another tab holds this step, or the clock is ahead): back off instead of hammering the server.
        const moved = j.stepIndex !== prev.stepIndex || j.log.length !== prev.log.length || j.status !== prev.status;
        if (!moved || j.busy) {
          await sleep(idle);
          idle = Math.min(idle * 2, 5000);
        } else {
          idle = 1000;
          setStepStartedAt(Date.now());
        }
      }
      if (j.status === "done" && j.guideId) {
        router.refresh();
        await sleep(1400);
        if (alive.current) router.push(`/g/${j.guideId}`);
      }
    } catch (e) {
      if ((e as { status?: number }).status === 404) setMissing(true);
      else setNetError((e as Error).message);
    } finally {
      looping.current = false;
    }
  }, [call, router]);

  useEffect(() => {
    alive.current = true;
    loop();
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, [loop]);

  const running = job && (job.status === "running" || job.status === "waiting");
  const current: StepName | null = running ? STEP_NAMES[job.stepIndex] : null;
  const waitingSec = job?.status === "waiting" && job.waitUntil ? Math.max(0, Math.ceil((job.waitUntil - now) / 1000)) : 0;
  const stateOf = (name: StepName) => {
    if (name === current) return job?.status === "waiting" ? "waiting" : "running";
    const entry = job ? [...job.log].reverse().find((l) => l.name === name) : undefined;
    return entry?.status ?? "pending";
  };
  const name = job?.app?.name ?? job?.input ?? "";
  const statusLine = !job
    ? "Loading the run"
    : job.status === "done"
      ? "Guide ready"
      : job.status === "failed"
        ? `Stopped at: ${job.error ? STEP_LABELS[job.error.step] : "a step"}`
        : `Step ${job.stepIndex + 1} of ${STEP_NAMES.length}: ${STEP_LABELS[STEP_NAMES[job.stepIndex]]}`;

  async function startOver() {
    if (!job) return;
    const res = await fetch("/api/jobs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ input: job.input, whoConnects: job.whoConnects, access: job.access, task: job.task, force: true }),
    });
    const j = await res.json();
    if (!res.ok) setNetError(j.error ?? `HTTP ${res.status}`);
    else if (j.kind === "job") router.push(`/generate/${j.jobId}`);
  }

  if (missing)
    return (
      <div className="live">
        <div className="live-head">
          <CircleX size={28} strokeWidth={1.5} aria-hidden="true" />
          <h1>Run not found</h1>
        </div>
        <p className="live-sub">
          This run does not exist or has expired: runs are kept for a day. <Link href="/#check">Start a new one</Link>.
        </p>
      </div>
    );

  return (
    <div className="live">
      <div className="live-head">
        <AppLogo name={name || "?"} slug={job?.toolkitSlug} size={64} eager />
        <h1>{job ? `Writing a guide for ${name}` : "Loading the run"}</h1>
      </div>
      {job && (
        <p className="live-sub">
          {job.whoConnects === "team" ? "Only your team connects" : "Your customers connect"},{" "}
          {job.access === "read" ? "read only" : job.access === "write" ? "write" : "read and write"}
          {job.task ? <>, to &ldquo;{job.task}&rdquo;</> : null}. Each step runs as its own request, so a slow step cannot take
          the run down.
        </p>
      )}

      <p className="hint" style={{ marginTop: 6 }}>
        Progress is saved after every step. If you close this tab the run pauses; open this link again within a day to pick it up.
      </p>
      <div className="progress" aria-hidden="true">
        {STEP_NAMES.map((n) => (
          <i key={n} className={stateOf(n) === "waiting" ? "running" : stateOf(n)} />
        ))}
      </div>
      <p className="progress-meta">
        {statusLine}
        {running ? `, ${Math.floor((now - startedAt) / 1000)} s so far` : ""}
      </p>
      <p className="sr-only" role="status">
        {statusLine}
      </p>

      <ol className="live-steps">
        {STEP_NAMES.map((n) => {
          const state = stateOf(n);
          const Icon = STATE_ICON[state];
          const entry = job ? [...job.log].reverse().find((l) => l.name === n) : undefined;
          const isCurrent = n === current;
          return (
            <li key={n} className={`live-step live-step-${state}`}>
              <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
              <span className="live-label">{STEP_LABELS[n]}</span>
              <span className="live-time">
                {isCurrent
                  ? state === "waiting"
                    ? `Waiting ${waitingSec} s`
                    : `${Math.floor((now - stepStartedAt) / 1000)} s`
                  : entry
                    ? entry.status === "cached"
                      ? "From cache"
                      : `${(entry.ms / 1000).toFixed(1)} s`
                    : ""}
              </span>
              {entry && !isCurrent && <p className="live-note">{entry.note}</p>}
              {isCurrent && job?.notice && <p className="live-note">{job.notice.message}</p>}
            </li>
          );
        })}
      </ol>

      {job && job.pages.length > 0 && (
        <div className="live-block">
          <p className="sub-h">
            <FileText size={14} strokeWidth={1.75} aria-hidden="true" />
            Pages the agent is reading
          </p>
          <ul className="live-pages">
            {job.pages.map((p) => (
              <li key={p.id}>
                <span className="hint">{p.id}</span>
                <a href={p.url}>{p.title}</a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {job?.status === "done" && job.guideId && (
        <div className="note live-block" role="status">
          <CircleCheck size={16} strokeWidth={1.75} aria-hidden="true" />
          <p>
            Guide ready. Opening it now, or <Link href={`/g/${job.guideId}`}>open it yourself</Link>.
          </p>
        </div>
      )}

      {job?.status === "failed" && job.error && (
        <div className="note note-stop live-block" role="alert">
          <CircleX size={16} strokeWidth={1.75} aria-hidden="true" />
          <div className="note-body">
            <p className="note-title">Stopped at &ldquo;{STEP_LABELS[job.error.step]}&rdquo;</p>
            <p>{job.error.message}</p>
            <div className="actions">
              {job.guideId && (
                <Link className="btn btn-sm btn-primary" href={`/g/${job.guideId}`}>
                  Open the partial guide
                </Link>
              )}
              <button type="button" className="btn btn-sm" onClick={startOver}>
                Start a new run
              </button>
              <Link className="btn btn-sm" href="/#library">
                See the checked guides
              </Link>
            </div>
          </div>
        </div>
      )}

      {netError && (
        <div className="note note-stop live-block" role="alert">
          <CircleX size={16} strokeWidth={1.75} aria-hidden="true" />
          <div className="note-body">
            <p className="note-title">Lost contact with the server</p>
            <p>{netError}. Your progress is saved on the server.</p>
            <div className="actions">
              <button type="button" className="btn btn-sm" onClick={() => loop()}>
                Retry from this step
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
