import Link from "next/link";
import { requireRole } from "@/lib/session";
import { money, today, type SP } from "@/lib/format";
import { Card, Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";
import { addLabourPayment, addLabourWork, createLabour } from "../actions";

export default async function LabourPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const { data } = await supabase.from("labour_balances").select("*").order("full_name");
  const rows = (data ?? []) as any[];
  const sum = (k: string) => rows.reduce((a, r) => a + Number(r[k]), 0);
  const t = today();
  const input = "w-full rounded-lg border p-2";
  const back = "/admin/rain-suits/labour";
  const picker = (
    <select name="labour_id" required defaultValue="" className={input}>
      <option value="" disabled>Select labour</option>
      {rows.map((r) => <option key={r.labour_id} value={r.labour_id}>{r.full_name}</option>)}
    </select>
  );

  return (
    <>
      <Flash sp={sp} />
      <h2 className="text-xl font-bold">Stitching labour</h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Pieces stitched" value={String(sum("pieces"))} />
        <Card label="Total earned" value={money(sum("earned"))} />
        <Card label="Paid to labour" value={money(sum("paid"))} tone="green" />
        <Card label="Still to pay" value={money(sum("balance"))} tone={sum("balance") > 0 ? "red" : "green"} />
      </div>

      <section className="overflow-x-auto rounded-xl border bg-white">
        <h3 className="border-b p-3 font-semibold">Labour accounts — click a name for the full history</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-2">Name</th><th className="p-2 text-right">Pieces</th>
              <th className="p-2 text-right">Earned</th><th className="p-2 text-right">Taken</th><th className="p-2 text-right">Remaining</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-gray-400">No labour accounts yet. Create one below.</td></tr>}
            {rows.map((r) => (
              <tr key={r.labour_id} className="border-t">
                <td className="p-2">
                  <Link href={`/admin/rain-suits/labour/${r.labour_id}`} className="font-medium text-blue-600 hover:underline">{r.full_name}</Link>
                  {!r.is_active && <span className="ml-2 text-xs text-gray-400">(disabled)</span>}
                </td>
                <td className="p-2 text-right">{Number(r.pieces)}</td>
                <td className="p-2 text-right">{money(r.earned)}</td>
                <td className="p-2 text-right">{money(r.paid)}</td>
                <td className={`p-2 text-right font-semibold ${Number(r.balance) > 0 ? "text-red-600" : "text-green-600"}`}>{money(r.balance)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <form action={addLabourWork} className="space-y-3 rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Add work (pieces stitched)</h3>
          <input type="hidden" name="back" value={back} />
          <label className="block text-sm">Labour{picker}</label>
          <label className="block text-sm">Date<input type="date" name="work_date" defaultValue={t} required className={input} /></label>
          <label className="block text-sm">Pieces stitched<input type="number" name="pieces" step="0.01" min="0.01" required className={input} /></label>
          <label className="block text-sm">Price per piece (Rs.)<input type="number" name="rate" step="0.01" min="0" required className={input} /></label>
          <label className="block text-sm">Note<input name="note" className={input} /></label>
          <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Save work</SubmitButton>
        </form>

        <form action={addLabourPayment} className="space-y-3 rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Amount taken by labour</h3>
          <input type="hidden" name="back" value={back} />
          <label className="block text-sm">Labour{picker}</label>
          <label className="block text-sm">Date<input type="date" name="pay_date" defaultValue={t} required className={input} /></label>
          <label className="block text-sm">Amount (Rs.)<input type="number" name="amount" step="0.01" min="0.01" required className={input} /></label>
          <label className="block text-sm">Note<input name="note" className={input} /></label>
          <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Save payment</SubmitButton>
        </form>

        <form action={createLabour} className="space-y-3 rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Create labour login</h3>
          <label className="block text-sm">Full name<input name="full_name" required className={input} /></label>
          <label className="block text-sm">Email (used to log in)<input name="email" type="email" required className={input} /></label>
          <label className="block text-sm">Password (min 10 chars)<input name="password" type="text" minLength={10} required className={input} /></label>
          <label className="block text-sm">Phone<input name="phone" className={input} /></label>
          <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Create account</SubmitButton>
          <p className="text-xs text-gray-500">Labour can only see their own pieces, earnings and payments. Disable or reset a password from the Salesmen page.</p>
        </form>
      </div>
    </>
  );
}
