import Link from "next/link";
import { LinkSpinner } from "@/components/LinkSpinner";
import { requireRole } from "@/lib/session";
import { TABLES, isTxType, money, one, type SP, type TxType } from "@/lib/format";
import { pendingCount } from "@/lib/data";
import { getEntryCheck } from "@/lib/entry-check";
import { reviewTransaction } from "@/app/actions/transactions";
import { Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";

const TABS: { type: TxType; label: string }[] = [
  { type: "sale", label: "Products Taken" },
  { type: "return", label: "Products Returned" },
  { type: "payment", label: "Payments" },
];

export default async function Approvals({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const t = one(sp.tab) ?? "sale";
  const type: TxType = isTxType(t) ? t : "sale";
  const counts = await pendingCount(supabase);

  const { data } = await supabase
    .from(TABLES[type])
    .select("*, salesman:profiles!salesman_id(full_name)")
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .limit(200);
  const rows = (data ?? []) as any[];
  const back = "/admin/approvals";

  // Warn before approving an entry with fewer pieces than the salesman's booked parcels of that day.
  const days = type === "sale" ? rows.map((r) => String(r.entry_date)).sort() : [];
  const check = days.length ? await getEntryCheck(supabase, { from: days[0], to: days[days.length - 1] }) : null;
  const shortFor = (r: { salesman_id: string; entry_date: string }) =>
    (check?.rows ?? []).filter((c) => c.short > 0 && c.salesmanId === r.salesman_id && c.day === r.entry_date);

  return (
    <>
      <Flash sp={sp} />
      <div className="no-scrollbar flex gap-2 overflow-x-auto">
        {TABS.map((tab) => (
          <Link
            key={tab.type}
            href={`${back}?tab=${tab.type}`}
            className={`chip ${tab.type === type ? "chip-on" : ""}`}
          >
            {tab.label} ({counts[tab.type]})
            <LinkSpinner />
          </Link>
        ))}
      </div>

      <section className="overflow-x-auto panel">
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-2.5">Salesman</th>
              <th className="px-3 py-2.5">Date</th>
              <th className="px-3 py-2.5">Details</th>
              <th className="px-3 py-2.5 text-right">Total</th>
              <th className="px-3 py-2.5">Submitted</th>
              <th className="px-3 py-2.5">Decision</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={6} className="p-4 text-center text-stone-600">Nothing pending</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td data-full className="px-3 py-2.5">{r.salesman?.full_name}</td>
                <td data-label="Date" className="px-3 py-2.5 whitespace-nowrap">{type === "payment" ? r.payment_date : r.entry_date}</td>
                <td data-label="Details" className="px-3 py-2.5">
                  {type === "payment" ? (
                    <>
                      <span className="capitalize">{r.payment_method}</span>
                      {r.reference ? ` · ${r.reference}` : ""}
                    </>
                  ) : (
                    <>
                      {r.product_name} — {Number(r.quantity)} × {Number(r.unit_price).toLocaleString()}
                    </>
                  )}
                  {r.note && <div className="text-xs text-stone-600">{r.note}</div>}
                  {shortFor(r).map((c) => (
                    <div key={c.product} className="mt-1 text-xs font-semibold text-rose-700">
                      ⚠ {c.product}: {c.pieces} pieces booked this day, {c.entered} entered ({c.short} short)
                    </div>
                  ))}
                </td>
                <td data-label="Total" className="px-3 py-2.5 text-right font-medium">{money(type === "payment" ? r.amount : r.total)}</td>
                <td data-label="Submitted" className="px-3 py-2.5 whitespace-nowrap text-xs text-stone-600">
                  {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })}
                </td>
                <td data-full className="space-y-2 px-3 py-2.5">
                  <form action={reviewTransaction}>
                    <input type="hidden" name="type" value={type} />
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="decision" value="approved" />
                    <input type="hidden" name="back" value={`${back}?tab=${type}`} />
                    <SubmitButton className="btn btn-sm btn-success">Approve</SubmitButton>
                  </form>
                  <form action={reviewTransaction} className="flex gap-1">
                    <input type="hidden" name="type" value={type} />
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="decision" value="rejected" />
                    <input type="hidden" name="back" value={`${back}?tab=${type}`} />
                    <input name="reason" required placeholder="Reason" className="w-32 rounded-lg border px-2 py-1.5" />
                    <SubmitButton className="btn btn-sm btn-danger">Reject</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
