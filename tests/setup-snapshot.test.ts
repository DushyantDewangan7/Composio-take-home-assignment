// @vitest-environment happy-dom
import { beforeEach, describe, expect, it } from "vitest";
import { takeSnapshot } from "../extension/src/content/snapshot";

beforeEach(() => {
  document.body.innerHTML = "";
});

describe("takeSnapshot", () => {
  it("marks autocomplete inputs as comboboxes", () => {
    document.body.innerHTML = `<label for="p">LinkedIn Page</label><input id="p" aria-autocomplete="list">`;
    expect(takeSnapshot(document).elements[0].role).toBe("combobox");
  });

  it("redacts secret fields so their value never leaves the page", () => {
    document.body.innerHTML = `<label for="cs">Client secret</label><input id="cs" name="client_secret" value="abc123secret">
      <input name="client_id" value="Iv1.visible">`;
    const s = takeSnapshot(document);
    const secret = s.elements.find((e) => e.label === "Client secret")!;
    expect(secret.secret).toBe(true);
    expect(secret.value).toBe("[redacted]");
    expect(JSON.stringify(s)).not.toContain("abc123secret");
    expect(JSON.stringify(s)).toContain("Iv1.visible");
  });

  it("names an input from the label a wrapper above it carries (Asana's create-app form)", () => {
    document.body.innerHTML = `<div><div class="lbl">App name <span>*</span></div><div class="box"><input type="text"></div></div>`;
    const e = takeSnapshot(document).elements[0];
    expect(e.label || e.nearText).toBe("App name *");
  });

  it("flags a visible password field", () => {
    document.body.innerHTML = `<form><input type="text" name="login"><input type="password" name="pw"></form>`;
    const s = takeSnapshot(document);
    expect(s.signals.password).toBe(true);
    expect(s.elements.find((e) => e.type === "password")!.value).toBe("[redacted]");
  });

  it("flags a CAPTCHA iframe", () => {
    document.body.innerHTML = `<iframe src="https://www.google.com/recaptcha/api2/anchor?k=x"></iframe>`;
    expect(takeSnapshot(document).signals.captcha).toBe(true);
  });

  it("flags a one-time-code prompt", () => {
    document.body.innerHTML = `<h1>Two-factor authentication</h1><input name="otp" autocomplete="one-time-code">`;
    expect(takeSnapshot(document).signals.otp).toBe(true);
  });

  it("resolves labels from for=, aria-label and placeholder", () => {
    document.body.innerHTML = `<label for="n">Application name</label><input id="n">
      <input aria-label="Homepage URL"><input placeholder="https://example.com/callback">`;
    const labels = takeSnapshot(document).elements.map((e) => e.label);
    expect(labels).toEqual(["Application name", "Homepage URL", "https://example.com/callback"]);
  });

  it("tags elements with stable ids the agent can act on", () => {
    document.body.innerHTML = `<input name="a"><button>Next</button>`;
    const s = takeSnapshot(document);
    expect(s.elements.map((e) => e.id)).toEqual(["e1", "e2"]);
    expect(document.querySelector("button")!.getAttribute("data-sa-id")).toBe("e2");
    expect(takeSnapshot(document).elements.map((e) => e.id)).toEqual(["e1", "e2"]);
  });

  it("lists select options", () => {
    document.body.innerHTML = `<label for="t">Type</label><select id="t"><option value="w">Web application</option><option>Desktop</option></select>`;
    expect(takeSnapshot(document).elements[0].options).toEqual(["Web application", "Desktop"]);
  });

  it("stays under the size cap on a long page", () => {
    document.body.innerHTML = `<main><h1>Docs</h1><p>${"lorem ipsum ".repeat(2000)}</p><input name="x"></main>`;
    const s = takeSnapshot(document);
    expect(JSON.stringify(s).length).toBeLessThanOrEqual(12000);
    expect(s.elements).toHaveLength(1);
  });

  it("skips hidden inputs", () => {
    document.body.innerHTML = `<input type="hidden" name="csrf" value="tok"><input name="v">`;
    const s = takeSnapshot(document);
    expect(s.elements).toHaveLength(1);
    expect(JSON.stringify(s)).not.toContain("tok");
  });
});
