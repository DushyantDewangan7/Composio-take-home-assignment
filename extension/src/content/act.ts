import type { Action } from "../../../lib/setup-agent/types";

/** Carry out one approved action on the page, then re-read to prove it stuck. */

const find = (doc: Document, id: string) => doc.querySelector<HTMLElement>(`[data-sa-id="${CSS.escape(id)}"]`);

function fire(el: HTMLElement, ...types: string[]) {
  for (const t of types) el.dispatchEvent(new Event(t, { bubbles: true }));
}

function setValue(el: HTMLElement, value: string): boolean {
  el.focus?.();
  if (el.isContentEditable || el.getAttribute("contenteditable") === "true") {
    el.textContent = value;
    fire(el, "input", "change", "blur");
    return (el.textContent ?? "") === value;
  }
  const input = el as HTMLInputElement;
  // React and friends track the value through the prototype setter: call it so they notice.
  const proto = Object.getPrototypeOf(input);
  const native = Object.getOwnPropertyDescriptor(proto, "value")?.set;
  if (native) native.call(input, value);
  else input.value = value;
  fire(input, "input", "change");
  if (input.value === value) {
    fire(input, "blur");
    return true;
  }
  // Second strategy: plain assignment, then the same events.
  input.value = value;
  fire(input, "input", "change", "blur");
  return input.value === value;
}

function listContainer(el: HTMLElement): HTMLElement | null {
  let n: HTMLElement | null = el.parentElement;
  for (let i = 0; n && i < 3; i++, n = n.parentElement) if (n.querySelectorAll("input,textarea").length > 1 || /add/i.test(n.textContent ?? "")) return n;
  return el.parentElement;
}

export function applyAction(doc: Document, a: Action): { ok: boolean; detail: string } {
  const el = find(doc, a.id);
  if (!el) return { ok: false, detail: "element not found" };
  const value = a.value ?? "";
  switch (a.kind) {
    case "fill":
      return setValue(el, value) ? { ok: true, detail: "filled" } : { ok: false, detail: "didn't stick" };
    case "select": {
      const sel = el as HTMLSelectElement;
      if (sel.tagName.toLowerCase() !== "select") {
        el.click();
        return { ok: true, detail: "opened the list; pick the option next" };
      }
      const want = value.trim().toLowerCase();
      const opt = Array.from(sel.options).find((o) => (o.textContent ?? "").trim().toLowerCase() === want || o.value.toLowerCase() === want);
      if (!opt) return { ok: false, detail: `no option "${value}"` };
      sel.value = opt.value;
      fire(sel, "input", "change");
      return sel.value === opt.value ? { ok: true, detail: "selected" } : { ok: false, detail: "didn't stick" };
    }
    case "check": {
      const box = el as HTMLInputElement;
      const isChecked = () => (box.type === "checkbox" || box.type === "radio" ? box.checked : el.getAttribute("aria-checked") === "true");
      if (!isChecked()) el.click();
      if (!isChecked() && "checked" in box) {
        box.checked = true;
        fire(box, "change");
      }
      return isChecked() ? { ok: true, detail: "checked" } : { ok: false, detail: "didn't stick" };
    }
    case "addListItem": {
      const box = listContainer(el);
      const empty = () =>
        Array.from(box?.querySelectorAll<HTMLInputElement>("input:not([type=hidden]),textarea") ?? []).find((i) => !i.value);
      let target = empty();
      if (!target) {
        const add = Array.from(box?.querySelectorAll<HTMLElement>("button,[role=button]") ?? []).find((b) => /\badd\b/i.test(b.textContent ?? ""));
        add?.click();
        target = empty();
      }
      if (!target) return { ok: false, detail: "no empty row to add to" };
      return setValue(target, value) ? { ok: true, detail: "added" } : { ok: false, detail: "didn't stick" };
    }
    case "click":
      el.click();
      return { ok: true, detail: "clicked" };
  }
}
