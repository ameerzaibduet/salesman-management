import type { SupabaseClient } from "@supabase/supabase-js";
import { checkEntries, type Entry, type Order, type Price, type Product } from "@/lib/pieces";

/** Supabase returns at most 1000 rows at a time. */
async function all<T>(page: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }>) {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await page(from, from + 999);
    if (error) throw new Error(error.message);
    const part = (data ?? []) as T[];
    rows.push(...part);
    if (part.length < 1000) return rows;
  }
}

/** Admin only: booked orders of salesmen against their Products Taken entries. */
export async function getEntryCheck(supabase: SupabaseClient, range: { from: string; to: string }) {
  try {
    const [people, products, prices, orders, entries] = await Promise.all([
      all<{ id: string; full_name: string }>((a, b) =>
        supabase.from("profiles").select("id, full_name").eq("role", "salesman").order("id").range(a, b)),
      all<Product>((a, b) => supabase.from("products").select("id, name, parcel_type").order("id").range(a, b)),
      all<Price>((a, b) =>
        supabase.from("product_prices").select("product_id, price, effective_from").order("product_id").order("effective_from").range(a, b)),
      all<Order>((a, b) =>
        supabase.from("postex_orders").select("user_id, order_ref, created_at, cod_amount, order_detail")
          .eq("status", "booked")
          .gte("created_at", `${range.from}T00:00:00+05:00`)
          .lte("created_at", `${range.to}T23:59:59.999+05:00`)
          .order("created_at").order("id").range(a, b)),
      all<Entry>((a, b) =>
        supabase.from("sales").select("salesman_id, entry_date, product_name, quantity")
          .neq("status", "rejected")
          .gte("entry_date", range.from).lte("entry_date", range.to)
          .order("entry_date").order("id").range(a, b)),
    ]);
    const names = new Map(people.map((p) => [p.id, p.full_name]));
    const check = checkEntries(products, prices, orders.filter((o) => names.has(o.user_id)), entries);
    return { ...check, names, error: null };
  } catch (e) {
    return { rows: [], uncounted: [], names: new Map<string, string>(), error: e instanceof Error ? e.message : "database error" };
  }
}
