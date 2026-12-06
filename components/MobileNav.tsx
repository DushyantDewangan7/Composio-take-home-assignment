"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import type { WhoConnects } from "@/lib/guide-schema";
import { AppLogo } from "./AppLogo";
import { LadderMark } from "./ui";
import { SidePanel, type PanelApp, type PanelRecent } from "./SidePanel";

/** Below 960px the shelf lives in a native <dialog> drawer: focus trap, Esc and an inert page for free. */
export function MobileNav({
  apps,
  recent,
  initialAudience,
  repoUrl,
}: {
  apps: PanelApp[];
  recent: PanelRecent[];
  initialAudience: WhoConnects;
  repoUrl?: string;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const current = apps.find((a) => pathname === `/g/${a.id}`);

  const close = () => {
    dialog.current?.close();
  };
  useEffect(() => {
    if (dialog.current?.open) dialog.current.close();
  }, [pathname]);

  return (
    <>
      <div className="topbar">
        <button
          ref={opener}
          type="button"
          className="btn btn-icon"
          aria-label="Apps"
          aria-expanded={open}
          aria-controls="apps-drawer"
          onClick={() => {
            dialog.current?.showModal();
            setOpen(true);
          }}
        >
          <PanelLeftOpen size={20} strokeWidth={1.75} aria-hidden="true" />
        </button>
        <Link href="/" className="brand">
          <LadderMark />
          OAuth Launch Check
        </Link>
        {current && (
          <span className="topbar-app">
            <AppLogo name={current.name} slug={current.slug} size={24} />
            {current.name}
          </span>
        )}
      </div>
      <dialog
        id="apps-drawer"
        ref={dialog}
        className="drawer"
        aria-label="Apps"
        onClose={() => {
          setOpen(false);
          opener.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === dialog.current) close();
        }}
      >
        <button type="button" className="btn btn-sm drawer-close" onClick={close}>
          <PanelLeftClose size={16} strokeWidth={1.75} aria-hidden="true" />
          Close
        </button>
        <SidePanel apps={apps} recent={recent} initialAudience={initialAudience} repoUrl={repoUrl} onNavigate={close} />
      </dialog>
    </>
  );
}
