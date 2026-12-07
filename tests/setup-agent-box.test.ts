// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SetupAgentBox } from "../components/SetupAgentBox";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let host: HTMLDivElement;
let root: Root;
const props = { appName: "LinkedIn", guideId: "gen_1", useCaseId: "customers", consoleUrl: "https://www.linkedin.com/developers/apps/new" as string | null };
const render = async (p = props) => act(async () => root.render(createElement(SetupAgentBox, p)));

beforeEach(() => {
  delete document.documentElement.dataset.oauthSetupAgent;
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("SetupAgentBox", () => {
  it("links to the install page when the agent isn't installed", async () => {
    await render();
    const a = host.querySelector("a")!;
    expect(a.textContent).toBe("Get the agent");
    expect(a.getAttribute("href")).toBe("/setup-agent?app=gen_1");
    expect(host.querySelector("[data-oauth-agent-start]")).toBeNull();
  });

  it("shows the start button once the agent says it's installed", async () => {
    await render();
    await act(async () => {
      document.documentElement.dataset.oauthSetupAgent = "0.2.0";
      window.dispatchEvent(new Event("oauth-setup-agent-ready"));
    });
    const b = host.querySelector<HTMLButtonElement>("button[data-oauth-agent-start]")!;
    expect(b.textContent).toContain("Set this up with the agent");
    expect(b.dataset).toMatchObject({ app: "LinkedIn", guideId: "gen_1", useCaseId: "customers", consoleUrl: props.consoleUrl });
  });

  it("never shows the start button without a console to open", async () => {
    document.documentElement.dataset.oauthSetupAgent = "0.2.0";
    await render({ ...props, consoleUrl: null });
    expect(host.querySelector("[data-oauth-agent-start]")).toBeNull();
    expect(host.querySelector("a")?.textContent).toBe("Get the agent");
  });

  it("asks for a click on the icon when Chrome didn't open the panel", async () => {
    document.documentElement.dataset.oauthSetupAgent = "0.2.0";
    await render();
    const b = host.querySelector<HTMLButtonElement>("button[data-oauth-agent-start]")!;
    await act(async () => {
      b.dataset.agentStatus = "click-icon";
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(host.textContent).toContain("Click the OAuth Setup Agent icon in Chrome's toolbar to continue.");
  });
});
