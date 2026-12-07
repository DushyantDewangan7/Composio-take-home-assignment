/**
 * Runs only on OAuth Launch Check's own pages. Tells the page the agent is installed, and turns a click on a
 * guide's "Set this up with the agent" button into a prepared run. It reads nothing else on the page.
 */
export {};

declare global {
  interface Window {
    __oauthSetupAgentSite?: boolean;
  }
}

const root = document.documentElement;
root.dataset.oauthSetupAgent = chrome.runtime.getManifest().version;
// The extension's id, so its panel can also be opened as a normal tab (chrome-extension://<id>/panel.html).
root.dataset.oauthSetupAgentId = chrome.runtime.id;
window.dispatchEvent(new Event("oauth-setup-agent-ready"));

let lastClick = 0;
// Loaded twice when the install injects it into a tab that later reloads with the declared script: listen once.
if (!window.__oauthSetupAgentSite) {
  window.__oauthSetupAgentSite = true;
  document.addEventListener(
    "click",
    (e) => {
      const btn = (e.target as Element | null)?.closest?.(
        "[data-oauth-agent-start]",
      ) as HTMLElement | null;
      if (!btn) return;
      e.preventDefault();
      if (Date.now() - lastClick < 2000) return;
      lastClick = Date.now();
      const d = btn.dataset;
      btn.dataset.agentStatus = "starting";
      chrome.runtime
        .sendMessage({
          type: "siteStart",
          app: d.app,
          guideId: d.guideId,
          useCaseId: d.useCaseId || undefined,
          consoleUrl: d.consoleUrl,
        })
        .then((r: { ok: boolean; panelOpened: boolean } | undefined) => {
          btn.dataset.agentStatus = !r?.ok
            ? "error"
            : r.panelOpened
              ? "opened"
              : "click-icon";
        })
        .catch(() => {
          btn.dataset.agentStatus = "error";
        });
    },
    true,
  );
}
