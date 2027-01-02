import Link from "next/link";
import { daysAgo, today } from "@/lib/format";
import { getEntryCheck } from "@/lib/entry-check";
import type { SupabaseClient } from "@supabase/supabase-js";

/** Admin dashboard: entries of the last 7 days with fewer pieces than the booked parcels. */
export async function ShortEntryAlert({ supabase }: { supabase: SupabaseClient }) {
  const from = daysAgo(6);
  const { rows, names } = await getEntryCheck(supabase, { from, to: today() });
  const short = rows.filter((r) => r.short > 0);
  if (!short.length) return null;
  const people = [...new Set(short.map((r) => names.get(r.salesmanId)))];
  const pieces = short.reduce((n, r) => n + r.short, 0);
  return (
    <Link
      href={`/admin/orders/check?from=${from}&to=${today()}`}
      className="flex items-center justify-between gap-3 rounded-2xl bg-rose-700 px-4 py-3 text-sm font-semibold text-white hover:bg-rose-800"
    >
      <span>⚠ Short entry: {pieces} piece{pieces > 1 ? "s" : ""} not entered by {people.join(", ")}</span>
      <span className="whitespace-nowrap underline">View details →</span>
    </Link>
  );
}
