import type { Guide } from "../guide-schema";

/** Consoles for apps whose agent-written guides don't name one: where a new OAuth app is created. */
export const KNOWN_CONSOLES: Record<string, string> = {
  linkedin: "https://www.linkedin.com/developers/apps/new",
  airtable: "https://airtable.com/create/oauth",
  spotify: "https://developer.spotify.com/dashboard/create",
  discord: "https://discord.com/developers/applications",
};

/** Where a setup run started from the site opens: the guide's console, a known one, then the docs or homepage. */
export function consoleUrlFor(guide: Guide): string | null {
  const a = guide.app;
  const url = a.developerPortal ?? KNOWN_CONSOLES[a.name.trim().toLowerCase()] ?? a.docsHome ?? a.homepage ?? null;
  // Agent-written guides often cite a docs page's markdown twin (…/page.md); open the page itself.
  return url ? url.replace(/\.md$/, "") : null;
}
