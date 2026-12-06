import type { Access, Guide, UseCase, WhoConnects } from "./guide-schema";

/** Turn "https://www.HubSpot.com/pricing" or " HubSpot " into comparable pieces. */
export function parseAppInput(input: string): { name: string; domain: string | null; url: string | null } {
  const raw = input.trim();
  const looksLikeUrl = /^https?:\/\//i.test(raw) || /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(raw);
  if (looksLikeUrl) {
    try {
      const u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
      const host = u.hostname.toLowerCase().replace(/^www\./, "");
      const base = registrableDomain(host);
      const name = base.split(".")[0];
      return { name, domain: host, url: u.toString() };
    } catch {
      /* fall through to a plain name */
    }
  }
  return { name: raw.toLowerCase().replace(/\s+/g, " "), domain: null, url: null };
}

const SECOND_LEVEL = new Set(["co", "com", "org", "net", "gov", "ac", "edu"]);

/** "developers.hubspot.com" -> "hubspot.com"; "foo.co.uk" -> "foo.co.uk". Good enough for docs domains. */
export function registrableDomain(host: string): string {
  const parts = host.toLowerCase().replace(/^www\./, "").split(".").filter(Boolean);
  if (parts.length <= 2) return parts.join(".");
  const tld = parts[parts.length - 1];
  const sld = parts[parts.length - 2];
  if (tld.length === 2 && SECOND_LEVEL.has(sld)) return parts.slice(-3).join(".");
  return parts.slice(-2).join(".");
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/https?:\/\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}

/**
 * Library guide id for an input, or null. Exact alias or domain matches only: no fuzzy guessing.
 * A typed name is compared with the alias names; a URL only with the alias domains, because a
 * name taken from a host ("acme.notion.site" -> "notion") says nothing about which app it documents.
 */
export function matchLibraryId(
  input: string,
  aliases: Record<string, { names: string[]; domains: string[] }>,
): string | null {
  const { name, domain, url } = parseAppInput(input);
  for (const [id, a] of Object.entries(aliases)) {
    if (!domain && a.names.includes(name)) return id;
    if (domain) {
      const path = url ? new URL(url).pathname : "";
      for (const d of a.domains) {
        const [dHost, ...dPath] = d.split("/");
        const hostOk = domain === dHost || domain.endsWith(`.${dHost}`);
        if (hostOk && (dPath.length === 0 || path.startsWith(`/${dPath.join("/")}`))) return id;
      }
    }
  }
  return null;
}

/**
 * Use cases that give the access asked for: the exact level first, then readwrite, which covers
 * read and write. A readwrite request with no readwrite path returns nothing, so the caller keeps
 * the whole pool and its default, which is the stricter path.
 */
function byAccess(pool: UseCase[], access: Access): UseCase[] {
  const exact = pool.filter((u) => u.access === access);
  if (exact.length || access === "readwrite") return exact;
  return pool.filter((u) => u.access === "readwrite");
}

/**
 * Pick the use case that fits the developer's answers. Audience must match; then
 * the use case sharing the most words with the task wins. With no keyword hit, the
 * access answer narrows the choice, and the guide's default wins only if it fits.
 * reason: "task" when the task's words decided; "default" for the guide's default path;
 * "audience" when the who-connects and access answers picked another path.
 */
export function pickUseCaseForTask(
  guide: Guide,
  whoConnects: WhoConnects,
  task: string,
  access?: Access,
): { useCase: UseCase; reason: "task" | "audience" | "default" } {
  const words = new Set(
    task
      .toLowerCase()
      .split(/[^a-z0-9]+/)
      .filter((w) => w.length > 2),
  );
  const sameAudience = guide.useCases.filter((u) => u.whoConnects === whoConnects);
  const pool = sameAudience.length ? sameAudience : guide.useCases;
  let best: UseCase | null = null;
  let bestScore = 0;
  for (const u of pool) {
    let score = 0;
    for (const k of u.keywords) {
      const kw = k.toLowerCase();
      if (kw.includes(" ") ? task.toLowerCase().includes(kw) : words.has(kw)) score += 2;
    }
    if (access && u.access === access) score += 1;
    if (score > bestScore) {
      best = u;
      bestScore = score;
    }
  }
  if (best && bestScore >= 2) return { useCase: best, reason: "task" };
  const fits = access ? byAccess(pool, access) : [];
  const candidates = fits.length ? fits : pool;
  const def = candidates.find((u) => u.id === guide.defaultUseCase);
  if (def) return { useCase: def, reason: "default" };
  return { useCase: candidates[0], reason: sameAudience.length ? "audience" : "default" };
}
