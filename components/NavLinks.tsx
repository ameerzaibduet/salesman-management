"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LinkSpinner } from "@/components/LinkSpinner";

/** Menu links; the page you are on (or the closest parent of it) is highlighted. */
export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const path = usePathname();
  const active = links
    .filter((l) => path === l.href || path.startsWith(l.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
  return links.map((l) => (
    <Link
      key={l.href}
      href={l.href}
      aria-current={l.href === active ? "page" : undefined}
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 ${
        l.href === active ? "bg-black font-medium text-white" : "text-gray-700 hover:bg-gray-100"
      }`}
    >
      {l.label}
      <LinkSpinner />
    </Link>
  ));
}
