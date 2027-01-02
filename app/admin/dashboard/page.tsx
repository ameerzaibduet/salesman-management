import Link from "next/link";
import { requireRole } from "@/lib/session";
import { money, resolveRange, type SP } from "@/lib/format";
import { pendingCount } from "@/lib/data";
import { AccountSummary } from "@/components/AccountSummary";
import { RangeFilter } from "@/components/RangeFilter";
import { Card, Flash } from "@/components/Shell";
import { AdminMissedAlert } from "@/components/MissedAlert";
import { ShortEntryAlert } from "@/components/ShortEntryAlert";

export default async function AdminDashboard({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const range = resolveRange(sp);

  const [{ data }, pending] = await Promise.all([
    supabase.from("salesman_balances").select("*").order("balance", { ascending: false }),
    pendingCount(supabase),
  ]);
  const rows = (data ?? []) as any[];
  const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
  const outstanding = sum("balance");
  const { data: missed } = await supabase.rpc("missed_days");

  return (
    <>
      <ShortEntryAlert supabase={supabase} />
      <AdminMissedAlert rows={(missed ?? []) as any[]} />
      <Flash sp={sp} />
      <div className="cards grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Card kind="taken" label="Total sales (all time)" value={money(sum("total_sales"))} />
        <Card kind="returned" label="Total returns" value={money(sum("total_returns"))} />
        <Card label="Total received" value={money(sum("total_payments"))} tone="green" />
        <Card label="Outstanding dues" value={money(outstanding)} tone={outstanding > 0 ? "red" : "green"} />
        <Link href="/admin/approvals">
          <Card kind="pending" label="Pending approvals" value={String(pending.total)} />
        </Link>
      </div>

      <RangeFilter path="/admin/dashboard" from={range.from} to={range.to} />
      <AccountSummary supabase={supabase} salesmanId={null} range={range} outstanding={outstanding} />

      <section className="overflow-x-auto panel">
        <h3 className="panel-head">Dues by salesman</h3>
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-2.5">Salesman</th>
              <th className="px-3 py-2.5 text-right">Previous</th>
              <th className="px-3 py-2.5 text-right">Taken</th>
              <th className="px-3 py-2.5 text-right">Returned</th>
              <th className="px-3 py-2.5 text-right">Paid</th>
              <th className="px-3 py-2.5 text-right">Dues</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-center text-stone-600">No salesmen yet</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.salesman_id} className="border-t">
                <td data-full className="px-3 py-2.5">
                  <Link href={`/admin/accounts/${r.salesman_id}`} className="link">
                    {r.full_name || r.username}
                  </Link>
                  {!r.is_active && <span className="ml-2 text-xs text-stone-600">(disabled)</span>}
                </td>
                <td data-label="Previous" className="px-3 py-2.5 text-right">{money(r.opening_balance)}</td>
                <td data-label="Taken" className="px-3 py-2.5 text-right">{money(r.total_sales)}</td>
                <td data-label="Returned" className="px-3 py-2.5 text-right">{money(r.total_returns)}</td>
                <td data-label="Paid" className="px-3 py-2.5 text-right">{money(r.total_payments)}</td>
                <td data-label="Dues" className={`px-3 py-2.5 text-right font-semibold ${Number(r.balance) > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                  {Number(r.balance) < 0 ? `${money(Math.abs(r.balance))} advance` : money(r.balance)}
                </td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot className="table-foot">
              <tr>
                <td data-full className="px-3 py-2.5">Total</td>
                <td data-label="Previous" className="px-3 py-2.5 text-right">{money(sum("opening_balance"))}</td>
                <td data-label="Taken" className="px-3 py-2.5 text-right">{money(sum("total_sales"))}</td>
                <td data-label="Returned" className="px-3 py-2.5 text-right">{money(sum("total_returns"))}</td>
                <td data-label="Paid" className="px-3 py-2.5 text-right">{money(sum("total_payments"))}</td>
                <td data-label="Dues" className="px-3 py-2.5 text-right">{money(outstanding)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>
    </>
  );
}
