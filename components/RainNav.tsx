import { NavLinks } from "@/components/NavLinks";

const TABS = [
  { href: "/admin/rain-suits", label: "Overview" },
  { href: "/admin/rain-suits/cheques", label: "Courier cheques" },
  { href: "/admin/rain-suits/expenses", label: "Expenses" },
  { href: "/admin/rain-suits/investments", label: "Investment" },
  { href: "/admin/rain-suits/labour", label: "Labour" },
];

export function RainNav() {
  return (
    <nav aria-label="Rain suits" className="no-scrollbar flex gap-2 overflow-x-auto text-sm">
      <NavLinks links={TABS} />
    </nav>
  );
}
