import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import { Atkinson_Hyperlegible_Mono, Atkinson_Hyperlegible_Next, Source_Serif_4 } from "next/font/google";
import { ALIASES, LIBRARY } from "@/data/guides";
import { computeHeadline } from "@/lib/headline";
import type { WhoConnects } from "@/lib/guide-schema";
import { getRecent, type RecentGuide } from "@/lib/recent";
import { MobileNav } from "@/components/MobileNav";
import { AUDIENCE_COOKIE, SidePanel, type PanelApp } from "@/components/SidePanel";
import "./globals.css";

// Atkinson Hyperlegible keeps 0/O and l/1/I apart: the characters that break client IDs and redirect URIs.
const sans = Atkinson_Hyperlegible_Next({ subsets: ["latin"], weight: "variable", variable: "--font-sans-face", display: "swap" });
const mono = Atkinson_Hyperlegible_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--font-mono-face", display: "swap" });
const quote = Source_Serif_4({ subsets: ["latin"], weight: ["400"], variable: "--font-quote-face", display: "swap" });

export const metadata: Metadata = {
  title: { default: "OAuth Launch Check", template: "%s · OAuth Launch Check" },
  description:
    "What it takes to set up a provider's OAuth app for your AI agent and get it approved: steps, reviews, waits, code and the official sources.",
};

const APPS: PanelApp[] = LIBRARY.map((g) => ({
  id: g.id,
  name: g.app.name,
  provider: g.app.provider,
  slug: g.composio.toolkitSlug,
  keywords: ALIASES[g.id]?.names ?? [],
  defaultPath: g.defaultUseCase,
  paths: g.useCases.map((u) => {
    const h = computeHeadline(g, u.id);
    return { id: u.id, label: u.label, who: u.whoConnects, level: h.difficulty.value, verdict: h.verdict.kind };
  }),
}));

/** Redis must never hold up the page: the recent list gives up after 800 ms. */
async function recentQuickly(): Promise<RecentGuide[]> {
  return Promise.race([getRecent(), new Promise<RecentGuide[]>((r) => setTimeout(() => r([]), 800))]);
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const audience: WhoConnects = (await cookies()).get(AUDIENCE_COOKIE)?.value === "team" ? "team" : "customers";
  const recent = (await recentQuickly()).map((r) => ({ id: r.id, name: r.name, slug: r.toolkitSlug, builtOn: r.builtOn }));
  const repoUrl = process.env.NEXT_PUBLIC_REPO_URL || undefined;
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable} ${quote.variable}`} suppressHydrationWarning>
      <body>
        <a href="#content" className="skip-link">
          Skip to content
        </a>
        <div className="shell">
          <aside className="shelf" aria-label="Apps">
            <Suspense>
              <SidePanel apps={APPS} recent={recent} initialAudience={audience} repoUrl={repoUrl} />
            </Suspense>
          </aside>
          <div className="content">
            <Suspense>
              <MobileNav apps={APPS} recent={recent} initialAudience={audience} repoUrl={repoUrl} />
            </Suspense>
            <main id="content" className="page">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
