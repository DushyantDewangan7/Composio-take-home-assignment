import { createHash } from "node:crypto";
import { readPage } from "../reader";
import { getStore } from "../store";
import type { SearchHit, VideoHit } from "./types";

const WEEK = 7 * 24 * 3600;

const KEYWORDS = [
  "oauth", "client id", "client_id", "client secret", "redirect", "callback", "scope", "permission",
  "review", "approval", "approve", "verification", "verify", "marketplace", "distribution", "distribute",
  "install", "rate limit", "token", "expire", "refresh", "test user", "privacy policy", "security assessment",
  "publish", "production", "sandbox", "consent", "app directory", "listing",
];

/**
 * Docs sites put hundreds of sidebar links before the article ("Add permission scopes", "OAuth"...).
 * Those lines match every keyword and would fill the budget, so drop lines that are only links or images.
 */
export function stripNavigation(text: string): string {
  const LINK = /!?\[[^\]]*\]\([^)]*\)/g;
  return text
    .split("\n")
    .filter((line) => {
      const t = line.trim();
      if (!t) return true;
      const links = t.match(LINK)?.length ?? 0;
      if (links === 0) return true;
      const rest = t.replace(LINK, "").replace(/^([*+-]|\d+\.)\s*/, "").replace(/[\s|>#*_-]+/g, "");
      // A line that is nothing but links, or links with a few characters of glue, is navigation.
      return rest.length > 25 * links;
    })
    .join("\n")
    .replace(/\n{3,}/g, "\n\n");
}

/** Keep the parts of a page that talk about OAuth, review and limits. */
export function trimToKeywords(text: string, perPage = 9000, window = 700): string {
  if (text.length <= perPage) return text;
  const lower = text.toLowerCase();
  const ranges: [number, number][] = [];
  for (const k of KEYWORDS) {
    let i = lower.indexOf(k);
    while (i >= 0 && ranges.length < 400) {
      ranges.push([Math.max(0, i - window / 2), Math.min(text.length, i + window / 2)]);
      i = lower.indexOf(k, i + k.length + window / 2);
    }
  }
  if (ranges.length === 0) return text.slice(0, perPage);
  ranges.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const r of ranges) {
    const last = merged[merged.length - 1];
    if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
    else merged.push([r[0], r[1]]);
  }
  let out = "";
  for (const [a, b] of merged) {
    // Snap to whitespace so quotes are not cut mid-word.
    const start = text.lastIndexOf(" ", a) + 1 || a;
    const endSpace = text.indexOf(" ", b);
    const piece = text.slice(start, endSpace < 0 ? b : endSpace);
    if (out.length + piece.length > perPage) break;
    out += (out ? "\n[…]\n" : "") + piece;
  }
  return out;
}

/** Read one page (7-day cache), returning the trimmed text the model will see. */
export async function readTrimmed(url: string): Promise<{ ok: true; title: string; text: string; cached: boolean } | { ok: false; reason: string }> {
  const store = getStore();
  const key = `page:${createHash("sha1").update(url).digest("hex")}`;
  const hit = await store.get<{ title: string; text: string }>(key);
  if (hit) return { ok: true, ...hit, cached: true };
  const r = await readPage(url, 15000);
  if (!r.ok) return { ok: false, reason: r.reason };
  const value = { title: r.title.slice(0, 200), text: trimToKeywords(stripNavigation(r.text)) };
  await store.set(key, value, WEEK);
  return { ok: true, ...value, cached: false };
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const CHANNEL_SUFFIXES = ["", "developers", "fordevelopers", "developer", "dev", "devs", "api", "hq", "academy", "platform", "official"];

/**
 * A channel is the provider's only when its name (or @handle) is exactly the app's
 * name, or the name plus a developer suffix ("Slack Developers"), or Composio's.
 * "Notion Mastery", "Xbox Tutorials" or "Fayyaz Ahmed | Shopify Developer" are not.
 */
export function isOfficialChannel(appToken: string, names: string[]): boolean {
  if (appToken.length <= 2) return false;
  return names.map(norm).some((n) => n === "composio" || CHANNEL_SUFFIXES.some((s) => n === appToken + s));
}

/** Confirm YouTube candidates exist and allow embedding, via oEmbed. Returns at most `max`. */
export async function verifyVideos(hits: SearchHit[], appName: string, max = 2): Promise<VideoHit[]> {
  const ids = [
    ...new Set(
      hits
        .map((h) => /(?:v=|youtu\.be\/|\/shorts\/)([A-Za-z0-9_-]{11})/.exec(h.url)?.[1])
        .filter((x): x is string => Boolean(x)),
    ),
  ].slice(0, 5);
  const token = norm(appName);
  const results = await Promise.all(
    ids.map(async (id) => {
      try {
        const res = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(`https://www.youtube.com/watch?v=${id}`)}&format=json`,
          { signal: AbortSignal.timeout(6000) },
        );
        if (!res.ok) return null;
        const j = (await res.json()) as { title?: string; author_name?: string; author_url?: string };
        const channel = j.author_name ?? "Unknown channel";
        const handle = /youtube\.com\/@([A-Za-z0-9._-]+)/i.exec(j.author_url ?? "")?.[1] ?? "";
        return {
          youtubeId: id,
          title: j.title ?? "Untitled video",
          channel,
          official: isOfficialChannel(token, [channel, handle]),
        } satisfies VideoHit;
      } catch {
        return null;
      }
    }),
  );
  return results.filter((v): v is VideoHit => v !== null).slice(0, max);
}
