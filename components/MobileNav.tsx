"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutGrid, X } from "lucide-react";
import { activeLink, iconFor, type NavItem } from "@/components/NavLinks";
import { LinkSpinner } from "@/components/LinkSpinner";

const tab = "flex min-w-0 flex-col items-center justify-center gap-1 rounded-xl px-1 py-2 text-center text-[11px] font-medium leading-tight";

/** Phone menu: a bar at the bottom of the screen. Pages that do not fit open from "Menu". */
export function MobileNav({ links }: { links: NavItem[] }) {
  const path = usePathname();
  const active = activeLink(links, path)?.href;
  const sheet = useRef<HTMLDialogElement>(null);
  const bar = links.length > 5 ? links.slice(0, 4) : links;
  const inBar = bar.some((l) => l.href === active);

  useEffect(() => {
    sheet.current?.close();
  }, [path]);

  return (
    <>
      <nav
        aria-label="Main menu"
        className="lattice fixed inset-x-0 bottom-0 z-40 grid auto-cols-fr grid-flow-col gap-1 border-t border-white/15 px-2 py-1.5 text-[#f2efe4] lg:hidden"
      >
        {bar.map((l) => {
          const Icon = iconFor(l.href);
          const on = l.href === active;
          return (
            <Link key={l.href} href={l.href} aria-current={on ? "page" : undefined} className={`${tab} ${on ? "bg-gold-400 text-brand-900" : ""}`}>
              <Icon size={20} aria-hidden className="shrink-0" />
              <span className="flex items-center gap-1">{l.label}<LinkSpinner /></span>
            </Link>
          );
        })}
        {bar.length < links.length && (
          <button
            type="button"
            aria-haspopup="dialog"
            onClick={() => sheet.current?.showModal()}
            className={`${tab} ${active && !inBar ? "bg-gold-400 text-brand-900" : ""}`}
          >
            <LayoutGrid size={20} aria-hidden />
            Menu
          </button>
        )}
      </nav>

      {bar.length < links.length && (
        <dialog
          ref={sheet}
          aria-label="All pages"
          onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
          className="mb-0 mt-auto max-h-[85dvh] w-full max-w-none rounded-t-3xl bg-white p-0 backdrop:bg-black/50 lg:hidden"
        >
          <div className="p-4 pb-6">
            <div className="mb-3 flex items-center justify-between">
              <p className="font-display text-lg font-bold text-brand-800">All pages</p>
              <button type="button" aria-label="Close menu" onClick={() => sheet.current?.close()} className="grid h-11 w-11 place-items-center rounded-full bg-brand-100 text-brand-800">
                <X size={20} aria-hidden />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {links.map((l) => {
                const Icon = iconFor(l.href);
                const on = l.href === active;
                return (
                  <Link
                    key={l.href}
                    href={l.href}
                    aria-current={on ? "page" : undefined}
                    onClick={() => on && sheet.current?.close()}
                    className={`flex min-h-24 flex-col items-center justify-center gap-2 rounded-2xl p-2 text-center text-xs font-semibold ${on ? "bg-gold-400 text-brand-900" : "bg-brand-50 text-brand-800"}`}
                  >
                    <Icon size={24} aria-hidden />
                    <span className="flex items-center gap-1">{l.label}<LinkSpinner /></span>
                  </Link>
                );
              })}
            </div>
          </div>
        </dialog>
      )}
    </>
  );
}
