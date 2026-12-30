import { requireRole } from "@/lib/session";
import { money } from "@/lib/format";
import { Card } from "@/components/Shell";

export default async function LabourDashboard() {
  const { supabase, user } = await requireRole("labour");
  const [{ data: bal }, { data: work }, { data: pays }] = await Promise.all([
    supabase.from("labour_balances").select("*").eq("labour_id", user.id).maybeSingle(),
    supabase.from("labour_work").select("*").eq("labour_id", user.id).order("work_date", { ascending: false }).limit(200),
    supabase.from("labour_payments").select("*").eq("labour_id", user.id).order("pay_date", { ascending: false }).limit(200),
  ]);
  const remaining = Number(bal?.balance ?? 0);

  return (
    <>
      <div className="cards grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card kind="taken" label="Pieces stitched" value={String(Number(bal?.pieces ?? 0))} />
        <Card kind="pending" label="Total earned" value={money(bal?.earned)} />
        <Card label="Amount taken" value={money(bal?.paid)} tone="green" />
        <Card label="Remaining to receive" value={money(remaining)} tone={remaining > 0 ? "red" : "green"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="overflow-x-auto panel">
          <h3 className="panel-head">My work</h3>
          <table className="w-full text-sm">
            <thead className="table-head">
              <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5 text-right">Pieces × price</th><th className="px-3 py-2.5 text-right">Total</th></tr>
            </thead>
            <tbody>
              {(work ?? []).length === 0 && <tr><td colSpan={3} className="p-4 text-center text-stone-600">No work recorded yet</td></tr>}
              {(work ?? []).map((w: any) => (
                <tr key={w.id} className="border-t">
                  <td className="px-3 py-2.5 whitespace-nowrap">{w.work_date}</td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap">{Number(w.pieces)} × {Number(w.rate).toLocaleString()}</td>
                  <td className="px-3 py-2.5 text-right font-medium">{money(w.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="overflow-x-auto panel">
          <h3 className="panel-head">Amount I have taken</h3>
          <table className="w-full text-sm">
            <thead className="table-head">
              <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Note</th><th className="px-3 py-2.5 text-right">Amount</th></tr>
            </thead>
            <tbody>
              {(pays ?? []).length === 0 && <tr><td colSpan={3} className="p-4 text-center text-stone-600">Nothing taken yet</td></tr>}
              {(pays ?? []).map((p: any) => (
                <tr key={p.id} className="border-t">
                  <td className="px-3 py-2.5 whitespace-nowrap">{p.pay_date}</td>
                  <td className="px-3 py-2.5">{p.note}</td>
                  <td className="px-3 py-2.5 text-right font-medium">{money(p.amount)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>
    </>
  );
}
