import { z } from "zod";

/**
 * Shared by the site (/api/assist) and the OAuth Setup Agent extension.
 * Keep this file free of Node and browser APIs.
 */

export const ElementInfo = z.object({
  /** Run-local id the content script wrote to the element as data-sa-id ("e1", "e2", ...). */
  id: z.string().max(12),
  tag: z.string().max(20),
  type: z.string().max(30).default(""),
  role: z.string().max(30).default(""),
  label: z.string().max(200).default(""),
  nearText: z.string().max(200).default(""),
  required: z.boolean().default(false),
  /** Current value; "[redacted]" for secret fields. */
  value: z.string().max(500).default(""),
  options: z.array(z.string().max(120)).max(60).default([]),
  secret: z.boolean().default(false),
  disabled: z.boolean().default(false),
});
export type ElementInfo = z.infer<typeof ElementInfo>;

export const Signals = z.object({
  password: z.boolean(),
  captcha: z.boolean(),
  otp: z.boolean(),
  payment: z.boolean(),
  signIn: z.boolean(),
});

export const Snapshot = z.object({
  url: z.string().max(2000),
  origin: z.string().max(200),
  title: z.string().max(300),
  headings: z.array(z.string().max(200)).max(40),
  text: z.string().max(12000),
  elements: z.array(ElementInfo).max(300),
  frames: z.array(z.string().max(200)).max(20),
  signals: Signals,
});
export type Snapshot = z.infer<typeof Snapshot>;

export const ActionKind = z.enum(["fill", "select", "check", "addListItem", "click"]);
export const Action = z.object({
  kind: ActionKind,
  id: z.string(),
  value: z.string().max(2000).optional(),
  reason: z.string().max(300).default(""),
});
export type Action = z.infer<typeof Action>;

export const Ask = z.object({ field: z.string().max(60), label: z.string().max(120), why: z.string().max(300) });
export type Ask = z.infer<typeof Ask>;

export const Decision = z.object({
  message: z.string().max(1000).default(""),
  actions: z.array(Action).max(40).default([]),
  ask: z.array(Ask).max(10).default([]),
  handoff: z.object({ reason: z.string().max(500) }).nullable().default(null),
  stepDone: z.boolean().default(false),
  /** The client ID, when it is visible on the page. Not a secret. */
  clientId: z.string().max(300).nullable().default(null),
});
export type Decision = z.infer<typeof Decision>;

export type Risk = "auto" | "confirm" | "blocked";

/** The developer's answers: strings, or lists for redirect URIs, scopes and domains. */
export type Profile = Record<string, string | string[]>;

export interface IntakeField {
  key: string;
  label: string;
  hint: string;
  kind: "text" | "url" | "email" | "list";
  required: boolean;
}

export interface PlanStep {
  id: string;
  title: string;
  who: "agent" | "you" | "provider";
  detail: string;
  substeps: string[];
  links: string[];
  gate: string;
}

export interface RunLogEntry {
  at: string;
  url: string;
  kind: "observe" | "action" | "handover" | "ask" | "verify" | "error";
  detail: string;
  result?: string;
  model?: string;
}
