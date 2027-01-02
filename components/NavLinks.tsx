"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Banknote,
  CalendarOff,
  CalendarX2,
  ClipboardCheck,
  CloudRain,
  History,
  KeyRound,
  LayoutDashboard,
  Package,
  PackageOpen,
  PencilLine,
  Receipt,
  Scale,
  Scissors,
  Sprout,
  Truck,
  Undo2,
  UserRound,
  Users,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { LinkSpinner } from "@/components/LinkSpinner";

export type NavItem = { href: string; label: string };

// Icon by the last part of the address.
const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  dues: Wallet,
  orders: Truck,
  "rain-suits": CloudRain,
  approvals: ClipboardCheck,
  missed: CalendarX2,
  users: Users,
  products: Package,
  audit: History,
  sales: PackageOpen,
  returns: Undo2,
  payments: Banknote,
  book: PencilLine,
  check: Scale,
  accounts: KeyRound,
  cheques: Banknote,
  expenses: Receipt,
  investments: Sprout,
  labour: Scissors,
};
export const iconFor = (href: string) => ICONS[href.split("/").pop() ?? ""] ?? LayoutDashboard;

export function activeLink(links: NavItem[], path: string) {
  return links
    .filter((l) => path === l.href || path.startsWith(l.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0];
}

/** Menu links; the page you are on (or the closest parent of it) is highlighted. */
export function NavLinks({ links, variant = "tabs" }: { links: NavItem[]; variant?: "tabs" | "side" }) {
  const active = activeLink(links, usePathname())?.href;
  const current = useRef<HTMLAnchorElement>(null);

  // On phones the menu scrolls sideways: keep the selected item in view.
  useEffect(() => {
    const link = current.current;
    const menu = link?.parentElement;
    if (link && menu) menu.scrollLeft = link.offsetLeft - menu.offsetLeft - (menu.clientWidth - link.offsetWidth) / 2;
  }, [active]);

  return links.map((l) => {
    const Icon = iconFor(l.href);
    const on = l.href === active;
    return (
      <Link
        key={l.href}
        ref={on ? current : undefined}
        href={l.href}
        aria-current={on ? "page" : undefined}
        className={variant === "side" ? `side-link ${on ? "side-link-on" : ""}` : `chip ${on ? "chip-on" : ""}`}
      >
        <Icon size={variant === "side" ? 18 : 16} aria-hidden className="shrink-0" />
        {l.label}
        <LinkSpinner />
      </Link>
    );
  });
}

// Pages that are opened from another page and have no menu item of their own.
const OTHER: { match: RegExp; label: string; icon: LucideIcon }[] = [
  { match: /^\/admin\/accounts\//, label: "Salesman account", icon: UserRound },
  { match: /\/edit\//, label: "Edit entry", icon: PencilLine },
  { match: /^\/admin\/off-days/, label: "Off days", icon: CalendarOff },
  { match: /^\/salesman\/missed/, label: "Missed entries", icon: CalendarX2 },
];

export function PageTitle({ links }: { links: NavItem[] }) {
  const path = usePathname();
  const active = activeLink(links, path);
  const other = OTHER.find((o) => o.match.test(path));
  const Icon = other?.icon ?? iconFor(active?.href ?? "");
  return (
    <h1 className="flex items-center gap-3 font-display text-2xl font-bold tracking-tight text-brand-800 lg:text-3xl">
      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-gold-400 text-brand-900">
        <Icon size={22} aria-hidden />
      </span>
      {other?.label ?? active?.label ?? "Bin Watan"}
    </h1>
  );
}
