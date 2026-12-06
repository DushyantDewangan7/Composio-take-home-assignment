"use client";

import { useState } from "react";

/** Composio serves a logo for every toolkit by slug. Apps without a toolkit get a neutral monogram. */
export function logoUrl(slug: string) {
  return `https://logos.composio.dev/api/${encodeURIComponent(slug.toLowerCase())}`;
}

export function AppLogo({
  name,
  slug,
  size = 28,
  eager = false,
}: {
  name: string;
  slug?: string | null;
  size?: number;
  eager?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const noToolkit = !slug || slug === "none";
  const style = { width: size, height: size, borderRadius: Math.round(size * 0.22) };
  if (noToolkit || failed) {
    const words = name
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .split(/[\s./-]+/)
      .filter(Boolean);
    const letters = (words.length > 1 ? words[0][0] + words[1][0] : (words[0] ?? "?")[0]).toUpperCase();
    return (
      <span
        className={`logo logo-mono ${noToolkit ? "logo-none" : ""}`}
        style={{ ...style, fontSize: Math.round(size * 0.4) }}
        title={noToolkit ? "No Composio toolkit" : undefined}
        aria-hidden="true"
      >
        {letters}
      </span>
    );
  }
  const inner = Math.round(size * 0.68);
  return (
    <span className="logo" style={style} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={logoUrl(slug)}
        alt=""
        width={inner}
        height={inner}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        decoding="async"
        onError={() => setFailed(true)}
      />
    </span>
  );
}
