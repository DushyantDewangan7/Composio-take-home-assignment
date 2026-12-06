"use client";

import { useState } from "react";
import { Check, Copy, Link as LinkIcon } from "lucide-react";

/** Copies text, or the current page URL when no text is given. */
export function CopyButton({ text, label, done = "Copied" }: { text?: string; label: string; done?: string }) {
  const [copied, setCopied] = useState(false);
  const Icon = copied ? Check : text === undefined ? LinkIcon : Copy;
  return (
    <button
      type="button"
      className="btn btn-sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text ?? window.location.href);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard blocked: leave the label as is */
        }
      }}
    >
      <Icon size={14} strokeWidth={1.75} aria-hidden="true" />
      <span aria-live="polite">{copied ? done : label}</span>
    </button>
  );
}
