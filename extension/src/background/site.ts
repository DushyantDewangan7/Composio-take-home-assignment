/** A run prepared from a guide page on our site: which guide, which path, and which console to open. */
export interface Prepared {
  app: string;
  guideId: string;
  useCaseId?: string;
  consoleUrl: string;
}

/** Only our own site may prepare a run. */
export const SITE_ORIGINS = ["https://composiotakehomeassignment.vercel.app", "http://localhost:3000"];

const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() && v.length <= max ? v.trim() : null);

/** Checks a siteStart message and who sent it; anything off returns null and is ignored. */
export function parseSiteStart(msg: unknown, senderUrl: string | undefined): Prepared | null {
  let origin = "";
  try {
    origin = new URL(senderUrl ?? "").origin;
  } catch {
    return null;
  }
  if (!SITE_ORIGINS.includes(origin) || !msg || typeof msg !== "object") return null;
  const m = msg as Record<string, unknown>;
  const app = str(m.app, 120);
  const guideId = str(m.guideId, 120);
  const consoleUrl = str(m.consoleUrl, 2000);
  if (m.type !== "siteStart" || !app || !guideId || !consoleUrl) return null;
  try {
    if (new URL(consoleUrl).protocol !== "https:") return null;
  } catch {
    return null;
  }
  const useCaseId = str(m.useCaseId, 120);
  return { app, guideId, consoleUrl, ...(useCaseId ? { useCaseId } : {}) };
}
