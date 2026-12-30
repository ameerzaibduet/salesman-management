import Link from "next/link";
import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveOrder } from "@/app/actions/orders";
import { PAGE_SIZE, hrefWith, money, pageOf, type SP } from "@/lib/format";
import { Badge } from "@/components/Shell";
import { LinkSpinner } from "@/components/LinkSpinner";
import { SubmitButton } from "@/components/SubmitButton";

type OrderRow = {
  id: string;
  created_at: string;
  order_ref: string;
  source: string;
  customer_name: string;
  customer_phone: string;
  delivery_address: string;
  order_detail: string | null;
  city_name: string;
  cod_amount: number;
  status: string;
  tracking_number: string | null;
  message: string | null;
  profiles: { full_name: string } | null;
};

const when = (v: string) =>
  new Date(v).toLocaleString("en-GB", { timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short" });

/** Saved orders in a date range. Without userId it lists everyone's (row security limits that to admins). */
export async function OrdersTable({
  supabase,
  userId,
  path,
  sp,
  range,
  showUser = false,
}: {
  supabase: SupabaseClient;
  userId?: string;
  path: string;
  sp: SP;
  range: { from: string; to: string };
  showUser?: boolean;
}) {
  const page = pageOf(sp, "op");
  let q = supabase
    .from("postex_orders")
    .select("*, profiles(full_name)", { count: "exact" })
    .gte("created_at", `${range.from}T00:00:00+05:00`)
    .lte("created_at", `${range.to}T23:59:59.999+05:00`)
    .order("created_at", { ascending: false })
    .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
  if (userId) q = q.eq("user_id", userId);
  const { data, count, error } = await q;
  const rows = (data ?? []) as OrderRow[];
  const lastPage = Math.max(0, Math.ceil((count ?? 0) / PAGE_SIZE) - 1);
  const pager = "btn btn-sm btn-outline";

  return (
    <section className="overflow-x-auto panel">
      <h3 className="panel-head">
        {showUser ? "All orders" : "My orders"} <span className="text-sm font-normal text-stone-600">({count ?? 0})</span>
      </h3>
      {error && <p className="bg-rose-50 p-3 text-sm text-rose-700">{error.message}</p>}
      <table className="stack w-full text-sm">
        <thead className="table-head">
          <tr>
            <th className="px-3 py-2.5">Date</th>
            {showUser && <th className="px-3 py-2.5">Booked by</th>}
            <th className="px-3 py-2.5">Reference</th>
            <th className="px-3 py-2.5">Customer</th>
            <th className="px-3 py-2.5">City</th>
            <th className="px-3 py-2.5 text-right">COD</th>
            <th className="px-3 py-2.5">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={showUser ? 7 : 6} className="p-4 text-center text-stone-600">No orders yet</td></tr>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="border-t align-top">
              <td data-full className="whitespace-nowrap px-3 py-2.5">{when(r.created_at)}</td>
              {showUser && <td data-label="Booked by" className="px-3 py-2.5 font-medium">{r.profiles?.full_name ?? "—"}</td>}
              <td data-label="Reference" className="px-3 py-2.5">
                {r.order_ref}
                <div className="text-xs uppercase text-stone-600">{r.source}</div>
              </td>
              <td data-full data-label="Customer" className="px-3 py-2.5">
                {r.customer_name}
                <div className="text-xs text-stone-600">{r.customer_phone}</div>
                <div className="max-w-60 text-xs text-stone-600">{r.delivery_address}</div>
                {r.order_detail && <div className="max-w-60 text-xs text-stone-600">{r.order_detail}</div>}
              </td>
              <td data-label="City" className="px-3 py-2.5">{r.city_name}</td>
              <td data-label="COD" className="whitespace-nowrap px-3 py-2.5 text-right font-medium">{money(r.cod_amount)}</td>
              <td data-full data-label="Status" className="max-w-xs px-3 py-2.5">
                <Badge status={r.status} />
                {r.tracking_number && (
                  <div className="mt-1 text-xs">
                    <a
                      href={`https://postex.pk/tracking?cn=${encodeURIComponent(r.tracking_number)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="link"
                    >
                      {r.tracking_number}
                    </a>
                  </div>
                )}
                {r.message && <div className="mt-1 text-xs text-stone-600">{r.message}</div>}
                {(r.status === "unknown" || r.status === "booking") && (
                  <div className="mt-2 space-y-1 text-xs">
                    <p className="text-stone-600">After checking the PostEx portal:</p>
                    <form action={resolveOrder} className="flex gap-1">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="back" value={path} />
                      <input type="hidden" name="decision" value="booked" />
                      <input name="tracking" required placeholder="Tracking number" aria-label="Tracking number" className="w-32 rounded-lg border px-2 py-1.5" />
                      <SubmitButton className="btn btn-sm btn-outline">Booked</SubmitButton>
                    </form>
                    <form action={resolveOrder}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="back" value={path} />
                      <input type="hidden" name="decision" value="failed" />
                      <SubmitButton
                        className="btn btn-sm btn-outline text-rose-700"
                        confirmText="Is this order missing in the PostEx portal? It can then be sent again."
                      >
                        Not booked
                      </SubmitButton>
                    </form>
                  </div>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="flex items-center justify-between border-t p-2 text-sm">
        {page > 0 ? <Link href={hrefWith(path, sp, { op: page - 1 })} className={pager}>Previous <LinkSpinner /></Link> : <span />}
        <span className="text-stone-600">Page {page + 1} / {lastPage + 1}</span>
        {page < lastPage ? <Link href={hrefWith(path, sp, { op: page + 1 })} className={pager}>Next <LinkSpinner /></Link> : <span />}
      </div>
    </section>
  );
}
