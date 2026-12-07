import Link from "next/link";
import {
  BookOpenText,
  Bot,
  ChartNoAxesColumnIncreasing,
  CircleCheck,
  CircleDashed,
  CircleQuestionMark,
  CircleX,
  ClipboardList,
  CodeXml,
  Construction,
  ExternalLink,
  FileExclamationPoint,
  FileText,
  Flag,
  FlaskConical,
  GitCompareArrows,
  Hourglass,
  KeyRound,
  LifeBuoy,
  ListChecks,
  ListOrdered,
  MonitorPlay,
  Plug,
  RotateCcw,
  Route,
  ScrollText,
  SearchX,
  Signpost,
  Split,
  SquareTerminal,
  TextSearch,
  Timer,
  TriangleExclamationPoint,
  UserRound,
} from "lucide-react";
import type { Claim, Guide, Step } from "@/lib/guide-schema";
import {
  computeHeadline,
  DIFFICULTIES,
  DIFFICULTY_RULE,
  gateRank,
  gateWords,
  isWaitingStep,
  LAUNCH_RULE,
  type Headline,
} from "@/lib/headline";
import { lintUseCase } from "@/lib/lint";
import { formatDayRange, toDays } from "@/lib/waits";
import { AppLogo } from "./AppLogo";
import { CodeSection } from "./CodeSection";
import { CopyButton } from "./CopyButton";
import { SetupAgentBox } from "./SetupAgentBox";
import { consoleUrlFor } from "@/lib/setup-agent/console";
import { VideoFacade } from "./VideoFacade";
import {
  ACTOR,
  AUDIENCE,
  EvidenceTag,
  GATE,
  LABEL,
  Ladder,
  ProviderChannel,
  StatusLine,
  VERDICT,
  gateTone,
  prettyDate,
} from "./ui";

const ic = { size: 20, strokeWidth: 1.75, "aria-hidden": true } as const;
const sm = { size: 16, strokeWidth: 1.75, "aria-hidden": true } as const;

