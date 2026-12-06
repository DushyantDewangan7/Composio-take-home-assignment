import { lookup as dnsLookup, type LookupAddress } from "node:dns";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP } from "node:net";
import zlib from "node:zlib";

/**
 * Reads a public web page as text. Jina Reader first (handles JavaScript-rendered
 * docs), then a plain fetch with tags stripped. The same reader is used by the live
 * agent and by scripts/verify-library.ts, so quotes are matched against the same text.
 *
 * URLs can come from a visitor (a typed website), from search results or from
 * Composio's pages, so every read is limited to public web pages: http(s) on the
 * default ports, a public host name that resolves only to public addresses (checked
 * on the connection itself, so DNS rebinding cannot swap it), at most 3 redirects,
 * each checked again, and a capped body.
 */
export type ReadResult =
  | { ok: true; url: string; title: string; text: string; via: "jina" | "direct" }
  | { ok: false; url: string; reason: string };

const NOT_PUBLIC = "not a public web page";
const MAX_HTML_BYTES = 1_000_000;
const MAX_JINA_BYTES = 2_000_000;
const MAX_REDIRECTS = 3;
const USER_AGENT = "oauth-launch-check/0.1 (docs reader)";
/** Titles of "not found" pages that still answer HTTP 200 (soft 404s). */
const NOT_FOUND_TITLE = /^(page )?not found\b|\b404\b|page (could not be|cannot be|can't be) found/i;

export async function readPage(url: string, timeoutMs = 15000): Promise<ReadResult> {
  if (publicUrlProblem(url)) return { ok: false, url, reason: NOT_PUBLIC };
  const jina = await viaJina(url, timeoutMs);
  if (jina.ok) return jina;
  const direct = await viaDirect(url, timeoutMs);
  if (direct.ok) return direct;
  return { ok: false, url, reason: `${jina.reason}; direct fetch: ${direct.reason}` };
}

/** Host names that never point at a public web page. */
const PRIVATE_SUFFIX = /(^|\.)(localhost|local|localdomain|internal|intranet|lan|home|corp|private|test|invalid|example|onion|arpa)$/i;

/** True for a host name a visitor may point the reader at: a dotted public name, not an IP literal. */
export function isPublicHostname(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (!h || isIP(h)) return false;
  if (!h.includes(".") || !/^[a-z0-9.-]+$/.test(h)) return false;
  return !PRIVATE_SUFFIX.test(h);
}

/** Null when the URL is a public http(s) page on a default port; otherwise why not. */
export function publicUrlProblem(raw: string): string | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return "not a valid web address";
  }
  if (u.protocol !== "https:" && u.protocol !== "http:") return "not an http(s) address";
  if (u.username || u.password) return "address carries a user name or password";
  if (u.port && u.port !== "80" && u.port !== "443") return "address uses a non-standard port";
  if (!isPublicHostname(u.hostname)) return "not a public host name";
  return null;
}

const BLOCKED_V4 = new BlockList();
for (const [net, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 3],
] as const)
  BLOCKED_V4.addSubnet(net, prefix, "ipv4");
