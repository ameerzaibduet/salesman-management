import {
  Banknote,
  CircleAlert,
  CircleCheck,
  CircleDollarSign,
  Hourglass,
  LogOut,
  Package,
  Undo2,
  Wallet,
  type LucideIcon,
} from "lucide-react";
import { logout } from "@/app/login/actions";
import { MobileNav } from "@/components/MobileNav";
import { NavLinks, PageTitle, type NavItem } from "@/components/NavLinks";
import { SubmitButton } from "@/components/SubmitButton";
import { urdu } from "@/lib/fonts";

export function Shell({
  title,
  name,
  links,
  children,
}: {
  title: string;
  name: string;
  links: NavItem[];
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      {/* Phones: this is only the top strip, the menu is MobileNav. Larger screens: side panel. */}
      <aside className="lattice text-[#f2efe4] lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        <div className="flex items-center justify-between gap-3 px-4 py-1 lg:px-6 lg:pb-0 lg:pt-6">
          <div>
            <p lang="ur" dir="rtl" className={`${urdu.className} text-left text-2xl leading-[1.9] text-gold-400 lg:text-4xl lg:leading-[1.9]`}>
              بن وطن
            </p>
            <p className="hidden text-sm text-[#f2efe4]/75 lg:block">{title}</p>
          </div>
          <div className="flex min-w-0 items-center gap-3 text-sm lg:hidden">
            <span className="truncate">{name}</span>
            <LogoutButton />
          </div>
        </div>
        <nav aria-label="Main menu" className="no-scrollbar mt-4 hidden flex-1 flex-col gap-1 overflow-y-auto px-3 py-3 text-sm lg:flex">
          <NavLinks links={links} variant="side" />
        </nav>
        <div className="hidden space-y-3 border-t border-white/15 p-4 text-sm lg:block">
          <span className="flex min-w-0 items-center gap-2.5">
            <span aria-hidden className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gold-400 font-display font-bold text-brand-900">
              {name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <span className="truncate font-medium">{name}</span>
          </span>
          <LogoutButton wide />
        </div>
      </aside>
      <main className="app mx-auto w-full min-w-0 max-w-[90rem] space-y-4 p-3 pb-28 sm:p-4 sm:pb-28 lg:space-y-6 lg:p-8">
        <PageTitle links={links} />
        {children}
      </main>
      <MobileNav links={links} />
    </div>
  );
}

function LogoutButton({ wide = false }: { wide?: boolean }) {
  return (
    <form action={logout}>
      <SubmitButton className={`whitespace-nowrap rounded-lg border border-white/25 px-3 py-1.5 hover:bg-white/10 ${wide ? "w-full" : ""}`}>
        <LogOut size={15} aria-hidden /> Logout
      </SubmitButton>
    </form>
  );
}

export function Flash({ sp }: { sp: Record<string, string | string[] | undefined> }) {
  const error = Array.isArray(sp.error) ? sp.error[0] : sp.error;
  const ok = Array.isArray(sp.ok) ? sp.ok[0] : sp.ok;
  if (error) return <p role="alert" className="notice notice-error"><CircleAlert size={18} aria-hidden className="shrink-0" />{error}</p>;
  if (ok) return <p role="status" className="notice notice-ok"><CircleCheck size={18} aria-hidden className="shrink-0" />{ok}</p>;
  return null;
}

/** Each kind of money keeps one colour across the whole site (cards, forms, tables, chart). */
export type Kind = "taken" | "returned" | "paid" | "due" | "pending" | "info";
const KINDS: Record<Kind, { solid: string; soft: string; icon: LucideIcon }> = {
  taken: { solid: "bg-blue-700", soft: "bg-blue-100 text-blue-900", icon: Package },
  returned: { solid: "bg-amber-700", soft: "bg-amber-100 text-amber-900", icon: Undo2 },
  paid: { solid: "bg-emerald-700", soft: "bg-emerald-100 text-emerald-900", icon: Banknote },
  due: { solid: "bg-rose-700", soft: "bg-rose-100 text-rose-900", icon: Wallet },
  pending: { solid: "bg-violet-700", soft: "bg-violet-100 text-violet-900", icon: Hourglass },
  info: { solid: "bg-brand-800", soft: "bg-brand-100 text-brand-900", icon: CircleDollarSign },
};

export function Card({
  label,
  value,
  tone,
  kind,
  soft = false,
}: {
  label: string;
  value: string;
  tone?: "red" | "green";
  kind?: Kind;
  soft?: boolean;
}) {
  const k = KINDS[kind ?? (tone === "red" ? "due" : tone === "green" ? "paid" : "info")];
  const Icon = k.icon;
  return (
    <div className={`h-full rounded-2xl p-3 sm:p-4 ${soft ? k.soft : `${k.solid} text-white shadow-md shadow-brand-900/10`}`}>
      <div className="flex items-start justify-between gap-2 text-sm font-medium">
        {label}
        <Icon size={20} aria-hidden className="shrink-0 opacity-80" />
      </div>
      <div className="mt-2 break-words font-display text-xl font-bold tabular-nums tracking-tight 2xl:text-2xl">{value}</div>
    </div>
  );
}

export function Badge({ status }: { status: string }) {
  const c =
    status === "approved" || status === "booked"
      ? "bg-emerald-100 text-emerald-800"
      : status === "rejected" || status === "failed" || status === "unknown"
      ? "bg-rose-100 text-rose-800"
      : "bg-violet-100 text-violet-800";
  return <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${c}`}>{status}</span>;
}