export async function GuideView({ guide, ucId, from }: { guide: Guide; ucId?: string; from?: string }) {
  // `from` is set only when the reader's own task picked this path (see GeneratorForm).
  const h = computeHeadline(guide, ucId);
  const partial = guide.status === "partial";
  const generated = guide.kind === "generated";
  const claimsById = new Map(guide.claims.map((c) => [c.id, c]));
  const claimNum = new Map(guide.claims.map((c, i) => [c.id, i + 1]));
  // Lint only against the reader's own task; a stored guide never shows another visitor's text.
  const lint = partial ? [] : lintUseCase(guide, h.useCase, from ?? "");
  const base = `/g/${guide.id}`;
  const slug = guide.composio.toolkitSlug !== "none" ? guide.composio.toolkitSlug : null;
  const provider = guide.app.provider;
  const gates = h.path.filter((s) => s.gate !== "none");

  const Refs = ({ ids, lead = "Sources" }: { ids: string[]; lead?: string }) => {
    const uniq = [...new Set(ids)].filter((id) => claimsById.has(id));
    if (!uniq.length) return null;
    return (
      <span className="refs">
        {lead}
        {uniq.map((id) => (
          <a key={id} href={`#${id}`} className="ref" title={claimsById.get(id)?.text}>
            {claimNum.get(id)}
          </a>
        ))}
      </span>
    );
  };

  const sections: { id: string; title: string }[] = [];
  const S = (id: string, title: string) => {
    sections.push({ id, title });
    return id;
  };
  const V = VERDICT[h.verdict.kind];

  const body = (
    <>
      <section className="section" id={S("steps", "Steps")} aria-labelledby="steps-h">
        <h2 className="h2" id="steps-h">
          <ListOrdered {...ic} />
          Steps
        </h2>
        <p className="lede">
          In order, for &ldquo;{h.useCase.label}&rdquo;. Rounded squares are checkpoints that can hold you up; each one says what to
          do when it does.
        </p>
        <ol className="steps">
          {h.path.map((s, i) => (
            <StepItem key={`${s.id}-${i}`} n={i + 1} total={h.path.length} step={s} Refs={Refs} generated={generated} />
          ))}
        </ol>
      </section>


      {!partial && (guide.oauth || slug) && (
        <section className="section" id={S("code", "Connect it in code")} aria-labelledby="code-h">
          <h2 className="h2" id="code-h">
            <CodeXml {...ic} />
            Connect it in code
          </h2>
          <p className="lede">
            Once the {guide.app.name} OAuth app exists, this is what your backend runs. Pick a language once and every block on the
            page follows.
          </p>
          <CodeSection appName={guide.app.name} toolkit={slug} oauth={guide.oauth} useCase={h.useCase} />
        </section>
      )}

      {lint.length > 0 && (
        <section className="section" id={S("check", "Check before you build")} aria-labelledby="check-h">
          <h2 className="h2" id="check-h">
            <TriangleExclamationPoint {...ic} />
            Check before you build
          </h2>
          {lint.map((w) => (
            <div key={w} className="note note-wait">
              <TriangleExclamationPoint {...sm} />
              <p>{w}</p>
            </div>
          ))}
        </section>
      )}

      {!partial && (
        <section className="section" id={S("managed", "A managed app instead?")} aria-labelledby="managed-h">
          <h2 className="h2" id="managed-h">
            <Split {...ic} />
            A managed app instead of your own?
          </h2>
          <p className="lede">
            Integration platforms such as Composio run their own, already approved OAuth app for many providers, so users can
            connect before yours is approved. Your own app gives you your brand on the consent screen, your own scopes and your
            own rate limits, at the price of the steps above.
          </p>
          <dl className="dl">
            <dt>Managed app for this toolkit</dt>
            <dd>{yesNo(guide.composio.managedOAuth)}</dd>
            <dt>Covers this path</dt>
            <dd>
              <CoverIcon v={h.useCase.managedCovers.value} /> {yesNo(h.useCase.managedCovers.value)}. {h.useCase.managedCovers.note}{" "}
              <Refs ids={h.useCase.managedCovers.claimIds} />
            </dd>
            <dt>Suggested start</dt>
            <dd>{guide.switchPlan.startOn === "managed" ? "Composio's managed app, then your own" : "Your own app from day one"}</dd>
          </dl>
          {(guide.switchPlan.switchWhen.length > 0 || guide.switchPlan.switchCost.length > 0) && (
            <div className="two" style={{ marginTop: 20 }}>
              {guide.switchPlan.switchWhen.length > 0 && (
                <div>
                  <p className="sub-h">Switch to your own app when</p>
                  <ul className="list-plain">
                    {guide.switchPlan.switchWhen.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                </div>
              )}
              {guide.switchPlan.switchCost.length > 0 && (
                <div>
                  <p className="sub-h">What switching costs</p>
                  <ul className="list-plain">
                    {guide.switchPlan.switchCost.map((w) => (
                      <li key={w}>{w}</li>
                    ))}
                  </ul>
                  <p style={{ marginTop: 6 }}>
                    <Refs ids={guide.switchPlan.claimIds} />
                  </p>
                </div>
              )}
            </div>
          )}
          {h.useCase.scopes.length > 0 && (
            <>
              <p className="sub-h" style={{ marginTop: 24 }}>
                <KeyRound {...sm} />
                Scopes this path asks for
              </p>
              <div className="box" style={{ overflow: "hidden" }}>
                <table className="table">
                  <thead>
                    <tr>
                      <th scope="col">Scope</th>
                      <th scope="col">Tier</th>
                      <th scope="col">What the agent uses it for</th>
                      <th scope="col">Sources</th>
                    </tr>
                  </thead>
                  <tbody>
                    {h.useCase.scopes.map((s, i) => (
                      <tr key={`${s.name}-${i}`}>
                        <td>
                          <code>{s.name}</code>
                        </td>
                        <td>{s.tier && s.tier !== "none" ? s.tier : "None"}</td>
                        <td>{s.purpose}</td>
                        <td>
                          <Refs ids={s.claimIds} lead="" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
      )}

      {!partial && <ComposioBox guide={guide} Refs={Refs} sectionId={S("composio", "Using Composio")} />}

      {guide.videos.length > 0 && (
        <section className="section" id={S("videos", "Watch it done")} aria-labelledby="videos-h">
          <h2 className="h2" id="videos-h">
            <MonitorPlay {...ic} />
            Watch it done
          </h2>
          <p className="lede">See the screens before you start. The steps above are newer than any video.</p>
          <div className="videos">
            {guide.videos.map((v) => (
              <figure key={v.youtubeId}>
                <VideoFacade id={v.youtubeId} title={v.title} />
                <figcaption className="video-meta">
                  <span className="video-title">{v.title}</span>
                  <span className="video-channel">
                    {v.channel}
                    <ProviderChannel official={v.official} />
                  </span>
                  <span>{v.note}</span>
                  <span>
                    Confirmed on YouTube {prettyDate(v.checkedOn)}.{" "}
                    <a href={`https://www.youtube.com/watch?v=${v.youtubeId}`}>
                      Open on YouTube <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
                    </a>
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <OfficialDocs guide={guide} claimNum={claimNum} sectionId={S("docs", "What the official docs say")} />

      {guide.gotchas.length > 0 && (
        <section className="section" id={S("gotchas", "Where the docs get it wrong")} aria-labelledby="gotchas-h">
          <h2 className="h2" id="gotchas-h">
            <FileExclamationPoint {...ic} />
            Where the docs get it wrong
          </h2>
          <p className="lede">Pages that are out of date or disagree with each other. Worth knowing before you follow them.</p>
          <ul className="divided">
            {guide.gotchas.map((g) => (
              <li key={g.title}>
                <p style={{ fontWeight: 600 }}>{g.title}</p>
                <p style={{ maxWidth: "68ch" }}>{g.detail}</p>
                <Refs ids={g.claimIds} />
              </li>
            ))}
          </ul>
        </section>
      )}

      {guide.guidance.length > 0 && (
        <section className="section" id={S("checklists", "Checklists")} aria-labelledby="checklists-h">
          <h2 className="h2" id="checklists-h">
            <ListChecks {...ic} />
            Checklists
          </h2>
          {guide.guidance.map((g) => (
            <div key={g.title} style={{ marginTop: 16 }}>
              <p className="sub-h">{g.title}</p>
              <ul className="checks">
                {g.items.map((i) => (
                  <li key={i}>{i}</li>
                ))}
              </ul>
              {g.claimIds.length > 0 && (
                <p style={{ marginTop: 6 }}>
                  <Refs ids={g.claimIds} lead="Based on" />
                </p>
              )}
            </div>
          ))}
        </section>
      )}

      {guide.couldNotVerify.length > (partial ? 1 : 0) && (
        <section className="section" id={S("unverified", "Could not verify")} aria-labelledby="unverified-h">
          <h2 className="h2" id="unverified-h">
            <SearchX {...ic} />
            Could not verify
          </h2>
          <p className="lede">Things a developer would want to know that no official page settled. Kept here, not hidden.</p>
          <ul className="list-plain">
            {guide.couldNotVerify.slice(partial ? 1 : 0).map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        </section>
      )}

      {guide.kind === "library" ? (
        <HandsOn guide={guide} sectionId={S("handson", "Tested by hand")} />
      ) : (
        <RunLog guide={guide} sectionId={S("run", "How the agent built this")} />
      )}
    </>
  );

  return (
    <div className="guide">
      <article className="guide-main">
        <header className="guide-head">
          <AppLogo name={guide.app.name} slug={slug} size={64} eager />
          <div className="guide-head-text">
            <h1>
              {guide.app.name}
              {provider !== guide.app.name && <span className="by">by {provider}</span>}
            </h1>
            <StatusLine status={guide.status} long suffix={`. Last checked ${prettyDate(guide.lastChecked)}`} />
          </div>
          <div className="guide-actions">
            <CopyButton label="Copy link" done="Copied" />
            {guide.app.developerPortal && (
              <a className="btn btn-sm" href={guide.app.developerPortal}>
                <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
                Developer portal
              </a>
            )}
            {guide.app.docsHome && (
              <a className="btn btn-sm" href={guide.app.docsHome}>
                <ExternalLink size={16} strokeWidth={1.75} aria-hidden="true" />
                Docs
              </a>
            )}
          </div>
        </header>
        <p className="guide-line">{guide.oneLiner}</p>

        {generated && guide.run && !partial && (
          <div className={`note guide-banner ${guide.run.quotesMatched < 3 ? "note-wait" : ""}`}>
            <Bot {...sm} />
            <p>
              Written by the agent on {prettyDate(guide.run.builtAt)} from {guide.run.pagesRead.length} pages.{" "}
              {guide.run.quotesMatched} of {guide.run.quotesTotal} quotes matched the page they cite. Not reviewed by a human.
              {guide.run.quotesMatched < 3 && " Treat it as a draft: few claims could be checked."}
            </p>
          </div>
        )}
        {partial && (
          <div className="note note-stop guide-banner">
            <CircleDashed {...sm} />
            <p>{guide.couldNotVerify[0]}</p>
          </div>
        )}

        {!partial && (
          <>
            <section className="picker" aria-labelledby="picker-q">
              <h2 className="picker-q" id="picker-q">
                <Signpost {...sm} />
                Who connects, and what will your agent do?
              </h2>
              <ul className="picker-list">
                {guide.useCases.map((u) => {
                  const d = computeHeadline(guide, u.id).difficulty.value;
                  const A = AUDIENCE[u.whoConnects];
                  return (
                    <li key={u.id}>
                      <Link href={`${base}?uc=${u.id}`} className="pick" aria-current={u.id === h.useCase.id ? "true" : undefined} scroll={false}>
                        <span className="pick-dot" aria-hidden="true" />
                        <span>
                          <span className="pick-label">{u.label}</span>
                          <span className="pick-sub">
                            <A.icon size={14} strokeWidth={1.75} aria-hidden="true" />
                            {A.text}, {u.access === "read" ? "read only" : u.access === "write" ? "write" : "read and write"}
                          </span>
                        </span>
                        <Ladder level={d} />
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <p className="picker-why">
                {from ? <>Showing this path because you said &ldquo;{from}&rdquo;. </> : null}
                {h.useCase.summary}
              </p>
            </section>

            <section className={`verdict tone-${V.tone}`} aria-labelledby="verdict-q">
              <h2 className="verdict-q" id="verdict-q">
                Can I launch this week?
              </h2>
              <p className="verdict-a">
                <V.icon size={24} strokeWidth={2} aria-hidden="true" />
                {h.verdict.title}
              </p>
              <p className="verdict-detail">
                {h.verdict.detail}
                {h.verdict.startStep && h.verdict.kind !== "own" && (
                  <>
                    {" "}
                    <a href={`#step-${h.verdict.startStep.id}`}>Go to that step</a>
                  </>
                )}
              </p>
              <details className="verdict-rule">
                <summary>How this answer is worked out</summary>
                <p>{LAUNCH_RULE}</p>
              </details>
            </section>

            <Tiles h={h} />

            <SetupAgentBox appName={guide.app.name} guideId={guide.id} useCaseId={h.useCase.id} consoleUrl={consoleUrlFor(guide)} />

            <section className="route" aria-labelledby="route-h">
              <h3 className="sub-h" id="route-h">
                <Route {...sm} />
                Path to launch: {h.path.length} {h.path.length === 1 ? "step" : "steps"}, {gates.length}{" "}
                {gates.length === 1 ? "checkpoint" : "checkpoints"}
              </h3>
              <ol className="route-line">
                <li className="route-end start" aria-hidden="true">
                  Start
                </li>
                {h.path.map((s, i) => {
                  const gate = s.gate !== "none";
                  const G = gate ? GATE[s.gate as keyof typeof GATE] : null;
                  const tone = gate ? gateTone(gateRank(s)) : "";
                  return (
                    <li key={`${s.id}-${i}`} className={`route-stop ${gate ? `tone-${tone}` : ""}`}>
                      <a
                        href={`#step-${s.id}`}
                        aria-label={`Step ${i + 1} of ${h.path.length}: ${s.title}.${gate ? ` Checkpoint: ${gateWords(s)}.` : ""}`}
                      >
                        {G ? (
                          <span className="route-gate">
                            <G.icon size={14} strokeWidth={1.75} aria-hidden="true" />
                          </span>
                        ) : (
                          <span className="route-dot" />
                        )}
                        <span aria-hidden="true">{i + 1}</span>
                        <span className="route-bubble" aria-hidden="true">
                          {s.title}
                          {gate && <em>{waitWords(s)}</em>}
                        </span>
                      </a>
                    </li>
                  );
                })}
                <li className="route-end finish" aria-hidden="true">
                  <Flag {...sm} />
                  Launch
                </li>
              </ol>
            </section>

            <p className="who-line">
              {(["you", "agent-drafts-you-submit", "agent", "provider"] as const).map((a) => {
                const A = ACTOR[a];
                const n = a === "you" ? h.split.you : a === "agent" ? h.split.agent : a === "provider" ? h.split.provider : h.split.drafts;
                return (
                  <span key={a}>
                    <A.icon {...sm} />
                    <strong>{n}</strong> {a === "provider" ? `by ${provider}` : A.short}
                  </span>
                );
              })}
            </p>

            <details className="founder">
              <summary>
                <ClipboardList {...sm} />
                Summary for your founder or PM
              </summary>
              <div className="founder-body">
                {h.founderSummary.map((l) => (
                  <p key={l}>{l}</p>
                ))}
                <CopyButton text={h.founderSummary.join("\n")} label="Copy summary" />
              </div>
            </details>
          </>
        )}

        {body}

        {guide.kind === "library" && from && (
          <p className="hint" style={{ marginTop: 40 }}>
            This app is in the checked library, so you got the checked guide.{" "}
            <Link href={`/?app=${encodeURIComponent(guide.app.name)}&force=1#check`}>Watch the agent write one anyway</Link>
          </p>
        )}
      </article>

      <aside className="rail" aria-label="On this page">
        <p className="rail-h">On this page</p>
        <ul className="rail-list">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`}>{s.title}</a>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

type RefsT = (p: { ids: string[]; lead?: string }) => React.ReactNode;

function CoverIcon({ v }: { v: "yes" | "no" | "unknown" }) {
  const I = v === "yes" ? CircleCheck : v === "no" ? CircleX : CircleQuestionMark;
  return <I size={16} strokeWidth={1.75} aria-hidden="true" style={{ verticalAlign: "-3px" }} />;
}

function Tiles({ h }: { h: Headline }) {
  return (
    <div className="tiles" role="list" aria-label="This path at a glance">
      <div className="tile" role="listitem">
        <p className="tile-name">
          <ChartNoAxesColumnIncreasing {...sm} />
          Difficulty
        </p>
        <p className="tile-value">
          <Ladder level={h.difficulty.value} />
        </p>
        <p className="tile-detail">{h.difficulty.detail}</p>
        <EvidenceTag label={h.difficulty.label} />
        <details className="tile-why">
          <summary>The ladder</summary>
          <ul>
            {DIFFICULTY_RULE.map((r, i) => (
              <li key={r}>
                <Ladder level={DIFFICULTIES[i]} word={false} />
                <span>{r}</span>
              </li>
            ))}
          </ul>
        </details>
      </div>
      <div className="tile" role="listitem">
        <p className="tile-name">
          <Timer {...sm} />
          Your work
        </p>
        <p className="tile-value">{h.work.text}</p>
        <p className="tile-detail">{h.work.detail}</p>
        <EvidenceTag label={h.work.label} />
      </div>
      <div className="tile" role="listitem">
        <p className="tile-name">
          <Hourglass {...sm} />
          Approval wait
        </p>
        <p className="tile-value">{h.wait.text}</p>
        <p className="tile-detail">{h.wait.detail}</p>
        <EvidenceTag label={h.wait.label} />
      </div>
      <div className="tile" role="listitem">
        <p className="tile-name">
          <Construction {...sm} />
          Blockers
        </p>
        <p className="tile-value">{h.blockers.text}</p>
        <p className="tile-detail">{h.blockers.detail}</p>
        <EvidenceTag label={h.blockers.label} />
      </div>
    </div>
  );
}

function StepItem({ n, total, step: s, Refs, generated }: { n: number; total: number; step: Step; Refs: RefsT; generated: boolean }) {
  const gate = s.gate !== "none";
  const actor = ACTOR[s.actor];
  const G = gate ? GATE[s.gate as keyof typeof GATE] : null;
  const tone = gate ? `tone-${gateTone(gateRank(s))}` : "";
  return (
    <li id={`step-${s.id}`} className={`step ${tone}`}>
      {G ? (
        <span className="step-marker is-gate" aria-hidden="true">
          <G.icon size={16} strokeWidth={1.75} />
        </span>
      ) : (
        <span className="step-marker" aria-hidden="true">
          {n}
        </span>
      )}
      <div>
        <h3 className="step-title">
          <span className="sr-only">
            Step {n} of {total}:{" "}
          </span>
          {gate && (
            <span className="step-num" aria-hidden="true">
              Step {n}
            </span>
          )}
          {s.title}
        </h3>
        <p className="step-tags">
          <span>
            <actor.icon size={16} strokeWidth={1.75} aria-hidden="true" />
            {actor.text}
          </span>
          {G && (
            <span className="gate-tag">
              <G.icon size={16} strokeWidth={1.75} aria-hidden="true" />
              {capitalise(gateWords(s))}
            </span>
          )}
          {gate && isWaitingStep(s) && (
            <span>
              <Hourglass size={16} strokeWidth={1.75} aria-hidden="true" />
              {waitWords(s)}
            </span>
          )}
          {s.effortMinutes && (
            <span>
              <Timer size={16} strokeWidth={1.75} aria-hidden="true" />
              About {minutesText(s.effortMinutes.min, s.effortMinutes.max)}
            </span>
          )}
        </p>
      </div>
      <div className="step-body">
        <p>{s.detail}</p>
        {s.substeps.length > 0 && (
          <ol>
            {s.substeps.map((x, i) => (
              <li key={i}>{x}</li>
            ))}
          </ol>
        )}
        {(s.agentCan || s.youMust) && (
          <div className="who">
            {s.agentCan && (
              <div>
                <strong>
                  <Bot size={16} strokeWidth={1.75} aria-hidden="true" />
                  An agent can
                </strong>
                {s.agentCan}
              </div>
            )}
            {s.youMust && (
              <div>
                <strong>
                  <UserRound size={16} strokeWidth={1.75} aria-hidden="true" />
                  You must
                </strong>
                {s.youMust}
              </div>
            )}
          </div>
        )}
        {s.links.length > 0 && (
          <p className="links">
            {s.links.map((l, i) => (
              <a key={`${l.url}-${i}`} href={l.url}>
                {l.label}
                <ExternalLink size={13} strokeWidth={1.75} aria-hidden="true" />
              </a>
            ))}
          </p>
        )}
        {s.agentPrompt && (
          <details className="disclosure">
            <summary>
              <SquareTerminal size={16} strokeWidth={1.75} aria-hidden="true" />
              Prompt for your coding agent
            </summary>
            <div className="disclosure-body">
              {generated && <p className="hint">Written by the model and not checked against any page. Read it before you paste it into an agent.</p>}
              <pre>{s.agentPrompt}</pre>
              <CopyButton text={s.agentPrompt} label="Copy prompt" />
            </div>
          </details>
        )}
        {s.ifBlocked.length > 0 && (
          <div className="blocked">
            <p className="blocked-title">
              <LifeBuoy size={16} strokeWidth={1.75} aria-hidden="true" />
              If you are blocked
            </p>
            {s.ifBlocked.map((b, i) => (
              <div key={i} className="blocked-item">
                <p style={{ fontWeight: 600 }}>{b.symptom}</p>
                <dl className="dl">
                  <dt>Why</dt>
                  <dd>{b.cause}</dd>
                  <dt>Fix</dt>
                  <dd>{b.fix}</dd>
                </dl>
                {b.claimIds.length > 0 ? (
                  <Refs ids={b.claimIds} />
                ) : (
                  b.estimateReason && (
                    <p className="refs">
                      <EvidenceTag label="estimate" /> {b.estimateReason}
                    </p>
                  )
                )}
              </div>
            ))}
          </div>
        )}
        <Refs ids={[...s.claimIds, ...(s.wait?.claimIds ?? []), ...(s.effortMinutes ? [s.effortMinutes.claimId] : [])]} />
      </div>
    </li>
  );
}

function ComposioBox({ guide, Refs, sectionId }: { guide: Guide; Refs: RefsT; sectionId: string }) {
  const c = guide.composio;
  const slug = c.toolkitSlug !== "none" ? c.toolkitSlug : null;
  return (
    <section className="section" id={sectionId} aria-labelledby="composio-h">
      <h2 className="h2" id="composio-h">
        <Plug {...ic} />
        Using Composio with your own app
      </h2>
      <div className="two">
        <dl className="dl">
          <dt>Toolkit</dt>
          <dd style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <AppLogo name={guide.app.name} slug={slug} size={20} />
            {c.toolkitDocsUrl ? (
              <a href={c.toolkitDocsUrl}>
                <code>{c.toolkitSlug}</code>
              </a>
            ) : (
              <code>{c.toolkitSlug}</code>
            )}
          </dd>
          <dt>Auth schemes</dt>
          <dd>{c.authSchemes.length ? c.authSchemes.join(", ") : "Not listed"}</dd>
          {c.fields.length > 0 && (
            <>
              <dt>Fields you paste</dt>
              <dd className="chips">
                {c.fields.map((f) => (
                  <code key={f}>{f}</code>
                ))}
              </dd>
            </>
          )}
        </dl>
        <div>
          <p className="sub-h">Redirect URI</p>
          <p style={{ fontSize: 15, lineHeight: "23px" }}>
            Copy it from your own auth config in the Composio dashboard, register exactly that value with {guide.app.provider},
            and set <code>oauth_redirect_uri</code> to the same string.
          </p>
          {c.redirectUriInDocs && (
            <>
              <p className="hint" style={{ marginTop: 10 }}>
                What this toolkit&rsquo;s page shows today
              </p>
              <div className="uri">
                <input readOnly value={c.redirectUriInDocs} aria-label="Redirect URI shown on Composio's toolkit page" />
                <CopyButton text={c.redirectUriInDocs} label="Copy" />
              </div>
            </>
          )}
          <p className="hint" style={{ marginTop: 10, display: "flex", gap: 6 }}>
            <GitCompareArrows size={14} strokeWidth={1.75} aria-hidden="true" style={{ marginTop: 2 }} />
            Composio&rsquo;s pages print two different paths, /api/v1/auth-apps/add and /api/v3/toolkits/auth/callback, so trust the
            dashboard.
          </p>
          {c.note && <p style={{ marginTop: 8, fontSize: 15 }}>{c.note}</p>}
          <p style={{ marginTop: 8 }}>
            <Refs ids={c.claimIds} />
          </p>
        </div>
      </div>
    </section>
  );
}

function OfficialDocs({ guide, claimNum, sectionId }: { guide: Guide; claimNum: Map<string, number>; sectionId: string }) {
  const rendered = new Set<string>();
  const docUrls = new Set(guide.docs.map((d) => d.url));
  const pointsFor = (url: string) => guide.claims.filter((c) => c.sources.some((s) => s.url === url));
  const otherUrls = [...new Set(guide.claims.flatMap((c) => c.sources.map((s) => s.url)).filter((u) => !docUrls.has(u)))];
  const unsourced = guide.claims.filter((c) => c.sources.length === 0);
  const docs = [
    ...guide.docs,
    ...otherUrls.map((url) => ({ url, title: titleFromUrl(url), publisher: hostOf(url), summary: "" })),
  ];
  if (docs.length === 0 && unsourced.length === 0) return null;

  const Point = ({ c, url }: { c: Claim; url: string }) => {
    const first = !rendered.has(c.id);
    rendered.add(c.id);
    // A claim can quote the same page more than once: show every quote, each with its own jump link.
    const srcs = c.sources.filter((s) => s.url === url);
    const quoted = srcs.filter((s) => s.quote.trim());
    const otherPages = new Set(c.sources.map((s) => s.url).filter((u) => u !== url)).size;
    return (
      <li className="claim" id={first ? c.id : undefined}>
        <span className="claim-num">{claimNum.get(c.id)}</span>
        <div>
          <p>{c.text}</p>
          {quoted.map((s, i) => (
            <figure key={`${c.id}-${i}`}>
              <blockquote className="quote">&ldquo;{displayQuote(s.quote)}&rdquo;</blockquote>
              <figcaption className="claim-foot">
                <span>Read on {prettyDate(s.fetchedAt)}.</span>
                <a href={textFragmentUrl(url, s.quote)}>
                  <TextSearch size={14} strokeWidth={1.75} aria-hidden="true" />
                  See it on the page
                </a>
              </figcaption>
            </figure>
          ))}
          <div className="claim-foot">
            <EvidenceTag label={c.label} />
            {quoted.length === 0 && srcs[0] && <span>Read on {prettyDate(srcs[0].fetchedAt)}.</span>}
            {otherPages > 0 && (
              <span>
                Also quoted from {otherPages} other {otherPages === 1 ? "page" : "pages"} in this list
                {c.label === "docs-disagree" ? ", which says something different" : ""}.
              </span>
            )}
          </div>
        </div>
      </li>
    );
  };

  return (
    <section className="section" id={sectionId} aria-labelledby="docs-h">
      <h2 className="h2" id="docs-h">
        <BookOpenText {...ic} />
        What the official docs say
      </h2>
      <p className="lede">
        Every fact this guide uses, under the page it comes from, in that page&rsquo;s own words. Open a page for the full text;
        &ldquo;See it on the page&rdquo; jumps to the quoted passage in browsers that support it.
      </p>
      {docs.map((d) => {
        const pts = pointsFor(d.url);
        return (
          <div key={d.url} className="doc">
            <div className="doc-head">
              <span className="doc-host">
                {d.publisher !== hostOf(d.url) ? `${d.publisher}, ` : ""}
                {hostOf(d.url)}
              </span>
              <a className="doc-title" href={d.url}>
                {d.title}
                <ExternalLink size={14} strokeWidth={1.75} aria-hidden="true" />
              </a>
              {d.summary && <p className="doc-summary">{d.summary}</p>}
            </div>
            {pts.length > 0 && (
              <ul className="claims">
                {pts.map((c) => (
                  <Point key={c.id} c={c} url={d.url} />
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {unsourced.length > 0 && (
        <div className="doc">
          <div className="doc-head">
            <span className="doc-host">This guide</span>
            <p className="doc-title">Estimates and checks</p>
            <p className="doc-summary">Numbers no official page gives, each with its reason, and values read from APIs.</p>
          </div>
          <ul className="claims">
            {unsourced.map((c) => (
              <li key={c.id} className="claim" id={c.id}>
                <span className="claim-num">{claimNum.get(c.id)}</span>
                <div>
                  <p>{c.text}</p>
                  {c.estimateReason && <p className="hint">Why: {c.estimateReason}</p>}
                  {c.testedOn && (
                    <p className="hint">
                      Tested on {prettyDate(c.testedOn)}
                      {c.evidenceFile ? ` (${c.evidenceFile})` : ""}
                    </p>
                  )}
                  <div className="claim-foot">
                    <EvidenceTag label={c.label} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

function HandsOn({ guide, sectionId }: { guide: Guide; sectionId: string }) {
  const ho = guide.handsOn;
  return (
    <section className="section" id={sectionId} aria-labelledby="handson-h">
      <h2 className="h2" id="handson-h">
        <FlaskConical {...ic} />
        Tested by hand
      </h2>
      {ho.status === "not-run" || ho.entries.length === 0 ? (
        <div className="note">
          <CircleDashed {...sm} />
          <p>
            Not set up by hand yet. Claims labelled {LABEL.official.text} are quoted from the provider&rsquo;s or Composio&rsquo;s own
            pages, with the quote matched by code. Estimates, API checks and open questions carry their own labels.
          </p>
        </div>
      ) : (
        <div className="box" style={{ overflow: "hidden" }}>
          {ho.summary && <p style={{ padding: "12px 12px 0" }}>{ho.summary}</p>}
          <table className="table">
            <thead>
              <tr>
                <th scope="col">Date</th>
                <th scope="col">What</th>
                <th scope="col">Result</th>
              </tr>
            </thead>
            <tbody>
              {ho.entries.map((e, i) => (
                <tr key={i}>
                  <td className="tabular">{prettyDate(e.date)}</td>
                  <td>{e.what}</td>
                  <td>{e.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function RunLog({ guide, sectionId }: { guide: Guide; sectionId: string }) {
  const r = guide.run;
  if (!r) return null;
  return (
    <section className="section" id={sectionId} aria-labelledby="run-h">
      <h2 className="h2" id="run-h">
        <ScrollText {...ic} />
        How the agent built this
      </h2>
      <dl className="dl" style={{ marginBottom: 16 }}>
        <dt>Asked about</dt>
        <dd>{r.input}</dd>
        <dt>Official domain</dt>
        <dd>
          {r.resolvedDomain ?? "None found"}
          {r.resolvedDomain && r.domainSource && (
            <span className="hint">
              {" "}
              {r.domainSource === "typed"
                ? "(the address typed in, used as given and not checked)"
                : r.domainSource === "composio"
                  ? "(linked from Composio's toolkit page)"
                  : "(a search result whose domain carries the app's name)"}
            </span>
          )}
        </dd>
        <dt>Model</dt>
        <dd>{r.model ?? "None (written without AI)"}</dd>
        <dt>Pages read</dt>
        <dd>
          {r.pagesRead.length ? (
            <ul className="list-plain" style={{ paddingLeft: 0, listStyle: "none" }}>
              {r.pagesRead.map((u) => (
                <li key={u} style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                  <FileText size={14} strokeWidth={1.75} aria-hidden="true" style={{ marginTop: 5 }} />
                  <a href={u}>{titleFromUrl(u)}</a>
                </li>
              ))}
            </ul>
          ) : (
            "None"
          )}
        </dd>
      </dl>
      <div className="box" style={{ overflow: "hidden" }}>
        <table className="table">
          <thead>
            <tr>
              <th scope="col">Step</th>
              <th scope="col">Result</th>
              <th scope="col" className="num">
                Time
              </th>
            </tr>
          </thead>
          <tbody>
            {r.steps.map((s, i) => (
              <tr key={i}>
                <td>{s.name}</td>
                <td>{s.note || s.status}</td>
                <td className="num">{(s.ms / 1000).toFixed(1)} s</td>
              </tr>
            ))}
            {r.attempts.map((a, i) => (
              <tr key={`a${i}`}>
                <td>model attempt {i + 1}</td>
                <td>
                  {a.model}: {a.result}
                </td>
                <td className="num">{(a.ms / 1000).toFixed(1)} s</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 12 }}>
        <Link href={`/?app=${encodeURIComponent(r.input)}#check`} style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
          <RotateCcw size={16} strokeWidth={1.75} aria-hidden="true" />
          Run the agent again for {guide.app.name}
        </Link>
      </p>
    </section>
  );
}

function waitWords(s: Step): string {
  if (!isWaitingStep(s)) return capitalise(gateWords(s));
  if (!s.wait?.known) return "No official timeline";
  return `Wait ${formatDayRange(s.wait.min ? (toDays(s.wait.min) ?? 0) : 0, toDays(s.wait.max))}`;
}

function minutesText(min: number, max: number) {
  const f = (m: number) => (m < 60 ? `${m} min` : `${+(m / 60).toFixed(1)} h`);
  return min === max ? f(max) : `${f(min)} to ${f(max)}`;
}

function yesNo(v: "yes" | "no" | "unknown") {
  return v === "yes" ? "Yes" : v === "no" ? "No" : "Unknown";
}

function capitalise(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

function titleFromUrl(url: string) {
  try {
    const u = new URL(url);
    const last = u.pathname.split("/").filter(Boolean).pop() ?? u.hostname;
    return decodeURIComponent(last)
      .replace(/\.(md|html?)$/, "")
      .replace(/[-_]+/g, " ")
      .replace(/^\w/, (c) => c.toUpperCase());
  } catch {
    return url;
  }
}

/** The stored quote is verbatim reader text (markdown included); show it as plain words. */
function displayQuote(q: string) {
  return q
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\\([\\`*_{}[\]()#+\-.!|>&])/g, "$1")
    .replace(/\*\*|__|`/g, "")
    .replace(/(^|\s)[*_](\S[^*_]*\S)[*_](?=\s|[.,;:]|$)/g, "$1$2")
    .replace(/\s+/g, " ")
    .trim();
}

/** Link that scrolls to the quoted words on the original page (Text Fragments). */
function textFragmentUrl(url: string, quote: string) {
  const clean = displayQuote(quote).split(/\.\.\.|…/)[0].trim();
  const words = clean.split(" ");
  if (words.length < 4) return url;
  const start = words.slice(0, Math.min(8, words.length)).join(" ");
  return `${url.split("#")[0]}#:~:text=${encodeURIComponent(start).replace(/-/g, "%2D")}`;
}
