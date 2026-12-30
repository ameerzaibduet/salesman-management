import { requireRole } from "@/lib/session";
import { money, today, type SP } from "@/lib/format";
import { PARTNER_NAMES } from "@/lib/rainsuits";
import { Card, Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";
import { DeleteForm } from "@/components/DeleteForm";
import { addInvestment, deleteInvestment } from "../actions";

export default async function InvestmentsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const { data } = await supabase.from("rain_suit_investments").select("*").order("invest_date", { ascending: false }).order("created_at", { ascending: false }).limit(300);
  const rows = (data ?? []) as any[];
  const total = rows.reduce((a, r) => a + Number(r.amount), 0);
  const input = "field";

  return (
    <>
      <Flash sp={sp} />
      <h2 className="section-title">Investment</h2>
      <div className="cards grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card label="Total investment" value={money(total)} />
      </div>
      <form action={addInvestment} className="grid gap-3 panel p-4 sm:grid-cols-4">
        <h3 className="panel-title sm:col-span-4">Add investment to the product</h3>
        <label className="text-sm">Date<input type="date" name="invest_date" defaultValue={today()} required className={input} /></label>
        <label className="text-sm">Amount (Rs.)<input type="number" name="amount" step="0.01" min="0.01" required className={input} /></label>
        <label className="text-sm">Added by
          <select name="partner" defaultValue="" className={input}>
            <option value="">Not specified</option>
            <option value="khan_zaib">Khan Zaib</option>
            <option value="hafeez">Hafeez</option>
          </select>
        </label>
        <label className="text-sm">Note<input name="note" className={input} /></label>
        <div className="sm:col-span-4"><SubmitButton className="btn btn-primary">Save investment</SubmitButton></div>
      </form>
      <section className="overflow-x-auto panel">
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Added by</th><th className="px-3 py-2.5">Note</th><th className="px-3 py-2.5 text-right">Amount</th><th className="px-3 py-2.5" /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-stone-600">No investment recorded</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td data-full className="px-3 py-2.5 whitespace-nowrap">{r.invest_date}</td>
                <td data-label="Added by" className="px-3 py-2.5">{r.partner ? PARTNER_NAMES[r.partner] : "—"}</td>
                <td data-label="Note" className="px-3 py-2.5">{r.note}</td>
                <td data-label="Amount" className="px-3 py-2.5 text-right font-medium">{money(r.amount)}</td>
                <td data-full className="px-3 py-2.5 text-right"><DeleteForm action={deleteInvestment} id={r.id} back="/admin/rain-suits/investments" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
