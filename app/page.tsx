import Link from "next/link";
import { BookCheck, BookOpenText, Bot, Calculator } from "lucide-react";
import { LIBRARY } from "@/data/guides";
import { AppLogo } from "@/components/AppLogo";
import { GeneratorForm } from "@/components/GeneratorForm";
import { AUDIENCE, Ladder, STATUS, prettyDate } from "@/components/ui";
import { computeHeadline, DIFFICULTIES } from "@/lib/headline";
import { getRecent } from "@/lib/recent";

export default async function Home({ searchParams }: { searchParams: Promise<{ app?: string; force?: string }> }) {
  const sp = await searchParams;
  const recent = await getRecent();
  const guides = [...LIBRARY].sort((a, b) => a.app.name.localeCompare(b.app.name));
  const pathCount = guides.reduce((n, g) => n + g.useCases.length, 0);

  return (
    <div className="home">
      <h1 className="title">OAuth launch guides</h1>
      <p className="lede">
        What it takes to set up a provider&rsquo;s OAuth app for your agent and get it approved: every step, who does it, the
        reviews and waits, the code for the OAuth flow, and the official page behind each claim. Each guide also says whether a
        managed app, such as Composio&rsquo;s, can cover you while yours is in review.
      </p>

      <GeneratorForm initialApp={sp.app ?? ""} force={sp.force === "1"} />

      <h2 className="group-head" id="library">
        <BookCheck size={20} strokeWidth={1.75} aria-hidden="true" />
        Checked library
        <span className="count">
          {guides.length} apps, {pathCount} paths
        </span>
      </h2>
      <div className="sheet">
        {guides.map((g) => {
          const S = STATUS[g.status];
          return (
            <section key={g.id} className="sheet-cell" aria-labelledby={`lib-${g.id}`}>
              <div className="sheet-head">
                <AppLogo name={g.app.name} slug={g.composio.toolkitSlug} size={48} />
                <div>
                  <Link id={`lib-${g.id}`} href={`/g/${g.id}`} className="sheet-name">
                    {g.app.name}
                  </Link>
                  {g.app.provider !== g.app.name && <span className="sheet-by">by {g.app.provider}</span>}
                  <p className="status">
                    <S.icon size={14} strokeWidth={1.75} aria-hidden="true" />
                    {S.short} on {prettyDate(g.lastChecked)}
                  </p>
                </div>
              </div>
              <p className="sheet-line">{g.oneLiner}</p>
              <ul className="sheet-paths">
                {[...g.useCases]
                  .map((u) => ({ u, d: computeHeadline(g, u.id).difficulty.value }))
                  .sort((a, b) => DIFFICULTIES.indexOf(a.d) - DIFFICULTIES.indexOf(b.d))
                  .map(({ u, d }) => {
                    const A = AUDIENCE[u.whoConnects];
                    return (
                      <li key={u.id}>
                        <Link href={`/g/${g.id}?uc=${u.id}`}>
                          <A.icon size={16} strokeWidth={1.75} aria-label={A.text} />
                          <span>{u.label}</span>
                          <Ladder level={d} />
                        </Link>
                      </li>
                    );
                  })}
              </ul>
            </section>
          );
        })}
      </div>

      {recent.length > 0 && (
        <>
          <h2 className="group-head">
            <Bot size={20} strokeWidth={1.75} aria-hidden="true" />
            Written by the agent
            <span className="count">kept for 30 days</span>
          </h2>
          <ul className="recent">
            {recent.map((r) => (
              <li key={r.id}>
                <Link href={`/g/${r.id}`}>
                  <AppLogo name={r.name} slug={r.toolkitSlug} size={28} />
                  {r.name}
                  <span className="shelf-date">{prettyDate(r.builtOn)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}

      <div className="explain">
        <div>
          <h2>
            <Calculator size={18} strokeWidth={1.75} aria-hidden="true" />
            The headline is computed from the steps
          </h2>
          <p>
            Difficulty, your work, the approval wait and the blockers are added up by code from the steps of the path you pick.
            A guide cannot say &ldquo;no approval&rdquo; at the top and &ldquo;ten weeks of review&rdquo; further down.{" "}
            <Link href="/method">How answers are worked out</Link>
          </p>
        </div>
        <div>
          <h2>
            <BookOpenText size={18} strokeWidth={1.75} aria-hidden="true" />
            Every fact shows its source
          </h2>
          <p>
            Facts quoted from a provider&rsquo;s own page carry its exact words, matched by code. Estimates say why, and what no
            page settles is marked &ldquo;Could not verify&rdquo; instead of guessed.
          </p>
        </div>
      </div>
    </div>
  );
}
