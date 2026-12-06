"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

export interface CodeVariant {
  id: string; // "ts" | "py" | "curl"
  label: string;
  file?: string;
  code: string;
  html: string;
}

const KEY = "olc:code-lang";
const EVENT = "olc:code-lang";

/** Language tabs that stay in sync across the page and remember the reader's choice. */
export function CodeTabs({ variants, note }: { variants: CodeVariant[]; note?: React.ReactNode }) {
  const [active, setActive] = useState(variants[0]?.id);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const pick = (id: string | null) => {
      if (id && variants.some((v) => v.id === id)) setActive(id);
    };
    pick(localStorage.getItem(KEY));
    const onChange = (e: Event) => pick((e as CustomEvent<string>).detail);
    window.addEventListener(EVENT, onChange);
    return () => window.removeEventListener(EVENT, onChange);
  }, [variants]);

  const choose = (id: string) => {
    setActive(id);
    try {
      localStorage.setItem(KEY, id);
    } catch {
      /* storage blocked */
    }
    window.dispatchEvent(new CustomEvent(EVENT, { detail: id }));
  };

  const current = variants.find((v) => v.id === active) ?? variants[0];
  if (!current) return null;
  return (
    <div className="code">
      <div className="code-bar">
        <div role="tablist" aria-label="Language" style={{ display: "flex" }}>
          {variants.map((v, i) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              className="code-tab"
              aria-selected={v.id === current.id}
              tabIndex={v.id === current.id ? 0 : -1}
              onClick={() => choose(v.id)}
              onKeyDown={(e) => {
                if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
                const next = variants[(i + (e.key === "ArrowRight" ? 1 : variants.length - 1)) % variants.length];
                choose(next.id);
                (e.currentTarget.parentElement?.children[variants.indexOf(next)] as HTMLElement | undefined)?.focus();
              }}
            >
              {v.label}
            </button>
          ))}
        </div>
        {current.file && <span className="code-file">{current.file}</span>}
        <button
          type="button"
          className="code-copy"
          style={current.file ? undefined : { marginLeft: "auto" }}
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(current.code);
              setCopied(true);
              setTimeout(() => setCopied(false), 1600);
            } catch {
              /* clipboard blocked */
            }
          }}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />}
          <span aria-live="polite">{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <div className="code-body" role="tabpanel" aria-label={current.label} dangerouslySetInnerHTML={{ __html: current.html }} />
      {note && <div className="code-note">{note}</div>}
    </div>
  );
}
