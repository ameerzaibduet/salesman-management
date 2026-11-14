"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/admin/rain-suits", label: "Overview" },
  { href: "/admin/rain-suits/cheques", label: "Courier cheques" },
  { href: "/admin/rain-suits/expenses", label: "Expenses" },
  { href: "/admin/rain-suits/investments", label: "Investment" },
  { href: "/admin/rain-suits/labour", label: "Labour" },
];

export function RainNav() {
  const path = usePathname();
  return (
    <nav className="flex gap-2 overflow-x-auto text-sm">
      {TABS.map((t) => {
        const active = t.href === "/admin/rain-suits" ? path === t.href : path.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`whitespace-nowrap rounded-lg border px-3 py-1.5 ${active ? "bg-black text-white" : "bg-white hover:bg-gray-100"}`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
