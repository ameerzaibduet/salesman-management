"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { today } from "@/lib/format";
import { isParcelType, priceOn, type Price } from "@/lib/pieces";

const PAGE = "/admin/products";
const done = (key: "ok" | "error", msg: string): never => {
  revalidatePath("/admin", "layout");
  redirect(`${PAGE}?${key}=${encodeURIComponent(msg)}`);
};

export async function addProduct(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const name = String(formData.get("name") || "").trim();
  if (!name) done("error", "Name required");
  const { error } = await supabase.from("products").insert({ name });
  done(error ? "error" : "ok", error ? error.message : "Added. Now set its selling price.");
}

/** Saves what the product is matched with and its price from a given day on. Older days keep the old price. */
export async function saveProductPrice(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const id = String(formData.get("id") || "");
  const type = String(formData.get("parcel_type") || "");
  const priceText = String(formData.get("price") || "").trim();
  const from = String(formData.get("effective_from") || today());
  const price = Number(priceText);
  if (!id || (type && !isParcelType(type))) done("error", "Invalid product");
  if (priceText && !(Number.isFinite(price) && price > 0)) done("error", "Selling price must be more than 0");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(from)) done("error", "Choose a valid date");

  const { error } = await supabase.from("products").update({ parcel_type: type || null }).eq("id", id);
  if (error) done("error", error.code === "23505" ? "Another product already uses this parcel type." : error.message);

  if (priceText) {
    const old = await supabase.from("product_prices").select("product_id, price, effective_from").eq("product_id", id);
    if (old.error) done("error", old.error.message);
    const prices = (old.data ?? []) as Price[];
    if (!prices.length || priceOn(prices, prices[0].product_id, from) !== price) {
      const res = await supabase
        .from("product_prices")
        .upsert({ product_id: id, price, effective_from: from }, { onConflict: "product_id,effective_from" });
      if (res.error) done("error", res.error.message);
    }
  }
  done("ok", "Saved.");
}

export async function toggleProduct(formData: FormData) {
  const { supabase } = await requireRole("admin");
  await supabase
    .from("products")
    .update({ is_active: String(formData.get("active")) === "true" })
    .eq("id", String(formData.get("id")));
  revalidatePath(PAGE);
  redirect(PAGE);
}
