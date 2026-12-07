// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { applyAction } from "../extension/src/content/act";
import { takeSnapshot } from "../extension/src/content/snapshot";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("applyAction", () => {
  it("fills a field and fires the input event frameworks listen to", () => {
    document.body.innerHTML = `<input name="app">`;
    takeSnapshot(document);
    let seen = "";
    document.querySelector("input")!.addEventListener("input", (e) => (seen = (e.target as HTMLInputElement).value));
    expect(applyAction(document, { kind: "fill", id: "e1", value: "Acme Agent", reason: "" })).toEqual({ ok: true, detail: "filled" });
    expect(seen).toBe("Acme Agent");
  });

  it("reports a value that didn't stick", () => {
    document.body.innerHTML = `<input name="app">`;
    takeSnapshot(document);
    const input = document.querySelector("input")!;
    Object.defineProperty(input, "value", { get: () => "", set: () => {}, configurable: true });
    expect(applyAction(document, { kind: "fill", id: "e1", value: "Acme", reason: "" })).toEqual({ ok: false, detail: "didn't stick" });
  });

  it("selects an option by its text", () => {
    document.body.innerHTML = `<select><option value="d">Desktop</option><option value="w">Web application</option></select>`;
    takeSnapshot(document);
    expect(applyAction(document, { kind: "select", id: "e1", value: "Web application", reason: "" }).ok).toBe(true);
    expect(document.querySelector("select")!.value).toBe("w");
  });

  it("ticks a checkbox", () => {
    document.body.innerHTML = `<input type="checkbox" name="pkce">`;
    takeSnapshot(document);
    expect(applyAction(document, { kind: "check", id: "e1", reason: "" }).ok).toBe(true);
    expect(document.querySelector("input")!.checked).toBe(true);
  });

  it("adds a list item in the next empty input of the same list", () => {
    document.body.innerHTML = `<div class="uris"><input value="https://a/cb"><input value=""></div>`;
    takeSnapshot(document);
    expect(applyAction(document, { kind: "addListItem", id: "e1", value: "https://b/cb", reason: "" }).ok).toBe(true);
    expect(document.querySelectorAll("input")[1].value).toBe("https://b/cb");
  });

  it("fails cleanly on an unknown element", () => {
    expect(applyAction(document, { kind: "fill", id: "e42", value: "x", reason: "" })).toEqual({ ok: false, detail: "element not found" });
  });
});
