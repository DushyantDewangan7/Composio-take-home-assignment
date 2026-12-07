import { describe, expect, it } from "vitest";
import { LIBRARY } from "../data/guides";
import type { Guide } from "../lib/guide-schema";
import { consoleUrlFor } from "../lib/setup-agent/console";

const withApp = (app: Guide["app"]) => ({ ...LIBRARY[0], app }) as Guide;

describe("consoleUrlFor", () => {
  it("uses each library guide's own developer portal", () => {
    expect(LIBRARY).toHaveLength(11);
    for (const g of LIBRARY) expect(consoleUrlFor(g)).toBe(g.app.developerPortal);
  });
  it("knows LinkedIn's console when an agent-written guide has no portal", () => {
    expect(consoleUrlFor(withApp({ name: "LinkedIn", provider: "LinkedIn", homepage: "https://linkedin.com", docsHome: "https://developer.linkedin.com/" }))).toBe(
      "https://www.linkedin.com/developers/apps/new",
    );
  });
  it("knows Airtable's console, which agent-written guides only link as docs", () => {
    expect(consoleUrlFor(withApp({ name: "Airtable", provider: "Airtable", docsHome: "https://airtable.com/developers/web/api/authentication.md" }))).toBe(
      "https://airtable.com/create/oauth",
    );
  });
  it("knows Spotify's and Discord's create-app pages", () => {
    expect(consoleUrlFor(withApp({ name: "Spotify", provider: "Spotify", docsHome: "https://developer.spotify.com/documentation/web-api" }))).toBe(
      "https://developer.spotify.com/dashboard/create",
    );
    expect(consoleUrlFor(withApp({ name: "Discord", provider: "Discord" }))).toBe("https://discord.com/developers/applications");
  });
  it("opens a docs page as a page, not as its raw markdown file", () => {
    expect(consoleUrlFor(withApp({ name: "Acme", provider: "Acme", docsHome: "https://docs.acme.dev/oauth.md" }))).toBe("https://docs.acme.dev/oauth");
  });
  it("falls back to the docs home, then gives up", () => {
    expect(consoleUrlFor(withApp({ name: "Acme", provider: "Acme", docsHome: "https://docs.acme.dev" }))).toBe("https://docs.acme.dev");
    expect(consoleUrlFor(withApp({ name: "Acme", provider: "Acme" }))).toBeNull();
  });
});
