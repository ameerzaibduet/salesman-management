import Link from "next/link";
import { requireRole } from "@/lib/session";
import { hrefWith, money, one, resolveRange, type SP } from "@/lib/format";
import { Card, Flash } from "@/components/Shell";
import { LinkSpinner } from "@/components/LinkSpinner";
import { RangeFilter } from "@/components/RangeFilter";
import { SetupError } from "@/components/orders/BookingPage";
import { OrdersTable } from "@/components/orders/OrdersTable";

type Total = { user_id: string; booked: number; cod: number; attention: number };

export default async function AdminOrdersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const range = resolveRange(sp);
  const path = "/admin/orders";
  const [{ data, error }, { data: profiles }] = await Promise.all([
    supabase.rpc("postex_order_totals", { p_from: range.from, p_to: range.to }),
    supabase.from("profiles").select("id, full_name"),
  ]);
  if (error) return <SetupError message={error.message} />;

  const names = new Map((profiles ?? []).map((p) => [p.id as string, p.full_name as string]));
  const user = names.has(one(sp.user) ?? "") ? one(sp.user) : undefined;
  const totals = ((data ?? []) as Total[]).sort((a, b) => Number(b.booked) - Number(a.booked));
  const shown = user ? totals.filter((t) => t.user_id === user) : totals;
  const sum = (k: "booked" | "cod" | "attention") => shown.reduce((n, t) => n + Number(t[k]), 0);

  const people = totals.map((t) => ({ id: t.user_id, label: `${names.get(t.user_id) ?? "Unknown"} (${t.booked})` }));
  if (user && !people.some((p) => p.id === user)) people.push({ id: user, label: `${names.get(user)} (0)` });
  const chips = [{ id: "", label: "All users" }, ...people];

  return (
    <>
      <Flash sp={sp} />
      <RangeFilter path={path} from={range.from} to={range.to} user={user} />
      <div className="flex flex-wrap gap-2 text-sm">
        {chips.map((c) => {
          const active = (user ?? "") === c.id;
          return (
            <Link
              key={c.id}
              href={hrefWith(path, sp, { user: c.id, op: 0 })}
              aria-current={active ? "true" : undefined}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 ${active ? "bg-black text-white" : "bg-white hover:bg-gray-100"}`}
            >
              {c.label} <LinkSpinner />
            </Link>
          );
        })}
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <Card label="Booked orders" value={sum("booked").toLocaleString()} />
        <Card label="Booked COD amount" value={money(sum("cod"))} />
        <Card label="Not booked / to check" value={sum("attention").toLocaleString()} tone={sum("attention") ? "red" : undefined} />
      </div>
      <OrdersTable supabase={supabase} userId={user} path={path} sp={sp} range={range} showUser />
    </>
  );
}
