import type { Quantity } from "./guide-schema";

/**
 * Convert a wait, exactly as the source wrote it, into calendar days.
 * Business days are multiplied by 1.4 (5 working days per 7) and rounded up.
 * A missing number ("several weeks") stays unknown: null.
 */
export function toDays(q: Quantity | null | undefined): number | null {
  if (!q || q.value === null || q.value === undefined) return null;
  switch (q.unit) {
    case "minutes":
      return q.value / 1440;
    case "hours":
      return q.value / 24;
    case "days":
      return q.value;
    case "business-days":
      return Math.ceil(q.value * 1.4);
    case "weeks":
      return q.value * 7;
  }
}

/** When two official pages give different upper bounds, the larger one wins. */
export function largerBound(a: Quantity | null, b: Quantity | null): Quantity | null {
  const da = toDays(a);
  const db = toDays(b);
  if (da === null) return db === null ? null : b;
  if (db === null) return a;
  return db > da ? b : a;
}

/** Float noise from unit conversion (5 / 24 * 24) must not push a whole number up or down a step. */
const EPS = 1e-9;
const up = (x: number) => Math.ceil(x - EPS);
const down = (x: number) => Math.floor(x + EPS);

/**
 * An upper bound in words. It always rounds up, so the text never shows a shorter wait than
 * the number the difficulty rung was computed from. Weeks only for whole weeks: "15 days", not "2 weeks".
 */
export function formatDays(days: number): string {
  if (days <= 0) return "0 days";
  if (days < 1) {
    const hours = Math.max(1, up(days * 24));
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  const d = up(days);
  if (d < 14 || d % 7 !== 0) return `${d} day${d === 1 ? "" : "s"}`;
  return `${d / 7} weeks`;
}

/**
 * A wait range in words. A missing or zero minimum is an upper bound only: "up to 6 weeks".
 * Both ends use one unit, picked from the maximum; the minimum rounds down and the maximum up,
 * so the minimum never prints above the maximum: "2–4 hours", "14–17 days", "2–10 weeks".
 */
export function formatDayRange(min: number | null, max: number | null): string {
  if (max === null) return min === null ? "unknown" : `at least ${formatDays(min)}`;
  // A source that gives the numbers the wrong way round still means "no longer than the larger one".
  const hi = min === null ? max : Math.max(min, max);
  const lo = min === null ? 0 : Math.min(min, max);
  if (hi <= 0) return "same day";
  if (lo <= 0) return `up to ${formatDays(hi)}`;
  let a: number;
  let b: number;
  let unit: string;
  if (hi <= 1) {
    a = down(lo * 24);
    b = Math.max(1, up(hi * 24));
    unit = "hours";
  } else {
    a = down(lo);
    b = up(hi);
    unit = "days";
    if (b >= 14 && a % 7 === 0 && b % 7 === 0) {
      a /= 7;
      b /= 7;
      unit = "weeks";
    }
  }
  if (a <= 0) return `up to ${formatDays(hi)}`;
  if (a >= b) return formatDays(hi);
  return `${a}–${b} ${unit}`;
}

export function formatMinutes(min: number, max: number): string {
  const one = (m: number) => {
    if (m < 60) return `${Math.round(m)} min`;
    const h = m / 60;
    return `${Number.isInteger(h) ? h : h.toFixed(1)} h`;
  };
  if (min === max) return one(max);
  if (max < 60) return `${Math.round(min)}–${Math.round(max)} min`;
  return `${one(min)} to ${one(max)}`;
}
