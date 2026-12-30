import Link from "next/link";
import { requireRole } from "@/lib/session";
import type { SP } from "@/lib/format";
import { Flash } from "@/components/Shell";
import { dayLabel, type MissedRow } from "@/components/MissedAlert";
import { requestSkip } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

export default async function MissedPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase, user } = await requireRole("salesman");
  const { data } = await supabase.rpc("missed_days", { p_salesman: user.id });
  const rows = ((data ?? []) as MissedRow[]).slice().sort((a, b) => b.missed_date.localeCompare(a.missed_date));
  const open = rows.filter((r) => r.skip_status !== "pending").length;

  return (
    <>
      <Flash sp={sp} />
      <div className="flex items-center justify-between">
        <h2 className="section-title">Days with no entry ({open})</h2>
        <Link href="/salesman/dashboard" className="text-sm link">← Dashboard</Link>
      </div>
      <p className="text-sm text-stone-600">
        Add the missing entries using the matching date on the forms, or skip the day with a reason and the admin
        will confirm it. Sundays and holidays set by the admin are not counted.
      </p>

      <section className="overflow-x-auto panel">
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr><th className="px-3 py-2.5">Date</th><th className="px-3 py-2.5">Add entry</th><th className="px-3 py-2.5">Skip this day</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr><td colSpan={3} className="p-4 text-center text-emerald-700">No missed days. Well done!</td></tr>
            )}
            {rows.map((r) => (
              <tr key={r.missed_date} className="border-t align-top">
                <td data-full className="px-3 py-2.5 font-medium whitespace-nowrap">{dayLabel(r.missed_date)}</td>
                <td data-full data-label="Add entry" className="space-x-3 px-3 py-2.5 whitespace-nowrap">
                  <Link href="/salesman/sales" className="link">Taken</Link>
                  <Link href="/salesman/returns" className="link">Return</Link>
                  <Link href="/salesman/payments" className="link">Payment</Link>
                </td>
                <td data-full data-label="Skip this day" className="px-3 py-2.5">
                  {r.skip_status === "pending" ? (
                    <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs text-yellow-800">
                      Waiting for admin — “{r.skip_reason}”
                    </span>
                  ) : r.skip_status === "rejected" ? (
                    <span className="text-xs text-rose-700">
                      Skip rejected{r.skip_rejection ? `: ${r.skip_rejection}` : ""}. Please add the entry.
                    </span>
                  ) : (
                    <form action={requestSkip} className="flex gap-1">
                      <input type="hidden" name="date" value={r.missed_date} />
                      <input name="reason" required minLength={3} placeholder="Reason" className="w-32 rounded-lg border px-2 py-1.5 sm:w-48" />
                      <SubmitButton className="btn btn-sm btn-outline">Skip</SubmitButton>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
