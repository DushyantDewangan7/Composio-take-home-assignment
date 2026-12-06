import { DAY, getStore } from "../store";
import type { ComposioFacts, ToolkitRow } from "./types";

const DOCS = "https://docs.composio.dev";

/** Parse the public toolkit table at docs.composio.dev/toolkits.md. */
export function parseToolkitTable(md: string): ToolkitRow[] {
  const rows: ToolkitRow[] = [];
  const re = /^\|\s*\[([^\]]+)\]\(([^)]+\.md)\)\s*\|\s*`([^`]+)`\s*\|[^|]*\|[^|]*\|\s*([^|]*)\|\s*([^|]*)\|/gm;
  for (const m of md.matchAll(re)) {
    const managedRaw = m[5].trim().toLowerCase();
    rows.push({
      name: m[1].trim(),
      mdPath: m[2].trim(),
      slug: m[3].trim(),
      auth: m[4]
        .split(/[,\s]+/)
        .map((s) => s.trim())
        .filter(Boolean),
      managed: managedRaw.startsWith("yes") ? "yes" : managedRaw.startsWith("no") ? "no" : "unknown",
    });
  }
  return rows;
}

export async function loadToolkitIndex(): Promise<ToolkitRow[]> {
  const store = getStore();
  const hit = await store.get<ToolkitRow[]>("composio:toolkits");
  if (hit?.length) return hit;
  const res = await fetch(`${DOCS}/toolkits.md`, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`toolkits.md HTTP ${res.status}`);
  const rows = parseToolkitTable(await res.text());
  if (rows.length > 100) await store.set("composio:toolkits", rows, DAY);
  return rows;
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const words = (s: string) => s.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);

/** Brands Composio lists under another name. */
const RENAMED: Record<string, string> = { x: "twitter", xcom: "twitter" };

/**
 * Exact name or slug match first; MCP-server variants only when nothing else matches.
 * Otherwise a whole-word match ("sage" and "Sage Intacct"), never a string prefix
 * ("loom" is not "Loomio", "x" is not "Xata"), and none when two candidates tie.
 * Only an exact match is safe to act on: callers treat a fuzzy one as a hint.
 */
export function matchToolkit(rows: ToolkitRow[], name: string): { row: ToolkitRow; exact: boolean } | null {
  const raw = norm(name);
  if (!raw) return null;
  const n = RENAMED[raw] ?? raw;
  const nonMcp = rows.filter((r) => !/mcp/i.test(r.name) && !/_MCP$/.test(r.slug));
  const exact =
    nonMcp.find((r) => norm(r.name) === n) ??
    nonMcp.find((r) => norm(r.slug) === n) ??
    rows.find((r) => norm(r.name) === n);
  if (exact) return { row: exact, exact: true };
  if (n.length < 3) return null;
  const typed = words(name);
  const scored: { row: ToolkitRow; extra: number }[] = [];
  for (const r of nonMcp) {
    const own = words(r.name);
    const [short, long] = own.length <= typed.length ? [own, typed] : [typed, own];
    if (short.length === 0 || short.join("").length < 3 || short.length === long.length) continue;
    if (short.every((w, i) => long[i] === w)) scored.push({ row: r, extra: long.length - short.length });
  }
  scored.sort((a, b) => a.extra - b.extra);
  if (scored.length === 0 || (scored.length > 1 && scored[0].extra === scored[1].extra)) return null;
  return { row: scored[0].row, exact: false };
}

/** The toolkit for a name, exact or whole-word. Prefer matchToolkit when acting on the result. */
export function findToolkit(rows: ToolkitRow[], name: string): ToolkitRow | null {
  return matchToolkit(rows, name)?.row ?? null;
}

/** Read Composio's page for one toolkit: auth schemes, managed app, redirect URIs, outbound links, FAQ text. */
export async function readToolkitPage(row: ToolkitRow): Promise<Omit<ComposioFacts, "toolkit" | "api">> {
  const url = `${DOCS}${row.mdPath.startsWith("/") ? "" : "/"}${row.mdPath}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) throw new Error(`toolkit page HTTP ${res.status}`);
  const md = await res.text();
  const auth = /\*\*Auth:\*\*\s*([^\n]+)/.exec(md)?.[1] ?? row.auth.join(", ");
  const managedLine = /\*\*Composio-managed OAuth available\?\*\*\s*([^\n]+)/i.exec(md)?.[1]?.trim().toLowerCase();
  const managedOAuth = managedLine?.startsWith("yes") ? "yes" : managedLine?.startsWith("no") ? "no" : row.managed;
  const redirectUris = [...new Set(md.match(/https:\/\/backend\.composio\.dev\/api\/v\d+\/[A-Za-z0-9/_-]+/g) ?? [])];
  const externalLinks = [
    ...new Set(
      [...md.matchAll(/\]\((https?:\/\/[^)\s]+)\)/g)]
        .map((m) => m[1])
        .filter((u) => !/composio\.dev|composio\.ai/.test(u)),
    ),
  ];
  // Keep the setup FAQ: it is where the OAuth facts are. Cap the size the model sees.
  // Drop the YAML front matter, and never let the head run into the FAQ (it would repeat).
  const src = md.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n+/, "");
  const faqAt = src.search(/^## Frequently Asked Questions/m);
  const body = faqAt >= 0 ? src.slice(0, Math.min(1200, faqAt)) + "\n\n" + src.slice(faqAt) : src;
  return {
    docsUrl: url.replace(/\.md$/, ""),
    authSchemes: auth
      .split(/[,\s]+/)
      .map((s) => s.trim())
      .filter(Boolean),
    managedOAuth,
    redirectUris,
    externalLinks,
    pageText: body.slice(0, 9000),
  };
}

/** Structured facts from Composio's API (needs COMPOSIO_API_KEY). Shape is read defensively. */
export async function readToolkitApi(slug: string): Promise<ComposioFacts["api"]> {
  const key = process.env.COMPOSIO_API_KEY;
  if (!key) return null;
  const res = await fetch(`https://backend.composio.dev/api/v3/toolkits/${encodeURIComponent(slug.toLowerCase())}`, {
    headers: { "x-api-key": key },
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) return null;
  const j = (await res.json()) as Record<string, unknown>;
  const managedSchemes = Array.isArray(j.composio_managed_auth_schemes)
    ? (j.composio_managed_auth_schemes as unknown[]).map(String)
    : [];
  const fields = new Set<string>();
  const details = Array.isArray(j.auth_config_details) ? (j.auth_config_details as Record<string, unknown>[]) : [];
  for (const d of details) {
    if (!/oauth/i.test(String(d.mode ?? ""))) continue;
    const creation = (d.fields as Record<string, Record<string, unknown>> | undefined)?.auth_config_creation;
    for (const kind of ["required", "optional"]) {
      const list = creation?.[kind];
      if (Array.isArray(list)) for (const f of list) if (f && typeof f === "object" && "name" in f) fields.add(String(f.name));
    }
  }
  return { managedSchemes, fields: [...fields], checkedAt: new Date().toISOString().slice(0, 10) };
}
