import Link from "next/link";
import { requireRole } from "@/lib/session";
import { money, today, type SP } from "@/lib/format";
import { getRainSummary, PARTNER_NAMES } from "@/lib/rainsuits";
import { Card, Flash } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";
import { DeleteForm } from "@/components/DeleteForm";
import { addProfitTaken, deleteProfitTaken, setCost, setDeduction } from "./actions";

export default async function RainSuitsOverview({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const t = today();
  const back = "/admin/rain-suits";

  const [s, costs, ledger] = await Promise.all([
    getRainSummary(supabase),
    supabase.from("rain_suit_costs").select("*").order("effective_from", { ascending: false }),
    supabase.from("rain_suit_ledger").select("*").eq("kind", "profit_taken").order("entry_date", { ascending: false }).limit(200),
  ]);
  const costRows = (costs.data ?? []) as any[];
  const entries = (ledger.data ?? []) as any[];
  const currentCost = costRows.find((c) => c.effective_from <= t) ?? costRows[costRows.length - 1];
  const input = "w-full rounded-lg border p-2";

  return (
    <>
      <Flash sp={sp} />
      <h2 className="text-xl font-bold">Rain Suits — calculation (50 / 50)</h2>
      {costRows.length === 0 && (
        <p className="rounded bg-yellow-50 p-3 text-sm text-yellow-800">
          Set the cost per suit below first. Until then salesman profit shows as the full net sale.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card label="Amount we have now" value={money(s.having)} tone={s.having >= 0 ? "green" : "red"} />
        <Card label="After profit taken" value={money(s.havingAfterWithdrawals)} tone={s.havingAfterWithdrawals >= 0 ? "green" : "red"} />
        <Card label="Net profit" value={money(s.netProfit)} tone={s.netProfit >= 0 ? "green" : "red"} />
        <Card label="Each partner's share" value={money(s.share)} />
      </div>

      <div className="grid gap-3 md:grid-cols-2">
        {(["khan_zaib", "hafeez"] as const).map((p) => (
          <div key={p} className="rounded-xl border bg-white p-4">
            <h3 className="font-semibold">{PARTNER_NAMES[p]} — 50% share</h3>
            <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
              <div><dt className="text-gray-500">Share</dt><dd className="font-bold">{money(s.share)}</dd></div>
              <div><dt className="text-gray-500">Taken</dt><dd className="font-bold">{money(s.taken[p])}</dd></div>
              <div>
                <dt className="text-gray-500">Remaining</dt>
                <dd className={`font-bold ${s.remaining[p] >= 0 ? "text-green-600" : "text-red-600"}`}>{money(s.remaining[p])}</dd>
              </div>
            </dl>
          </div>
        ))}
      </div>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1 rounded-xl border bg-white p-4 text-sm">
          <h3 className="mb-2 font-semibold">How net profit is worked out</h3>
          <Row l="Profit from salesmen" v={money(s.salesmenProfit)} />
          <Row l="+ Profit from courier cheques" v={money(s.chequeProfit)} />
          <Row l="− Other expenses" v={money(s.otherExp)} />
          <Row l="− Ads expenses" v={money(s.adsExp)} />
          <Row l="= Net profit" v={money(s.netProfit)} bold />
        </div>
        <div className="space-y-1 rounded-xl border bg-white p-4 text-sm">
          <h3 className="mb-2 font-semibold">How “amount we have now” is worked out</h3>
          <Row l="Courier cheques received" v={money(s.chequeTotal)} />
          <Row l={`+ Salesmen sales (after ${money(s.deduction)} per piece taken, returns at full amount)`} v={money(s.salesmenNetSales)} />
          <Row l="+ Investment" v={money(s.investment)} />
          <Row l="− Other expenses" v={money(s.otherExp)} />
          <Row l="− Material expenses" v={money(s.materialExp)} />
          <Row l="− Ads expenses" v={money(s.adsExp)} />
          <Row l="− Paid to labour" v={money(s.labourPaid)} />
          <Row l="= Amount we have now" v={money(s.having)} bold />
          <Row l="− Profit already taken" v={money(s.totalTaken)} />
          <Row l="= After profit taken" v={money(s.havingAfterWithdrawals)} bold />
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <form action={addProfitTaken} className="space-y-3 rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Profit taken by partner</h3>
          <input type="hidden" name="back" value={back} />
          <label className="block text-sm">Partner
            <select name="partner" required className={input}>
              <option value="khan_zaib">Khan Zaib</option>
              <option value="hafeez">Hafeez</option>
            </select>
          </label>
          <label className="block text-sm">Amount (Rs.)<input name="amount" type="number" step="0.01" min="0.01" required className={input} /></label>
          <label className="block text-sm">Date<input name="entry_date" type="date" defaultValue={t} required className={input} /></label>
          <label className="block text-sm">Note<input name="note" className={input} /></label>
          <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Save</SubmitButton>
        </form>

        <form action={setCost} className="space-y-3 rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Cost per suit (for salesman profit)</h3>
          <input type="hidden" name="back" value={back} />
          <p className="text-sm text-gray-500">
            Current: <b>{currentCost ? money(currentCost.cost) : "not set"}</b>. A new cost applies only to entries
            dated from the chosen day onward.
          </p>
          <label className="block text-sm">Cost (Rs.)<input name="cost" type="number" step="0.01" min="0" required className={input} /></label>
          <label className="block text-sm">Effective from<input name="effective_from" type="date" defaultValue={t} required className={input} /></label>
          <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Save cost</SubmitButton>
          {costRows.length > 0 && (
            <ul className="border-t pt-2 text-xs text-gray-600">
              {costRows.map((c) => <li key={c.id}>{c.effective_from}: {money(c.cost)}</li>)}
            </ul>
          )}
        </form>

        <form action={setDeduction} className="space-y-3 rounded-xl border bg-white p-4">
          <h3 className="font-semibold">Deduction per suit (flyers + printing)</h3>
          <input type="hidden" name="back" value={back} />
          <p className="text-sm text-gray-500">
            Your own expense, taken from every suit a salesman takes. It is not given back when he returns a suit
            (returns are subtracted at the full amount). Salesman dues are not affected. Now: <b>{money(s.deduction)}</b>
          </p>
          <label className="block text-sm">Rs. per suit<input name="deduction" type="number" step="0.01" min="0" defaultValue={s.deduction} required className={input} /></label>
          <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">Save</SubmitButton>
        </form>
      </div>

      <section className="overflow-x-auto rounded-xl border bg-white">
        <h3 className="border-b p-3 font-semibold">Rain Suits by salesman</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr>
              <th className="p-2">Salesman</th>
              <th className="p-2 text-right">Taken</th>
              <th className="p-2 text-right">Returned</th>
              <th className="p-2 text-right">Taken amount</th>
              <th className="p-2 text-right">− Deduction</th>
              <th className="p-2 text-right">− Returned amount</th>
              <th className="p-2 text-right">Net sales</th>
              <th className="p-2 text-right">Cost</th>
              <th className="p-2 text-right">Profit</th>
            </tr>
          </thead>
          <tbody>
            {s.salesmen.length === 0 && (
              <tr><td colSpan={9} className="p-4 text-center text-gray-400">No approved Rain Suit entries yet</td></tr>
            )}
            {s.salesmen.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-2"><Link href={`/admin/accounts/${r.id}`} className="text-blue-600 hover:underline">{r.name}</Link></td>
                <td className="p-2 text-right">{r.takenQty}</td>
                <td className="p-2 text-right">{r.retQty}</td>
                <td className="p-2 text-right">{money(r.takenAmt)}</td>
                <td className="p-2 text-right">− {money(r.deducted)}</td>
                <td className="p-2 text-right">− {money(r.retAmt)}</td>
                <td className="p-2 text-right">{money(r.netSales)}</td>
                <td className="p-2 text-right">{money(r.cost)}</td>
                <td className="p-2 text-right font-medium">{money(r.profit)}</td>
              </tr>
            ))}
          </tbody>
          {s.salesmen.length > 0 && (
            <tfoot className="border-t bg-gray-50 font-semibold">
              <tr>
                <td className="p-2">Total</td><td /><td />
                <td className="p-2 text-right">{money(s.takenAmt)}</td>
                <td className="p-2 text-right">− {money(s.deducted)}</td>
                <td className="p-2 text-right">− {money(s.retAmt)}</td>
                <td className="p-2 text-right">{money(s.salesmenNetSales)}</td>
                <td className="p-2 text-right">{money(s.salesmenNetSales - s.salesmenProfit)}</td>
                <td className="p-2 text-right">{money(s.salesmenProfit)}</td>
              </tr>
            </tfoot>
          )}
        </table>
      </section>

      <section className="overflow-x-auto rounded-xl border bg-white">
        <h3 className="border-b p-3 font-semibold">Profit taken by partners</h3>
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr><th className="p-2">Date</th><th className="p-2">Partner</th><th className="p-2">Note</th><th className="p-2 text-right">Amount</th><th className="p-2" /></tr>
          </thead>
          <tbody>
            {entries.length === 0 && <tr><td colSpan={5} className="p-4 text-center text-gray-400">Nothing recorded</td></tr>}
            {entries.map((e) => (
              <tr key={e.id} className="border-t">
                <td className="p-2 whitespace-nowrap">{e.entry_date}</td>
                <td className="p-2">{PARTNER_NAMES[e.partner]}</td>
                <td className="p-2">{e.note}</td>
                <td className="p-2 text-right font-medium">{money(e.amount)}</td>
                <td className="p-2 text-right"><DeleteForm action={deleteProfitTaken} id={e.id} back={back} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}

function Row({ l, v, bold }: { l: string; v: string; bold?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 ${bold ? "border-t pt-1 font-semibold" : ""}`}>
      <span>{l}</span>
      <span className="whitespace-nowrap">{v}</span>
    </div>
  );
}
