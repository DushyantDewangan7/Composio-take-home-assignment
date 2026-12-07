import { applyAction } from "./act";
import { takeSnapshot } from "./snapshot";
import type { Action } from "../../../lib/setup-agent/types";

/** Injected on demand into the provider's console tab. Answers the service worker; does nothing on its own. */
declare global {
  interface Window {
    __oauthSetupAgent?: boolean;
  }
}

if (!window.__oauthSetupAgent) {
  window.__oauthSetupAgent = true;
  chrome.runtime.onMessage.addListener((msg: { type: string; action?: Action }, _sender, reply) => {
    try {
      if (msg.type === "snapshot") reply({ ok: true, snap: takeSnapshot(document) });
      else if (msg.type === "act" && msg.action) reply({ ok: true, result: applyAction(document, msg.action) });
      else if (msg.type === "ping") reply({ ok: true });
    } catch (e) {
      reply({ ok: false, error: (e as Error).message });
    }
    return false;
  });
}
