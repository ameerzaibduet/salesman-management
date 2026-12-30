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
  const pager = "inline-flex items-center gap-1.5 rounded border px-2 py-1";

  return (
    <section className="overflow-x-auto rounded-xl border bg-white">
      <h3 className="border-b p-3 font-semibold">
        {showUser ? "All orders" : "My orders"} <span className="text-sm font-normal text-gray-500">({count ?? 0})</span>
      </h3>
      {error && <p className="bg-red-50 p-3 text-sm text-red-700">{error.message}</p>}
      <table className="w-full text-sm">
        <thead className="bg-gray-50 text-left text-gray-500">
          <tr>
            <th className="p-2">Date</th>
            {showUser && <th className="p-2">Booked by</th>}
            <th className="p-2">Reference</th>
            <th className="p-2">Customer</th>
            <th className="p-2">City</th>
            <th className="p-2 text-right">COD</th>
            <th className="p-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={showUser ? 7 : 6} className="p-4 text-center text-gray-400">No orders yet</td></tr>
          )}
          {rows.map((r) => (
            <tr key={r.id} className="border-t align-top">
              <td className="whitespace-nowrap p-2">{when(r.created_at)}</td>
              {showUser && <td className="p-2 font-medium">{r.profiles?.full_name ?? "—"}</td>}
              <td className="p-2">
                {r.order_ref}
                <div className="text-xs uppercase text-gray-400">{r.source}</div>
              </td>
              <td className="p-2">
                {r.customer_name}
                <div className="text-xs text-gray-500">{r.customer_phone}</div>
                <div className="max-w-60 text-xs text-gray-500">{r.delivery_address}</div>
                {r.order_detail && <div className="max-w-60 text-xs text-gray-400">{r.order_detail}</div>}
              </td>
              <td className="p-2">{r.city_name}</td>
              <td className="whitespace-nowrap p-2 text-right font-medium">{money(r.cod_amount)}</td>
              <td className="max-w-xs p-2">
                <Badge status={r.status} />
                {r.tracking_number && (
                  <div className="mt-1 text-xs">
                    <a
                      href={`https://postex.pk/tracking?cn=${encodeURIComponent(r.tracking_number)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-blue-600 hover:underline"
                    >
                      {r.tracking_number}
                    </a>
                  </div>
                )}
                {r.message && <div className="mt-1 text-xs text-gray-600">{r.message}</div>}
                {(r.status === "unknown" || r.status === "booking") && (
                  <div className="mt-2 space-y-1 text-xs">
                    <p className="text-gray-500">After checking the PostEx portal:</p>
                    <form action={resolveOrder} className="flex gap-1">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="back" value={path} />
                      <input type="hidden" name="decision" value="booked" />
                      <input name="tracking" required placeholder="Tracking number" aria-label="Tracking number" className="w-32 rounded border p-1" />
                      <SubmitButton className="rounded border px-2 py-1">Booked</SubmitButton>
                    </form>
                    <form action={resolveOrder}>
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="back" value={path} />
                      <input type="hidden" name="decision" value="failed" />
                      <SubmitButton
                        className="rounded border px-2 py-1 text-red-600"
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
        <span className="text-gray-500">Page {page + 1} / {lastPage + 1}</span>
        {page < lastPage ? <Link href={hrefWith(path, sp, { op: page + 1 })} className={pager}>Next <LinkSpinner /></Link> : <span />}
      </div>
    </section>
  );
}
