import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/session";
import { money, today, type SP } from "@/lib/format";
import { Card, Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";
import { DeleteForm } from "@/components/DeleteForm";
import { addLabourPayment, addLabourWork, deleteLabourPayment, deleteLabourWork } from "../../actions";

export default async function LabourDetail({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SP>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const { supabase } = await requireRole("admin");
  const back = `/admin/rain-suits/labour/${id}`;

  const [{ data: bal }, { data: work }, { data: pays }] = await Promise.all([
    supabase.from("labour_balances").select("*").eq("labour_id", id).maybeSingle(),
    supabase.from("labour_work").select("*").eq("labour_id", id).order("work_date", { ascending: false }).order("created_at", { ascending: false }).limit(500),
    supabase.from("labour_payments").select("*").eq("labour_id", id).order("pay_date", { ascending: false }).order("created_at", { ascending: false }).limit(500),
  ]);
  if (!bal) notFound();
  const t = today();
  const input = "field";

  return (
    <>
      <Flash sp={sp} />
      <div className="flex items-center justify-between">
        <h2 className="section-title">{bal.full_name}</h2>
        <Link href="/admin/rain-suits/labour" className="text-sm link">← All labour</Link>
      </div>
      <div className="cards grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card kind="taken" label="Pieces stitched" value={String(Number(bal.pieces))} />
        <Card kind="pending" label="Total earned" value={money(bal.earned)} />
        <Card label="Taken so far" value={money(bal.paid)} tone="green" />
        <Card label="Remaining" value={money(bal.balance)} tone={Number(bal.balance) > 0 ? "red" : "green"} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <form action={addLabourWork} className="grid gap-3 panel p-4 sm:grid-cols-3">
          <h3 className="panel-title sm:col-span-3">Add work</h3>
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="labour_id" value={id} />
          <label className="text-sm">Date<input type="date" name="work_date" defaultValue={t} required className={input} /></label>
          <label className="text-sm">Pieces<input type="number" name="pieces" step="0.01" min="0.01" required className={input} /></label>
          <label className="text-sm">Price each<input type="number" name="rate" step="0.01" min="0" required className={input} /></label>
          <label className="text-sm sm:col-span-3">Note<input name="note" className={input} /></label>
          <div className="sm:col-span-3"><SubmitButton className="btn btn-primary">Save work</SubmitButton></div>
        </form>
        <form action={addLabourPayment} className="grid gap-3 panel p-4 sm:grid-cols-2">
          <h3 className="panel-title sm:col-span-2">Amount taken</h3>
          <input type="hidden" name="back" value={back} />
          <input type="hidden" name="labour_id" value={id} />
          <label className="text-sm">Date<input type="date" name="pay_date" defaultValue={t} required className={input} /></label>
          <label className="text-sm">Amount (Rs.)<input type="number" name="amount" step="0.01" min="0.01" required className={input} /></label>
          <label className="text-sm sm:col-span-2">Note<input name="note" className={input} /></label>
          <div className="sm:col-span-2"><SubmitButton className="btn btn-primary">Save payment</SubmitButton></div>
        </form>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-x-auto panel">
          <h3 className="panel-head">Work done</h3>
          <table className="stack w-full text-sm">
            <thead className="table-head">
              <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5 text-right">Pieces × price</th><th className="px-3 py-2.5 text-right">Total</th><th className="px-3 py-2.5" /></tr>
            </thead>
            <tbody>
              {(work ?? []).length === 0 && <tr><td colSpan={4} className="p-4 text-center text-stone-600">No work yet</td></tr>}
              {(work ?? []).map((w: any) => (
                <tr key={w.id} className="border-t">
                  <td data-full className="px-3 py-2.5 whitespace-nowrap">{w.work_date}{w.note && <div className="text-xs text-stone-600">{w.note}</div>}</td>
                  <td data-label="Pieces × price" className="px-3 py-2.5 text-right whitespace-nowrap">{Number(w.pieces)} × {Number(w.rate).toLocaleString()}</td>
                  <td data-label="Total" className="px-3 py-2.5 text-right font-medium">{money(w.total)}</td>
                  <td data-full className="px-3 py-2.5 text-right"><DeleteForm action={deleteLabourWork} id={w.id} back={back} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="overflow-x-auto panel">
          <h3 className="panel-head">Amount taken</h3>
          <table className="stack w-full text-sm">
            <thead className="table-head">
              <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Note</th><th className="px-3 py-2.5 text-right">Amount</th><th className="px-3 py-2.5" /></tr>
            </thead>
            <tbody>
              {(pays ?? []).length === 0 && <tr><td colSpan={4} className="p-4 text-center text-stone-600">Nothing taken yet</td></tr>}
              {(pays ?? []).map((p: any) => (
                <tr key={p.id} className="border-t">
                  <td data-full className="px-3 py-2.5 whitespace-nowrap">{p.pay_date}</td>
                  <td data-label="Note" className="px-3 py-2.5">{p.note}</td>
                  <td data-label="Amount" className="px-3 py-2.5 text-right font-medium">{money(p.amount)}</td>
                  <td data-full className="px-3 py-2.5 text-right"><DeleteForm action={deleteLabourPayment} id={p.id} back={back} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
