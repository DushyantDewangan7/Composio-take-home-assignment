"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Bot, Calculator, MousePointerClick, CircleCheck, ExternalLink, FolderGit2, Hourglass, ScanSearch, Search } from "lucide-react";
import { DIFFICULTIES, type Difficulty, type VerdictKind } from "@/lib/headline";
import type { WhoConnects } from "@/lib/guide-schema";
import { AppLogo } from "./AppLogo";
import { Ladder, LadderMark } from "./ui";

export interface PanelPath {
  id: string;
  label: string;
  who: WhoConnects;
  level: Difficulty;
  verdict: VerdictKind;
}
export interface PanelApp {
  id: string;
  name: string;
  provider: string;
  slug: string;
  keywords: string[];
  defaultPath: string;
  paths: PanelPath[];
}
export interface PanelRecent {
  id: string;
  name: string;
  slug: string | null;
  builtOn: string;
}

export const AUDIENCE_COOKIE = "olc-audience";

const rank = (d: Difficulty) => DIFFICULTIES.indexOf(d);
const launches = (p: PanelPath) => p.verdict === "own" || p.verdict === "managed";
const shortDate = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
};

/** Paths for the chosen audience (all paths if the app has none for it), easiest first. */
function audiencePaths(a: PanelApp, who: WhoConnects) {
  const mine = a.paths.filter((p) => p.who === who);
  return [...(mine.length ? mine : a.paths)].sort((x, y) => rank(x.level) - rank(y.level));
}

