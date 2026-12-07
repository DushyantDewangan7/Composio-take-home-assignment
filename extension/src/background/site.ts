/** A run prepared from a guide page on our site: which guide, which path, and which console to open. */
export interface Prepared {
  app: string;
  guideId: string;
  useCaseId?: string;
  consoleUrl: string;
  /** The site the button was clicked on: the guide (and the agent's model calls) come from there. */
  site: string;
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
  return { app, guideId, consoleUrl, site: origin, ...(useCaseId ? { useCaseId } : {}) };
}

interface InjectApi {
  tabs: { query(q: { url: string[] }): Promise<{ id?: number }[]> };
  scripting: { executeScript(o: { target: { tabId: number }; files: string[] }): Promise<unknown> };
}

/**
 * Declared content scripts only reach pages opened after the install, but the person usually installs from a
 * guide tab that is still open. Load the helper into those tabs so their button appears without a reload.
 */
export async function injectSiteHelper(api: InjectApi): Promise<number> {
  const tabs = await api.tabs.query({ url: SITE_ORIGINS.map((o) => `${o}/*`) });
  let n = 0;
  for (const t of tabs) {
    if (t.id == null) continue;
    try {
      await api.scripting.executeScript({ target: { tabId: t.id }, files: ["site.js"] });
      n++;
    } catch {
      /* the tab closed or can't be scripted: it gets the helper on its next load */
    }
  }
  return n;
}
