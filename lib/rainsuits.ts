import type { SupabaseClient } from "@supabase/supabase-js";

export const PARTNER_NAMES: Record<string, string> = { khan_zaib: "Khan Zaib", hafeez: "Hafeez" };

/**
 * All Rain Suit numbers in one place.
 *
 * Salesmen:   net sales   = sales - deduction x pieces taken - returns at their FULL amount
 *             (the per-piece deduction is the owner's own expense; it is not given back on returns)
 *             Salesman dues are NOT affected: they always use the full totals.
 *             profit      = net sales - cost of the net pieces (cost in effect on each entry's date)
 * Cheques:    profit      = cheque amount - delivered pieces x cost fixed on that cheque
 * Net profit  = salesmen profit + cheque profit - other expenses - ads expenses   (split 50/50)
 * Amount we have now = cheques + net sales - other - material - ads + investment - labour paid
 */
export async function getRainSummary(supabase: SupabaseClient) {
  const [rep, tot, set] = await Promise.all([
    supabase.rpc("rain_suit_report"),
    supabase.rpc("rain_suit_totals"),
    supabase.from("rain_suit_settings").select("deduction_per_piece").maybeSingle(),
  ]);

  const deduction = Number(set.data?.deduction_per_piece ?? 50);
  const t = ((tot.data ?? [])[0] ?? {}) as Record<string, number | string>;
  const n = (k: string) => Number(t[k] ?? 0);

  const salesmen = ((rep.data ?? []) as any[]).map((r) => {
    const takenQty = Number(r.taken_qty);
    const retQty = Number(r.returned_qty);
    const netQty = takenQty - retQty;
    const takenAmt = Number(r.taken_amount);
    const retAmt = Number(r.returned_amount);
    const deducted = deduction * takenQty; // only on pieces taken, never reversed on returns
    const netSales = takenAmt - deducted - retAmt;
    const cost = Number(r.cost_taken) - Number(r.cost_returned);
    return {
      id: r.salesman_id as string,
      name: r.full_name as string,
      takenQty, retQty, netQty, takenAmt, retAmt, deducted, netSales, cost,
      profit: netSales - cost,
    };
  });
  const sum = (f: (r: (typeof salesmen)[number]) => number) => salesmen.reduce((a, r) => a + f(r), 0);

  const salesmenNetSales = sum((r) => r.netSales);
  const salesmenProfit = sum((r) => r.profit);
  const chequeProfit = n("cheque_profit");
  const netProfit = salesmenProfit + chequeProfit - n("other_exp") - n("ads_exp");
  const share = netProfit / 2;
  const taken = { khan_zaib: n("taken_khan_zaib"), hafeez: n("taken_hafeez") };
  const totalTaken = taken.khan_zaib + taken.hafeez;
  const having =
    n("cheque_total") + salesmenNetSales - n("other_exp") - n("material_exp") - n("ads_exp") + n("investment") - n("labour_paid");

  return {
    deduction, salesmen,
    netQty: sum((r) => r.netQty),
    takenAmt: sum((r) => r.takenAmt),
    retAmt: sum((r) => r.retAmt),
    deducted: sum((r) => r.deducted),
    salesmenNetSales, salesmenProfit,
    chequeTotal: n("cheque_total"), chequeProfit, chequePieces: n("cheque_pieces"),
    otherExp: n("other_exp"), materialExp: n("material_exp"), adsExp: n("ads_exp"),
    investment: n("investment"),
    labourEarned: n("labour_earned"), labourPaid: n("labour_paid"), labourPieces: n("labour_pieces"),
    netProfit, share, taken, totalTaken,
    remaining: { khan_zaib: share - taken.khan_zaib, hafeez: share - taken.hafeez },
    having,
    havingAfterWithdrawals: having - totalTaken,
  };
}