export function SidePanel({
  apps,
  recent,
  initialAudience,
  repoUrl,
  onNavigate,
}: {
  apps: PanelApp[];
  recent: PanelRecent[];
  initialAudience: WhoConnects;
  repoUrl?: string;
  onNavigate?: () => void;
}) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [q, setQ] = useState("");
  const [audience, setAudience] = useState<WhoConnects>(initialAudience);
  const input = useRef<HTMLInputElement>(null);
  // The panel renders twice (side and mobile drawer): radio names and ids must not collide.
  const uid = useId();

  // "/" focuses the filter unless the reader is typing somewhere else.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !/input|textarea|select/i.test(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        input.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const chooseAudience = (who: WhoConnects) => {
    setAudience(who);
    document.cookie = `${AUDIENCE_COOKIE}=${who}; path=/; max-age=31536000; samesite=lax`;
  };

  const needle = q.trim().toLowerCase();
  const groups = useMemo(() => {
    const hit = (a: PanelApp) => !needle || [a.name, a.provider, ...a.keywords].some((s) => s.toLowerCase().includes(needle));
    const go: { app: PanelApp; paths: PanelPath[] }[] = [];
    const first: { app: PanelApp; paths: PanelPath[] }[] = [];
    for (const app of apps.filter(hit).sort((a, b) => a.name.localeCompare(b.name))) {
      const paths = audiencePaths(app, audience);
      (paths.some(launches) ? go : first).push({ app, paths });
    }
    return { go, first };
  }, [apps, audience, needle]);

  const shownRecent = recent.filter((r) => !needle || r.name.toLowerCase().includes(needle));
  const count = groups.go.length + groups.first.length + shownRecent.length;
  const onGenerate = pathname.startsWith("/generate");

  const AppRow = ({ app, paths }: { app: PanelApp; paths: PanelPath[] }) => {
    const active = pathname === `/g/${app.id}`;
    const target = paths.find(launches) ?? paths[0];
    const easiest = paths[0];
    const current = params.get("uc") ?? app.defaultPath;
    return (
      <li className={active ? "shelf-item is-active" : "shelf-item"}>
        <Link
          href={`/g/${app.id}?uc=${target.id}`}
          className="shelf-row"
          aria-current={active ? "page" : undefined}
          onClick={onNavigate}
        >
          <AppLogo name={app.name} slug={app.slug} size={28} />
          <span className="shelf-name">{app.name}</span>
          <Ladder
            level={easiest.level}
            word={false}
            label={`Easiest path for ${audience === "team" ? "your team" : "your customers"}: ${easiest.level}`}
          />
        </Link>
        {active && (
          <ul className="shelf-paths" aria-label={`${app.name} paths`}>
            {app.paths.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/g/${app.id}?uc=${p.id}`}
                  scroll={false}
                  className="shelf-path"
                  aria-current={p.id === current ? "true" : undefined}
                  onClick={onNavigate}
                >
                  <span className="shelf-path-label">{p.label}</span>
                  <Ladder level={p.level} word={false} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <div className="shelf-inner">
      <Link href="/" className="brand" onClick={onNavigate}>
        <LadderMark />
        OAuth Launch Check
      </Link>

      <div className="filter" role="search">
        <Search size={16} strokeWidth={1.75} aria-hidden="true" />
        <label htmlFor={`filter-${uid}`} className="sr-only">
          Filter apps
        </label>
        <input
          id={`filter-${uid}`}
          ref={input}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === "Escape" && setQ("")}
          placeholder="Filter apps"
          autoComplete="off"
        />
        {!q && <kbd aria-hidden="true">/</kbd>}
        <span className="sr-only" aria-live="polite">
          {needle ? `${count} ${count === 1 ? "app" : "apps"}` : ""}
        </span>
      </div>

      <fieldset className="audience">
        <legend>Difficulty for</legend>
        <div className="seg seg-sm">
          {(
            [
              ["team", "My team"],
              ["customers", "My customers"],
            ] as const
          ).map(([v, l]) => (
            <label key={v}>
              <input type="radio" name={`audience-${uid}`} value={v} checked={audience === v} onChange={() => chooseAudience(v)} />
              <span>{l}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <Link
        href="/#check"
        className={`check-any ${onGenerate ? "is-active" : ""}`}
        aria-current={onGenerate ? "page" : undefined}
        onClick={onNavigate}
      >
        <ScanSearch size={18} strokeWidth={1.75} aria-hidden="true" />
        Check any app
      </Link>
      <p className="check-any-hint">The agent writes a guide in 8 steps</p>

      {needle && count === 0 && (
        <p className="shelf-empty">
          No guide for &ldquo;{q.trim()}&rdquo;.{" "}
          <Link href={`/?app=${encodeURIComponent(q.trim())}#check`} onClick={onNavigate}>
            Check it with the agent
          </Link>
          .
        </p>
      )}

      {groups.go.length > 0 && (
        <nav className="shelf-group" aria-label="Launch this week">
          <p className="shelf-head tone-go">
            <CircleCheck size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Launch this week</span>
            <span className="count">{groups.go.length}</span>
          </p>
          <ul className="shelf-list">
            {groups.go.map((g) => (
              <AppRow key={g.app.id} app={g.app} paths={g.paths} />
            ))}
          </ul>
        </nav>
      )}

      {groups.first.length > 0 && (
        <nav className="shelf-group" aria-label="Approval first">
          <p className="shelf-head tone-wait">
            <Hourglass size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Approval first</span>
            <span className="count">{groups.first.length}</span>
          </p>
          <ul className="shelf-list">
            {groups.first.map((g) => (
              <AppRow key={g.app.id} app={g.app} paths={g.paths} />
            ))}
          </ul>
        </nav>
      )}

      {(!needle || shownRecent.length > 0) && (
        <nav className="shelf-group" aria-label="Written by the agent">
          <p className="shelf-head">
            <Bot size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Written by the agent</span>
          </p>
          {recent.length === 0 ? (
            <p className="shelf-empty">None yet. Guides the agent writes stay here for 30 days.</p>
          ) : (
            <ul className="shelf-list">
              {shownRecent.map((r) => {
                const active = pathname === `/g/${r.id}`;
                return (
                  <li key={r.id} className={active ? "shelf-item is-active" : "shelf-item"}>
                    <Link
                      href={`/g/${r.id}`}
                      className="shelf-row shelf-row-sm"
                      aria-current={active ? "page" : undefined}
                      onClick={onNavigate}
                    >
                      <AppLogo name={r.name} slug={r.slug} size={24} />
                      <span className="shelf-name">{r.name}</span>
                      <span className="shelf-date">{shortDate(r.builtOn)}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      )}

      <div className="shelf-foot">
        <Link href="/setup-agent" onClick={onNavigate}>
          <MousePointerClick size={16} strokeWidth={1.75} aria-hidden="true" />
          Setup agent (Chrome)
        </Link>
        <Link href="/method" onClick={onNavigate}>
          <Calculator size={16} strokeWidth={1.75} aria-hidden="true" />
          How answers are worked out
        </Link>
        {repoUrl && (
          <a href={repoUrl}>
            <FolderGit2 size={16} strokeWidth={1.75} aria-hidden="true" />
            Source code
          </a>
        )}
        <a href="https://docs.composio.dev">
          <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
          Composio docs
        </a>
        <p>Not affiliated with Composio or any provider listed.</p>
      </div>
    </div>
  );
}
