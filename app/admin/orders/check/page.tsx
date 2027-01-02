import Link from "next/link";
import { requireRole } from "@/lib/session";
import { daysAgo, money, resolveRange, today, type SP } from "@/lib/format";
import { getEntryCheck } from "@/lib/entry-check";
import { pakistanDay } from "@/lib/pieces";
import { Card } from "@/components/Shell";
import { dayLabel } from "@/components/MissedAlert";
import { RangeFilter } from "@/components/RangeFilter";

const LIMIT = 200;

export default async function EntryCheckPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const range = resolveRange({ from: daysAgo(6), to: today(), ...sp });
  const { rows, uncounted, names, error } = await getEntryCheck(supabase, range);
  if (error)
    return (
      <p role="alert" className="notice notice-error">
        The entry check is not ready. Run supabase/product_prices.sql in the Supabase SQL Editor. ({error})
      </p>
    );
  const sum = (k: "pieces" | "short") => rows.reduce((n, r) => n + r[k], 0);

  return (
    <>
      <RangeFilter path="/admin/orders/check" from={range.from} to={range.to} />
      <div className="cards grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card kind="taken" label="Pieces in booked orders" value={sum("pieces").toLocaleString()} />
        <Card label="Pieces not entered" value={sum("short").toLocaleString()} tone={sum("short") ? "red" : "green"} />
        <Card kind="pending" label="Orders not counted" value={uncounted.length.toLocaleString()} />
      </div>

      <section className="overflow-x-auto panel">
        <h3 className="panel-head">Booked orders against salesman entries</h3>
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-2.5">Salesman</th><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Product</th>
              <th className="px-3 py-2.5 text-right">Parcels</th><th className="px-3 py-2.5 text-right">Pieces</th>
              <th className="px-3 py-2.5 text-right">Entered</th><th className="px-3 py-2.5">Result</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-stone-600">No booked orders to compare</td></tr>}
            {rows.slice(0, LIMIT).map((r) => (
              <tr key={`${r.salesmanId}${r.day}${r.product}`} className={`border-t ${r.short ? "bg-rose-50" : ""}`}>
                <td data-full className="px-3 py-2.5"><Link href={`/admin/accounts/${r.salesmanId}`} className="link">{names.get(r.salesmanId)}</Link></td>
                <td data-label="Date" className="whitespace-nowrap px-3 py-2.5">{dayLabel(r.day)}</td>
                <td data-label="Product" className="px-3 py-2.5">{r.product}</td>
                <td data-label="Parcels" className="px-3 py-2.5 text-right">{r.parcels}</td>
                <td data-label="Pieces" className="px-3 py-2.5 text-right font-medium">{r.pieces}</td>
                <td data-label="Entered" className="px-3 py-2.5 text-right">{r.entered}</td>
                <td data-label="Result" className="px-3 py-2.5 font-semibold">
                  {r.short ? <span className="text-rose-700">{r.short} short</span>
                    : !r.hasEntry ? <span className="font-normal text-stone-600">No entry yet</span>
                    : <span className="text-emerald-700">OK</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length > LIMIT && <p className="border-t p-3 text-sm text-stone-600">Showing the latest {LIMIT} of {rows.length}. Choose fewer days to see the rest.</p>}
      </section>

      {uncounted.length > 0 && (
        <section className="overflow-x-auto panel">
          <h3 className="panel-head">Orders not counted ({uncounted.length})</h3>
          <table className="stack w-full text-sm">
            <thead className="table-head">
              <tr>
                <th className="px-3 py-2.5">Reference</th><th className="px-3 py-2.5">Salesman</th><th className="px-3 py-2.5">Date</th>
                <th className="px-3 py-2.5">Order detail</th><th className="px-3 py-2.5 text-right">COD</th><th className="px-3 py-2.5">Reason</th>
              </tr>
            </thead>
            <tbody>
              {uncounted.slice(-LIMIT).reverse().map((o) => (
                <tr key={o.user_id + o.order_ref} className="border-t">
                  <td data-full className="px-3 py-2.5">{o.order_ref}</td>
                  <td data-label="Salesman" className="px-3 py-2.5">{names.get(o.user_id)}</td>
                  <td data-label="Date" className="whitespace-nowrap px-3 py-2.5">{dayLabel(pakistanDay(o.created_at))}</td>
                  <td data-label="Order detail" className="px-3 py-2.5">{o.order_detail || "—"}</td>
                  <td data-label="COD" className="px-3 py-2.5 text-right">{money(o.cod_amount)}</td>
                  <td data-label="Reason" className="px-3 py-2.5 text-rose-700">{o.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {uncounted.length > LIMIT && <p className="border-t p-3 text-sm text-stone-600">Showing the latest {LIMIT}.</p>}
        </section>
      )}
    </>
  );
}
