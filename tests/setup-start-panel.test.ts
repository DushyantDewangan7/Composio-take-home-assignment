// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

type Listener = (changes: Record<string, { newValue?: unknown }>, area: string) => void;
let session: Record<string, unknown>;
let storageListeners: Listener[];
let sent: Record<string, unknown>[];
let activeTab: { id: number; active: boolean; url: string };

function fakeChrome() {
  return {
    storage: {
      session: { get: async (k: string) => ({ [k]: session[k] }) },
      onChanged: { addListener: (l: Listener) => storageListeners.push(l), removeListener: (l: Listener) => (storageListeners = storageListeners.filter((x) => x !== l)) },
    },
    tabs: {
      query: async () => [activeTab],
      onUpdated: { addListener: () => {}, removeListener: () => {} },
    },
    permissions: { request: async () => true },
    runtime: { sendMessage: async (m: Record<string, unknown>) => void sent.push(m) },
  };
}

let host: HTMLDivElement;
let root: Root;
beforeEach(() => {
  session = {};
  storageListeners = [];
  sent = [];
  activeTab = { id: 7, active: true, url: "https://github.com/settings/developers" };
  (globalThis as { chrome?: unknown }).chrome = fakeChrome();
  host = document.createElement("div");
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
});

describe("Start screen", () => {
  it("switches to a guide prepared from the site while it is already open", async () => {
    const { Start } = await import("../extension/src/panel/Start");
    await act(async () => root.render(createElement(Start)));
    expect(host.querySelector("input")!.value).toBe("Github");

    const prepared = { app: "GitHub", guideId: "github", useCaseId: "act-as-user", consoleUrl: "https://github.com/settings/developers" };
    session.prepared = prepared;
    await act(async () => storageListeners.forEach((l) => l({ prepared: { newValue: prepared } }, "session")));
    expect(host.querySelector("input")!.value).toBe("GitHub");
    expect(host.textContent).toContain("From the GitHub guide you were reading");

    await act(async () => (host.querySelector("button.btn-primary") as HTMLButtonElement).click());
    expect(sent[0]).toMatchObject({ type: "start", app: "GitHub", guideId: "github", useCaseId: "act-as-user" });
  });

  it("checks the tab that is active when Start is pressed, not the one active when the panel opened", async () => {
    activeTab = { id: 3, active: true, url: "http://localhost:3000/g/spotify" };
    const { Start } = await import("../extension/src/panel/Start");
    await act(async () => root.render(createElement(Start)));
    activeTab = { id: 9, active: true, url: "https://developer.spotify.com/dashboard/create" };
    await act(async () => (host.querySelector("button.btn-primary") as HTMLButtonElement).click());
    expect(host.textContent).not.toContain("Open the provider's developer console");
    expect(sent[0]).toMatchObject({ type: "start", tabId: 9, providerOrigin: "https://developer.spotify.com" });
  });

  it("opened as a tab instead of the side panel, works on the most recent https tab", async () => {
    const c = (globalThis as { chrome: Record<string, Record<string, unknown>> }).chrome;
    c.tabs.getCurrent = async () => ({ id: 50, windowId: 1, url: "chrome-extension://abc/panel.html" });
    c.tabs.query = async (q: { active?: boolean }) =>
      q.active
        ? [{ id: 50, active: true, url: "chrome-extension://abc/panel.html" }]
        : [
            { id: 50, url: "chrome-extension://abc/panel.html", lastAccessed: 300 },
            { id: 9, url: "https://developer.spotify.com/dashboard/create", lastAccessed: 200 },
            { id: 3, url: "http://localhost:3000/g/spotify", lastAccessed: 250 },
            { id: 4, url: "https://mail.google.com/", lastAccessed: 100 },
          ];
    const { Start } = await import("../extension/src/panel/Start");
    await act(async () => root.render(createElement(Start)));
    await act(async () => (host.querySelector("button.btn-primary") as HTMLButtonElement).click());
    expect(sent[0]).toMatchObject({ type: "start", tabId: 9, providerOrigin: "https://developer.spotify.com" });
  });
});
