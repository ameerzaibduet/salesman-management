import { requireRole } from "@/lib/session";
import { today, type SP } from "@/lib/format";
import { PARCEL_TYPES, priceOn, type Price, type Product } from "@/lib/pieces";
import { Flash } from "@/components/Shell";
import { addProduct, saveProductPrice, toggleProduct } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const [{ data }, saved] = await Promise.all([
    supabase.from("products").select("*").order("name"),
    supabase.from("product_prices").select("product_id, price, effective_from"),
  ]);
  const products = (data ?? []) as (Product & { is_active: boolean })[];
  const prices = (saved.data ?? []) as Price[];
  const t = today();

  return (
    <>
      <Flash sp={sp} />
      {saved.error && (
        <p role="alert" className="notice notice-error">
          Selling prices are not ready. Run supabase/product_prices.sql in the Supabase SQL Editor. ({saved.error.message})
        </p>
      )}
      <p className="text-sm text-stone-600">
        The selling price counts the pieces in a booked parcel: COD up to 1× the price is 1 piece, up to 2× is 2 pieces, and so on.
        If customers pay delivery in the COD, include it in the price. Only you can see these prices. Salesmen still type their own price on each entry.
      </p>
      <form action={addProduct} className="flex gap-2 panel p-4">
        <input name="name" required placeholder="Product name" className="min-w-0 flex-1 rounded-lg border p-2" />
        <SubmitButton className="btn btn-primary">Add</SubmitButton>
      </form>
      <section className="panel divide-y">
        {products.map((p) => (
          <div key={p.id} className="space-y-3 p-4">
            <div className="flex items-center justify-between gap-3">
              <span className={`font-semibold ${p.is_active ? "" : "text-stone-600 line-through"}`}>{p.name}</span>
              <form action={toggleProduct}>
                <input type="hidden" name="id" value={p.id} />
                <input type="hidden" name="active" value={String(!p.is_active)} />
                <SubmitButton className="btn btn-sm btn-outline">{p.is_active ? "Hide" : "Show"}</SubmitButton>
              </form>
            </div>
            {!saved.error && (
              <form action={saveProductPrice} className="grid grid-cols-2 items-end gap-3 text-sm md:grid-cols-[1fr_9rem_11rem_auto]">
                <input type="hidden" name="id" value={p.id} />
                <label className="col-span-2 md:col-span-1">
                  Matches parcels of
                  <select name="parcel_type" defaultValue={p.parcel_type ?? ""} className="field">
                    <option value="">Not matched</option>
                    {Object.entries(PARCEL_TYPES).map(([k, label]) => <option key={k} value={k}>{label}</option>)}
                  </select>
                </label>
                <label>
                  Selling price (Rs.)
                  <input type="number" name="price" min="0.01" step="0.01" defaultValue={priceOn(prices, p.id, t) ?? ""} className="field" />
                </label>
                <label>
                  Price from
                  <input type="date" name="effective_from" required defaultValue={t} className="field" />
                </label>
                <SubmitButton className="btn btn-primary col-span-2 md:col-span-1">Save</SubmitButton>
              </form>
            )}
          </div>
        ))}
      </section>
    </>
  );
}
