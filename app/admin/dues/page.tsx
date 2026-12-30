import Link from "next/link";
import { requireRole } from "@/lib/session";
import { money, type SP } from "@/lib/format";
import { Card, Flash } from "@/components/Shell";
import { OpeningBalanceForm } from "@/components/OpeningBalanceForm";

export default async function DuesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const { data } = await supabase
    .from("salesman_balances")
    .select("*")
    .order("balance", { ascending: false });
  const rows = (data ?? []) as any[];
  const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
  const total = sum("balance");

  return (
    <>
      <Flash sp={sp} />
      <div className="cards grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        <Card label="Previous dues" value={money(sum("opening_balance"))} />
        <Card kind="taken" label="Total taken" value={money(sum("total_sales"))} />
        <Card kind="returned" label="Total returned" value={money(sum("total_returns"))} />
        <Card label="Total paid" value={money(sum("total_payments"))} tone="green" />
        <Card label="Total dues" value={money(total)} tone={total > 0 ? "red" : "green"} />
      </div>

      <section className="overflow-x-auto panel">
        <h3 className="panel-head">Dues by salesman — click a name to see full history</h3>
        <p className="border-b bg-brand-50 px-3 py-2 text-xs text-stone-600">
          Dues = previous dues + taken − returned − paid. Enter previous dues as a positive number if he owes you,
          or a negative number if he paid in advance.
        </p>
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-2.5">Salesman</th>
              <th className="px-3 py-2.5">Previous dues</th>
              <th className="px-3 py-2.5 text-right">Taken</th>
              <th className="px-3 py-2.5 text-right">Returned</th>
              <th className="px-3 py-2.5 text-right">Paid</th>
              <th className="px-3 py-2.5 text-right">Dues</th>
              <th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={7} className="p-4 text-center text-stone-600">No salesmen yet</td></tr>
            )}
            {rows.map((r) => {
              const bal = Number(r.balance);
              return (
                <tr key={r.salesman_id} className="border-t align-middle hover:bg-brand-50">
                  <td data-full className="px-3 py-2.5">
                    <Link href={`/admin/accounts/${r.salesman_id}`} className="link">
                      {r.full_name || r.username}
                    </Link>
                    {!r.is_active && <span className="ml-2 text-xs text-stone-600">(disabled)</span>}
                  </td>
                  <td data-full data-label="Previous dues" className="px-3 py-2.5">
                    <OpeningBalanceForm
                      salesmanId={r.salesman_id}
                      amount={Number(r.opening_balance)}
                      back="/admin/dues"
                      compact
                    />
                  </td>
                  <td data-label="Taken" className="px-3 py-2.5 text-right">{money(r.total_sales)}</td>
                  <td data-label="Returned" className="px-3 py-2.5 text-right">{money(r.total_returns)}</td>
                  <td data-label="Paid" className="px-3 py-2.5 text-right">{money(r.total_payments)}</td>
                  <td data-label="Dues" className={`px-3 py-2.5 text-right font-semibold ${bal > 0 ? "text-rose-700" : "text-emerald-700"}`}>
                    {bal < 0 ? `${money(Math.abs(bal))} advance` : money(bal)}
                  </td>
                  <td data-full className="px-3 py-2.5 text-right">
                    <Link href={`/admin/accounts/${r.salesman_id}`} className="btn btn-sm btn-outline">
                      View history
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
          {rows.length > 0 && (
            <tfoot className="table-foot">
              <tr>
                <td data-full className="px-3 py-2.5">Total</td>
                <td data-full data-label="Previous dues" className="px-3 py-2.5">{money(sum("opening_balance"))}</td>
                <td data-label="Taken" className="px-3 py-2.5 text-right">{money(sum("total_sales"))}</td>
                <td data-label="Returned" className="px-3 py-2.5 text-right">{money(sum("total_returns"))}</td>
                <td data-label="Paid" className="px-3 py-2.5 text-right">{money(sum("total_payments"))}</td>
                <td data-label="Dues" className="px-3 py-2.5 text-right">{money(total)}</td>
                <td data-full />
              </tr>
            </tfoot>
          )}
        </table>
      </section>
    </>
  );
}
