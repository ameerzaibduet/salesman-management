import Link from "next/link";
import { LinkSpinner } from "@/components/LinkSpinner";
import type { SupabaseClient } from "@supabase/supabase-js";
import { PAGE_SIZE, TABLES, hrefWith, money, pageOf, type SP, type TxType } from "@/lib/format";
import { deleteTransaction } from "@/app/actions/transactions";
import { Badge } from "@/components/Shell";
import { SubmitButton } from "@/components/SubmitButton";

const PAGE_KEY: Record<TxType, string> = { sale: "sp", return: "rp", payment: "pp" };
const TITLE: Record<TxType, string> = {
  sale: "Products Taken",
  return: "Products Returned",
  payment: "Payments",
};

type Row = Record<string, any>;

export async function Ledger({
  supabase,
  salesmanId,
  path,
  sp,
  range,
  types = ["sale", "return", "payment"],
  admin = false,
  own = false,
  columns = 3,
}: {
  supabase: SupabaseClient;
  salesmanId: string;
  path: string;
  sp: SP;
  range: { from: string; to: string };
  types?: TxType[];
  admin?: boolean;
  own?: boolean; // salesman viewing his own entries: edit/delete until approved
  columns?: 1 | 3;
}) {
  const blocks = await Promise.all(
    types.map(async (type) => {
      const dateCol = type === "payment" ? "payment_date" : "entry_date";
      const page = pageOf(sp, PAGE_KEY[type]);
      const { data, count } = await supabase
        .from(TABLES[type])
        .select("*", { count: "exact" })
        .eq("salesman_id", salesmanId)
        .gte(dateCol, range.from)
        .lte(dateCol, range.to)
        .order(dateCol, { ascending: false })
        .order("created_at", { ascending: false })
        .range(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE - 1);
      return { type, page, rows: (data ?? []) as Row[], count: count ?? 0 };
    })
  );

  const grid = columns === 3 ? "grid gap-4 2xl:grid-cols-3" : "grid gap-4";

  return (
    <div className={grid}>
      {blocks.map(({ type, page, rows, count }) => {
        const lastPage = Math.max(0, Math.ceil(count / PAGE_SIZE) - 1);
        return (
          <section key={type} className="overflow-x-auto panel">
            <h3 className={`panel-head kind-${type}`}>
              {TITLE[type]} <span className="text-sm font-normal opacity-90">({count})</span>
            </h3>
            <table className="stack w-full text-sm">
              <thead className="table-head">
                <tr>
                  <th className="px-3 py-2.5">Date</th>
                  {type === "payment" ? (
                    <th className="px-3 py-2.5">Method</th>
                  ) : (
                    <>
                      <th className="px-3 py-2.5">Product</th>
                      <th className="px-3 py-2.5 text-right">Qty × Price</th>
                    </>
                  )}
                  <th className="px-3 py-2.5 text-right">Total</th>
                  <th className="px-3 py-2.5">Status</th>
                  {(admin || own) && <th className="px-3 py-2.5" />}
                </tr>
              </thead>
              <tbody>
                {rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-4 text-center text-stone-600">
                      No records
                    </td>
                  </tr>
                )}
                {rows.map((r) => (
                  <tr key={r.id} className="border-t align-top">
                    <td data-full className="px-3 py-2.5 whitespace-nowrap">{type === "payment" ? r.payment_date : r.entry_date}</td>
                    {type === "payment" ? (
                      <td data-label="Method" className="px-3 py-2.5 capitalize">
                        {r.payment_method}
                        {r.reference ? <div className="text-xs text-stone-600">{r.reference}</div> : null}
                      </td>
                    ) : (
                      <>
                        <td data-label="Product" className="px-3 py-2.5">{r.product_name}</td>
                        <td data-label="Qty × Price" className="px-3 py-2.5 text-right whitespace-nowrap">
                          {Number(r.quantity)} × {Number(r.unit_price).toLocaleString()}
                        </td>
                      </>
                    )}
                    <td data-label="Total" className="px-3 py-2.5 text-right font-medium">{money(type === "payment" ? r.amount : r.total)}</td>
                    <td data-label="Status" className="px-3 py-2.5">
                      <Badge status={r.status} />
                      {r.status === "rejected" && r.rejection_reason ? (
                        <div className="mt-1 text-xs text-rose-700">{r.rejection_reason}</div>
                      ) : null}
                    </td>
                    {(admin || own) &&
                      (admin || r.status !== "approved" ? (
                        <td data-full className="px-3 py-2.5 whitespace-nowrap">
                          <Link
                            href={`${admin ? "/admin/edit" : "/salesman/edit"}/${type}/${r.id}?back=${encodeURIComponent(path)}`}
                            className="mr-2 link"
                          >
                            Edit
                          </Link>
                          <form action={deleteTransaction} className="inline">
                            <input type="hidden" name="type" value={type} />
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="back" value={path} />
                            <SubmitButton className="text-rose-700" confirmText="Delete this entry?">Delete</SubmitButton>
                          </form>
                        </td>
                      ) : (
                        <td data-full className="px-3 py-2.5 text-xs text-stone-600">Locked</td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="flex items-center justify-between border-t p-2 text-sm">
              {page > 0 ? (
                <Link href={hrefWith(path, sp, { [PAGE_KEY[type]]: page - 1 })} className="btn btn-sm btn-outline">
                  Previous <LinkSpinner />
                </Link>
              ) : (
                <span />
              )}
              <span className="text-stone-600">
                Page {page + 1} / {lastPage + 1}
              </span>
              {page < lastPage ? (
                <Link href={hrefWith(path, sp, { [PAGE_KEY[type]]: page + 1 })} className="btn btn-sm btn-outline">
                  Next <LinkSpinner />
                </Link>
              ) : (
                <span />
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}
