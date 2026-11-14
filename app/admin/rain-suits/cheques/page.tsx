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
  const input = "w-full rounded-lg border p-2";

  return (
    <>
      <Flash sp={sp} />
      <h2 className="text-xl font-bold">Courier cheques</h2>
      <div className="grid grid-cols-3 gap-3">
        <Card label="Cheques received" value={money(totAmount)} />
        <Card label="Pieces delivered" value={String(totPieces)} />
        <Card label="Profit from cheques" value={money(totProfit)} tone={totProfit >= 0 ? "green" : "red"} />
      </div>

      <form action={addCheque} className="grid gap-3 rounded-xl border bg-white p-4 sm:grid-cols-3">
        <h3 className="font-semibold sm:col-span-3">Add a cheque from the courier company</h3>
        <label className="text-sm">Date<input type="date" name="cheque_date" defaultValue={t} required className={input} /></label>
        <label className="text-sm">Amount received (Rs.)<input type="number" name="amount" step="0.01" min="0.01" required className={input} /></label>
        <label className="text-sm">Delivered pieces<input type="number" name="pieces" step="0.01" min="0" defaultValue={0} required className={input} /></label>
        <label className="text-sm">Cost per piece (Rs.)
          <input type="number" name="cost_per_piece" step="0.01" min="0" defaultValue={Number(cost ?? 0)} required className={input} />
        </label>
        <label className="text-sm">Courier<input name="courier" className={input} /></label>
        <label className="text-sm">Cheque no. / reference<input name="reference" className={input} /></label>
        <label className="text-sm sm:col-span-3">Note<input name="note" className={input} /></label>
        <p className="text-xs text-gray-500 sm:col-span-3">
          The cost is saved with this cheque. Changing the cost later never changes older cheques.
          Profit = amount − pieces × cost.
        </p>
        <div className="sm:col-span-3"><SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Save cheque</SubmitButton></div>
      </form>

      <section className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-2">Date</th><th className="p-2">Courier / ref</th>
              <th className="p-2 text-right">Amount</th><th className="p-2 text-right">Pieces</th>
              <th className="p-2 text-right">Cost each</th><th className="p-2 text-right">Profit</th><th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} className="p-4 text-center text-gray-400">No cheques yet</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t align-top">
                <td className="p-2 whitespace-nowrap">{r.cheque_date}</td>
                <td className="p-2">{[r.courier, r.reference].filter(Boolean).join(" · ")}{r.note && <div className="text-xs text-gray-500">{r.note}</div>}</td>
                <td className="p-2 text-right">{money(r.amount)}</td>
                <td className="p-2 text-right">{Number(r.pieces)}</td>
                <td className="p-2 text-right">{money(r.cost_per_piece)}</td>
                <td className="p-2 text-right font-medium">{money(profit(r))}</td>
                <td className="p-2 text-right"><DeleteForm action={deleteCheque} id={r.id} back="/admin/rain-suits/cheques" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
