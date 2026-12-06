import {
  BadgeCheck,
  Bot,
  BookCheck,
  Braces,
  BriefcaseBusiness,
  BuildingComplex,
  CircleCheck,
  CircleDashed,
  CircleQuestionMark,
  CircleX,
  EqualApproximately,
  FilePenLine,
  FlaskConical,
  Gauge,
  GitCompareArrows,
  Landmark,
  SearchX,
  ShieldCheck,
  Signature,
  Stamp,
  Store,
  TextQuote,
  UserLock,
  UserRound,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { Actor, EvidenceLabel, Gate, Guide, WhoConnects } from "@/lib/guide-schema";
import { DIFFICULTIES, type Difficulty, type VerdictKind } from "@/lib/headline";

/** One icon, one meaning, everywhere on the site. Icons always sit next to their words. */
export const ACTOR: Record<Actor, { icon: LucideIcon; text: string; short: string }> = {
  you: { icon: UserRound, text: "You do this", short: "by you" },
  agent: { icon: Bot, text: "An agent can do this", short: "by an agent" },
  "agent-drafts-you-submit": { icon: FilePenLine, text: "Agent drafts, you submit", short: "drafted for you" },
  provider: { icon: Landmark, text: "Provider's turn", short: "by the provider" },
};

export const AUDIENCE: Record<WhoConnects, { icon: LucideIcon; text: string }> = {
  team: { icon: Users, text: "Only your team connects" },
  customers: { icon: BuildingComplex, text: "Your customers connect" },
};

export const GATE: Record<Exclude<Gate, "none">, { icon: LucideIcon; text: string }> = {
  "install-cap": { icon: UserLock, text: "Install cap" },
  "rate-cap": { icon: Gauge, text: "Rate cap" },
  review: { icon: Stamp, text: "Review" },
  "terms-agreement": { icon: Signature, text: "Terms agreement" },
  "marketplace-gate": { icon: Store, text: "Marketplace requirement" },
  "security-assessment": { icon: ShieldCheck, text: "Security assessment" },
  "business-verification": { icon: BriefcaseBusiness, text: "Business verification" },
};

export const LABEL: Record<EvidenceLabel, { icon: LucideIcon; text: string; meaning: string }> = {
  tested: { icon: FlaskConical, text: "Tested", meaning: "Done by hand on a date, with evidence kept." },
  official: {
    icon: TextQuote,
    text: "Official",
    meaning: "Quoted word for word from the provider's or Composio's own page; code matched the quote.",
  },
  checked: { icon: Braces, text: "Checked", meaning: "A value read from an API, such as Composio's toolkit API." },
  "docs-disagree": {
    icon: GitCompareArrows,
    text: "Docs disagree",
    meaning: "Two official pages say different things. Both quotes are kept; the larger wait is used.",
  },
  estimate: {
    icon: EqualApproximately,
    text: "Estimate",
    meaning: "A judgment with a stated reason. Never used for an official review wait.",
  },
  "could-not-verify": {
    icon: SearchX,
    text: "Could not verify",
    meaning: "Nothing solid found, or the quote was not on the page it cites.",
  },
};

export const STATUS: Record<Guide["status"], { icon: LucideIcon; text: string; short: string }> = {
  tested: { icon: FlaskConical, text: "Set up by hand and checked against the official docs", short: "Set up by hand" },
  "docs-checked": {
    icon: BookCheck,
    text: "Checked against the official docs; not set up by hand yet",
    short: "Checked against the docs",
  },
  generated: { icon: Bot, text: "Written by the live agent; not reviewed by a human", short: "Written by the agent" },
  partial: { icon: CircleDashed, text: "Partial: the agent could not finish this guide", short: "Partial guide" },
};

export const VERDICT: Record<VerdictKind, { icon: LucideIcon; tone: "go" | "wait" | "stop" }> = {
  own: { icon: CircleCheck, tone: "go" },
  managed: { icon: CircleCheck, tone: "go" },
  "test-managed": { icon: CircleQuestionMark, tone: "wait" },
  "not-yet": { icon: CircleX, tone: "stop" },
};

/** Easy is go, Medium and Hard wait, Very hard stop. The number of filled bars is the rung. */
export function toneOf(d: Difficulty): "go" | "wait" | "stop" {
  return d === "Easy" ? "go" : d === "Very hard" ? "stop" : "wait";
}
/** Gate rank 1–2 waits, 3 stops (lib/headline gateRank). */
export function gateTone(rank: number): "wait" | "stop" {
  return rank >= 3 ? "stop" : "wait";
}

export function Ladder({ level, word = true, label }: { level: Difficulty; word?: boolean; label?: string }) {
  const rung = DIFFICULTIES.indexOf(level) + 1;
  return (
    <span className={`ladder tone-${toneOf(level)}`}>
      <span className="ladder-bars" role="img" aria-label={label ?? `Difficulty: ${level}, ${rung} of 4`}>
        {[1, 2, 3, 4].map((i) => (
          <i key={i} className={i <= rung ? "on" : undefined} />
        ))}
      </span>
      {word && (
        <span className="ladder-word" aria-hidden="true">
          {level}
        </span>
      )}
    </span>
  );
}

export function EvidenceTag({ label }: { label: EvidenceLabel | null }) {
  if (!label) return null;
  const { icon: Icon, text, meaning } = LABEL[label];
  return (
    <span className={`tag tag-${label}`} title={meaning}>
      <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
      {text}
    </span>
  );
}

export function StatusLine({ status, long = false, suffix }: { status: Guide["status"]; long?: boolean; suffix?: string }) {
  const { icon: Icon, text, short } = STATUS[status];
  return (
    <span className="status">
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      <span>
        {long ? text : short}
        {suffix}
      </span>
    </span>
  );
}

export function ProviderChannel({ official }: { official: boolean }) {
  return official ? (
    <span className="tag">
      <BadgeCheck size={14} strokeWidth={1.75} aria-hidden="true" />
      Provider&rsquo;s channel
    </span>
  ) : (
    <span className="tag tag-estimate">Not from the provider</span>
  );
}

/** The product mark: four rungs of the ladder, in ink. */
export function LadderMark() {
  return (
    <svg width="22" height="18" viewBox="0 0 22 18" aria-hidden="true" className="mark">
      <rect x="0" y="12" width="4" height="6" rx="1" />
      <rect x="6" y="8" width="4" height="10" rx="1" />
      <rect x="12" y="4" width="4" height="14" rx="1" />
      <rect x="18" y="0" width="4" height="18" rx="1" />
    </svg>
  );
}

export const prettyDate = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
};
