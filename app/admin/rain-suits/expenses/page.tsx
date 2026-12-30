import Link from "next/link";
import { LinkSpinner } from "@/components/LinkSpinner";
import { requireRole } from "@/lib/session";
import { money, one, today, type SP } from "@/lib/format";
import { Card, Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";
import { DeleteForm } from "@/components/DeleteForm";
import { addExpense, deleteExpense } from "../actions";

const LABEL: Record<string, string> = { other: "Other", material: "Material", ads: "Ads" };

export default async function ExpensesPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const cat = one(sp.cat);

  const [{ data: all }, tot] = await Promise.all([
    supabase.from("rain_suit_expenses").select("*").order("expense_date", { ascending: false }).order("created_at", { ascending: false }).limit(500),
    supabase.rpc("rain_suit_totals"),
  ]);
  const t0 = ((tot.data ?? [])[0] ?? {}) as Record<string, number | string>;
  const rows = ((all ?? []) as any[]).filter((r) => !cat || r.category === cat);
  const input = "field";

  return (
    <>
      <Flash sp={sp} />
      <h2 className="section-title">Expenses</h2>
      <div className="cards grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card kind="pending" label="Other expenses" value={money(t0.other_exp)} />
        <Card kind="returned" label="Material expenses" value={money(t0.material_exp)} />
        <Card kind="taken" label="Ads expenses" value={money(t0.ads_exp)} />
      </div>
      <p className="text-xs text-stone-600">
        Other and ads expenses reduce the net profit. Material expenses reduce only the amount we have now.
      </p>

      <form action={addExpense} className="grid gap-3 panel p-4 sm:grid-cols-4">
        <h3 className="panel-title sm:col-span-4">Add an expense</h3>
        <label className="text-sm">Type
          <select name="category" required defaultValue={cat ?? "other"} className={input}>
            <option value="other">Other (lunch, etc.)</option>
            <option value="material">Material</option>
            <option value="ads">Ads</option>
          </select>
        </label>
        <label className="text-sm">Date<input type="date" name="expense_date" defaultValue={today()} required className={input} /></label>
        <label className="text-sm">Amount (Rs.)<input type="number" name="amount" step="0.01" min="0.01" required className={input} /></label>
        <label className="text-sm">Reason (needed for other and material)<input name="reason" className={input} /></label>
        <div className="sm:col-span-4"><SubmitButton className="btn btn-primary">Save expense</SubmitButton></div>
      </form>

      <div className="no-scrollbar flex gap-2 overflow-x-auto text-sm">
        {[["", "All"], ["other", "Other"], ["material", "Material"], ["ads", "Ads"]].map(([v, l]) => (
          <Link key={v} href={v ? `/admin/rain-suits/expenses?cat=${v}` : "/admin/rain-suits/expenses"}
            className={`chip ${(cat ?? "") === v ? "chip-on" : ""}`}>{l}<LinkSpinner /></Link>
        ))}
      </div>

      <section className="overflow-x-auto panel">
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Type</th><th className="px-3 py-2.5">Reason</th><th className="px-3 py-2.5 text-right">Amount</th><th className="px-3 py-2.5" /></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-stone-600">No expenses</td></tr>}
            {rows.map((r) => (
              <tr key={r.id} className="border-t">
                <td data-full className="px-3 py-2.5 whitespace-nowrap">{r.expense_date}</td>
                <td data-label="Type" className="px-3 py-2.5">{LABEL[r.category]}</td>
                <td data-label="Reason" className="px-3 py-2.5">{r.reason}</td>
                <td data-label="Amount" className="px-3 py-2.5 text-right font-medium">{money(r.amount)}</td>
                <td data-full className="px-3 py-2.5 text-right"><DeleteForm action={deleteExpense} id={r.id} back="/admin/rain-suits/expenses" /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
