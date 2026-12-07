import type { Ask, Snapshot } from "./types";

const PERSON_ONLY = /\b(upload|logo|image|icon|file|pick|choose|select)\b/i;

const sameLabel = (a: string, b: string) => {
  const x = a.trim().toLowerCase();
  const y = b.trim().toLowerCase();
  return Boolean(x && y) && (x.includes(y) || y.includes(x));
};

/**
 * The model asks for values it doesn't have. Some can't be typed into the panel: a file to upload,
 * or an option picked from the provider's own list. Those become hand-overs; the rest stay questions.
 */
export function splitAsks(asks: Ask[], snap: Snapshot): { typed: Ask[]; handover: string[] } {
  const typed: Ask[] = [];
  const handover: string[] = [];
  for (const a of asks) {
    const pickOrUpload = snap.elements.some((e) => (e.type === "file" || e.role === "combobox") && sameLabel(e.label || e.nearText, a.label));
    if (pickOrUpload || PERSON_ONLY.test(`${a.label} ${a.why}`)) handover.push(`${a.label}: ${a.why} Do this on the page yourself.`);
    else typed.push(a);
  }
  return { typed, handover };
}
