import { createHash } from "node:crypto";
import { getStore } from "./store";

/** Gemini free-tier quotas reset at midnight Pacific time. */
export function pacificDate(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(now);
}

export function hoursUntilPacificMidnight(now = new Date()): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    hour: "numeric",
    minute: "numeric",
    hourCycle: "h23",
  }).formatToParts(now);
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0);
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return Math.max(1, Math.ceil(24 - h - m / 60));
}

export function dailyBudget(): number {
  return Number(process.env.GEN_DAILY_BUDGET ?? 40) || 40;
}

/** Count one model attempt against today's budget. Returns false when the budget is used up. */
export async function takeModelAttempt(): Promise<{ ok: boolean; used: number; budget: number }> {
  const budget = dailyBudget();
  const used = await getStore().incr(`quota:gemini:${pacificDate()}`, 2 * 24 * 3600);
  return { ok: used <= budget, used, budget };
}

export async function modelAttemptsToday(): Promise<number> {
  return (await getStore().get<number>(`quota:gemini:${pacificDate()}`)) ?? 0;
}

/** Fixed 10-minute window per network. Raw IPs are never stored, only a hash. */
export async function checkIpLimit(ip: string, bucket = "rl", max?: number): Promise<{ ok: boolean; limit: number; resetAt: Date }> {
  const limit = max ?? (Number(process.env.GEN_IP_LIMIT ?? 6) || 6);
  const windowMs = 10 * 60 * 1000;
  const windowStart = Math.floor(Date.now() / windowMs) * windowMs;
  const key = `${bucket}:${createHash("sha256").update(ip).digest("hex").slice(0, 32)}:${windowStart}`;
  const n = await getStore().incr(key, 600);
  return { ok: n <= limit, limit, resetAt: new Date(windowStart + windowMs) };
}
