import { describe, expect, it } from "vitest";
import { splitAsks } from "../lib/setup-agent/asks";
import type { ElementInfo, Snapshot } from "../lib/setup-agent/types";

const el = (id: string, over: Partial<ElementInfo> = {}): ElementInfo => ({
  id, tag: "input", type: "text", role: "", label: "", nearText: "", required: false, value: "", options: [], secret: false, disabled: false, ...over,
});
const snap = (elements: ElementInfo[]): Snapshot => ({
  url: "https://www.linkedin.com/developers/apps/new", origin: "https://www.linkedin.com", title: "", headings: [], text: "", elements, frames: [],
  signals: { password: false, captcha: false, otp: false, payment: false, signIn: false },
});

describe("splitAsks", () => {
  it("hands over asks for uploads and pick-from-list fields, keeps typed ones", () => {
    const s = snap([el("e1", { type: "file", label: "Upload a logo" }), el("e2", { role: "combobox", label: "LinkedIn Page" })]);
    const r = splitAsks(
      [
        { field: "logo", label: "Upload a logo", why: "needs a file" },
        { field: "companyPage", label: "LinkedIn Page", why: "pick your company page" },
        { field: "dataDeletionUrl", label: "Data deletion URL", why: "Meta asks" },
      ],
      s,
    );
    expect(r.typed.map((a) => a.field)).toEqual(["dataDeletionUrl"]);
    expect(r.handover).toHaveLength(2);
    expect(r.handover[0]).toMatch(/Upload a logo/);
  });

  it("keeps a typed ask even when its label is near a combobox's wording", () => {
    const r = splitAsks([{ field: "supportEmail", label: "Support email", why: "LinkedIn shows it to users" }], snap([el("e2", { role: "combobox", label: "LinkedIn Page" })]));
    expect(r.typed).toHaveLength(1);
    expect(r.handover).toEqual([]);
  });
});
