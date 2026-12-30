import { requireRole } from "@/lib/session";
import { money, today, type SP } from "@/lib/format";
import { Card, Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";
import { DeleteForm } from "@/components/DeleteForm";
import { addCheque, deleteCheque } from "../actions";

export default async function ChequesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const t = today();
  const [{ data }, { data: cost }] = await Promise.all([
    supabase.from("rain_suit_cheques").select("*").order("cheque_date", { ascending: false }).order("created_at", { ascending: false }).limit(300),
    supabase.rpc("rain_suit_cost_on", { d: t }),
  ]);
  const rows = (data ?? []) as any[];
  const profit = (r: any) => Number(r.amount) - Number(r.pieces) * Number(r.cost_per_piece);
  const totAmount = rows.reduce((a, r) => a + Number(r.amount), 0);
  const totPieces = rows.reduce((a, r) => a + Number(r.pieces), 0);
  const totProfit = rows.reduce((a, r) => a + profit(r), 0);
  const input = "field";

  return (
    <>
      <Flash sp={sp} />
      <h2 className="section-title">Courier cheques</h2>
      <div className="cards grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card label="Cheques received" value={money(totAmount)} />
        <Card kind="taken" label="Pieces delivered" value={String(totPieces)} />
        <Card label="Profit from cheques" value={money(totProfit)} tone={totProfit >= 0 ? "green" : "red"} />
      </div>

      <form action={addCheque} className="grid gap-3 panel p-4 sm:grid-cols-3">
        <h3 className="panel-title sm:col-span-3">Add a cheque from the courier company</h3>
        <label className="text-sm">Date<input type="date" name="cheque_date" defaultValue={t} required className={input} /></label>
        <label className="text-sm">Amount received (Rs.)<input type="number" name="amount" step="0.01" min="0.01" required className={input} /></label>
        <label className="text-sm">Delivered pieces<input type="number" name="pieces" step="0.01" min="0" defaultValue={0} required className={input} /></label>
        <label className="text-sm">Cost per piece (Rs.)
          <input type="number" name="cost_per_piece" step="0.01" min="0" defaultValue={Number(cost ?? 0)} required className={input} />
        </label>
        <label className="text-sm">Courier<input name="courier" className={input} /></label>
        <label className="text-sm">Cheque no. / reference<input name="reference" className={input} /></label>
        <label className="text-sm sm:col-span-3">Note<input name="note" className={input} /></label>
        <p className="text-xs text-stone-600 sm:col-span-3">
          The cost is saved with this cheque. Changing the cost later never changes older cheques.
          Profit = amount − pieces × cost.
        </p>
        <div className="sm:col-span-3"><SubmitButton className="btn btn-primary">Save cheque</SubmitButton></div>
      </form>

      <section className="overflow-x-auto panel">
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Courier / ref</th>
              <th className="px-3 py-2.5 text-right">Amount</th><th className="px-3 py-2.5 text-right">Pieces</th>
              <th className="px-3 py-2.5 text-right">Cost each</th><th className="px-3 py-2.5 text-right">Profit</th><th className="px-3 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-stone-600">No cheques yet</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td data-full className="px-3 py-2.5 whitespace-nowrap">{r.cheque_date}</td>
                <td data-full data-label="Courier / ref" className="px-3 py-2.5">{[r.courier, r.reference].filter(Boolean).join(" · ")}{r.note && <div className="text-xs text-stone-600">{r.note}</div>}</td>
                <td data-label="Amount" className="px-3 py-2.5 text-right">{money(r.amount)}</td>
                <td data-label="Pieces" className="px-3 py-2.5 text-right">{Number(r.pieces)}</td>
                <td data-label="Cost each" className="px-3 py-2.5 text-right">{money(r.cost_per_piece)}</td>
                <td data-label="Profit" className="px-3 py-2.5 text-right font-medium">{money(profit(r))}</td>
                <td data-full className="px-3 py-2.5 text-right"><DeleteForm action={deleteCheque} id={r.id} back="/admin/rain-suits/cheques" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
