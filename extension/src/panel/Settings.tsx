import { useState } from "react";

export interface Settings {
  site: string;
  autoFill: boolean;
  noticeAccepted: boolean;
}

export function SettingsView({ settings, onSave, onClose }: { settings: Settings; onSave: (s: Settings) => void; onClose: () => void }) {
  const [site, setSite] = useState(settings.site);
  const [autoFill, setAutoFill] = useState(settings.autoFill);
  return (
    <section className="card">
      <h1 className="h1">Settings</h1>
      <label className="field">
        <span>Site</span>
        <input value={site} onChange={(e) => setSite(e.target.value)} />
        <small className="hint">Where plans and model calls come from. Use http://localhost:3000 when developing.</small>
      </label>
      <label className="check">
        <input type="checkbox" checked={autoFill} onChange={(e) => setAutoFill(e.target.checked)} />
        <span>Fill fields without asking (clicks and anything I made up still need your OK)</span>
      </label>
      <div className="btns">
        <button
          className="btn btn-primary"
          onClick={() => {
            onSave({ ...settings, site: site.trim().replace(/\/$/, "") || settings.site, autoFill });
            onClose();
          }}
        >
          Save
        </button>
        <button
          className="btn"
          onClick={async () => {
            await chrome.storage.local.remove("profile");
            onClose();
          }}
        >
          Forget my saved details
        </button>
      </div>
      <p className="hint">Auto-fill applies to runs you start after saving.</p>
    </section>
  );
}