const BLOCKED_V6 = new BlockList();
BLOCKED_V6.addAddress("::", "ipv6");
BLOCKED_V6.addAddress("::1", "ipv6");
for (const [net, prefix] of [
  ["64:ff9b::", 96], // NAT64: can reach IPv4 inside the network
  ["100::", 64],
  ["2001:db8::", 32],
  ["2002::", 16], // 6to4 embeds an IPv4 address
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const)
  BLOCKED_V6.addSubnet(net, prefix, "ipv6");

/** Loopback, private, link-local (cloud metadata), CGNAT, multicast and reserved addresses, IPv4-mapped forms included. */
export function isPrivateAddress(address: string): boolean {
  const v = isIP(address);
  if (v === 4) return BLOCKED_V4.check(address, "ipv4");
  if (v === 6) return BLOCKED_V4.check(address, "ipv6") || BLOCKED_V6.check(address, "ipv6");
  return true;
}

/** DNS lookup for the direct fetch: refuses the connection when any address is not public. */
function guardedLookup(
  hostname: string,
  options: { family?: number | string; all?: boolean },
  callback: (err: NodeJS.ErrnoException | null, address?: string | LookupAddress[], family?: number) => void,
) {
  const family = options?.family === "IPv6" || options?.family === 6 ? 6 : options?.family === "IPv4" || options?.family === 4 ? 4 : 0;
  dnsLookup(hostname, { all: true, family }, (err, addresses) => {
    if (err) return callback(err);
    const list = addresses as LookupAddress[];
    if (!list.length || list.some((a) => isPrivateAddress(a.address)))
      return callback(Object.assign(new Error(NOT_PUBLIC), { code: "ENOTPUBLIC" }));
    if (options?.all) callback(null, list);
    else callback(null, list[0].address, list[0].family);
  });
}

async function viaJina(url: string, timeoutMs: number): Promise<ReadResult> {
  const headers: Record<string, string> = { "X-Return-Format": "markdown" };
  if (process.env.JINA_API_KEY) headers.Authorization = `Bearer ${process.env.JINA_API_KEY}`;
  try {
    const res = await fetch(`https://r.jina.ai/${url}`, { headers, signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return { ok: false, url, reason: `reader HTTP ${res.status}` };
    const raw = await readCapped(res, MAX_JINA_BYTES);
    const targetError = /^Warning: Target URL returned error ([45]\d\d)/m.exec(raw)?.[1];
    if (targetError) return { ok: false, url, reason: `reader: target returned HTTP ${targetError}` };
    const title = /^Title:\s*(.+)$/m.exec(raw)?.[1]?.trim() ?? url;
    if (NOT_FOUND_TITLE.test(title)) return { ok: false, url, reason: `reader: the page says "${title.slice(0, 80)}"` };
    const marker = raw.indexOf("Markdown Content:");
    const text = marker >= 0 ? raw.slice(marker + "Markdown Content:".length) : raw;
    if (text.trim().length < 200) return { ok: false, url, reason: "reader returned almost no text" };
    return { ok: true, url, title, text, via: "jina" };
  } catch (e) {
    return { ok: false, url, reason: isTimeout(e) ? `reader timed out after ${timeoutMs / 1000} s` : "reader failed" };
  }
}

/** Read a fetch body up to `max` bytes, then stop. */
async function readCapped(res: Response, max: number): Promise<string> {
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    chunks.push(value);
    size += value.length;
    if (size >= max) {
      await reader.cancel().catch(() => {});
      break;
    }
  }
  return new TextDecoder().decode(Buffer.concat(chunks).subarray(0, max));
}

async function viaDirect(url: string, timeoutMs: number): Promise<ReadResult> {
  const signal = AbortSignal.timeout(timeoutMs);
  try {
    let current = new URL(url);
    for (let hop = 0; ; hop++) {
      if (publicUrlProblem(current.toString())) return { ok: false, url, reason: NOT_PUBLIC };
      const res = await requestOnce(current, signal);
      if (res.status >= 300 && res.status < 400 && res.location) {
        if (hop >= MAX_REDIRECTS) return { ok: false, url, reason: `more than ${MAX_REDIRECTS} redirects` };
        current = new URL(res.location, current);
        continue;
      }
      if (res.status < 200 || res.status >= 300) return { ok: false, url, reason: `HTTP ${res.status}` };
      if (res.contentType && !/^(text\/(html|plain|markdown)|application\/xhtml\+xml)/i.test(res.contentType))
        return { ok: false, url, reason: `not a text page (${res.contentType.split(";")[0]})` };
      const body = res.body;
      const title = /<title[^<>]*>([^<]*)<\/title>/i.exec(body)?.[1]?.trim() ?? url;
      if (NOT_FOUND_TITLE.test(title)) return { ok: false, url, reason: `the page says "${title.slice(0, 80)}"` };
      const text = htmlToText(body);
      if (text.length < 200) return { ok: false, url, reason: "page has almost no text (likely needs JavaScript)" };
      return { ok: true, url, title, text, via: "direct" };
    }
  } catch (e) {
    if ((e as NodeJS.ErrnoException)?.code === "ENOTPUBLIC") return { ok: false, url, reason: NOT_PUBLIC };
    return { ok: false, url, reason: isTimeout(e) ? `timed out after ${timeoutMs / 1000} s` : "fetch failed" };
  }
}

/** One GET with the guarded lookup and a body cap. Redirects are returned, not followed. */
function requestOnce(
  url: URL,
  signal: AbortSignal,
): Promise<{ status: number; location?: string; contentType?: string; body: string }> {
  return new Promise((resolve, reject) => {
    const mod = url.protocol === "https:" ? https : http;
    const req = mod.request(
      url,
      {
        method: "GET",
        headers: { "User-Agent": USER_AGENT, Accept: "text/html,text/plain,text/markdown", "Accept-Encoding": "gzip, deflate, br" },
        lookup: guardedLookup as unknown as http.RequestOptions["lookup"],
        signal,
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const location = typeof res.headers.location === "string" ? res.headers.location : undefined;
        const contentType = res.headers["content-type"];
        if (status < 200 || status >= 300) {
          res.resume();
          resolve({ status, location, contentType, body: "" });
          return;
        }
        const enc = String(res.headers["content-encoding"] ?? "").toLowerCase();
        const stream: NodeJS.ReadableStream =
          enc === "gzip" || enc === "x-gzip"
            ? res.pipe(zlib.createGunzip())
            : enc === "deflate"
              ? res.pipe(zlib.createInflate())
              : enc === "br"
                ? res.pipe(zlib.createBrotliDecompress())
                : res;
        const chunks: Buffer[] = [];
        let size = 0;
        let settled = false;
        const finish = () => {
          if (settled) return;
          settled = true;
          resolve({ status, contentType, body: Buffer.concat(chunks).subarray(0, MAX_HTML_BYTES).toString("utf8") });
        };
        const fail = (e: Error) => {
          if (settled) return;
          settled = true;
          reject(e);
        };
        stream.on("data", (c: Buffer) => {
          if (settled) return;
          chunks.push(c);
          size += c.length;
          if (size >= MAX_HTML_BYTES) {
            finish();
            res.destroy();
          }
        });
        stream.on("end", finish);
        stream.on("error", fail);
        // A pipe does not forward errors: watch the raw response too.
        res.on("error", fail);
        res.on("close", () => {
          if (!res.complete) fail(Object.assign(new Error("connection closed early"), { name: signal.aborted ? "AbortError" : "Error" }));
        });
      },
    );
    req.on("error", reject);
    req.end();
  });
}

/** Strip tags in linear time: no backtracking regex on attacker-controlled HTML. */
export function htmlToText(html: string): string {
  return dropBlocks(html)
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6]|tr|section|article)>/gi, "\n")
    .replace(/<[^<>]*>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n\s*\n+/g, "\n\n")
    .trim();
}

/** Remove <script>, <style>, <noscript> and <svg> blocks. An unclosed block drops the rest of the page. */
function dropBlocks(html: string): string {
  // Scan the original string with case-insensitive patterns: lowercasing a copy can change its length.
  const open = /<(script|style|noscript|svg)(?=[\s>/])/gi;
  let out = "";
  let from = 0;
  for (;;) {
    open.lastIndex = from;
    const m = open.exec(html);
    if (!m) return out + html.slice(from);
    out += html.slice(from, m.index) + " ";
    const close = new RegExp(`</${m[1]}`, "gi");
    close.lastIndex = m.index + m[0].length;
    const c = close.exec(html);
    if (!c) return out;
    const end = html.indexOf(">", c.index);
    if (end < 0) return out;
    from = end + 1;
  }
}

function isTimeout(e: unknown): boolean {
  return e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError");
}
