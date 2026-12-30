"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchCities, getPostexAccount } from "@/lib/postex";

const PAGES = ["/salesman/orders", "/labour/orders", "/admin/orders", "/admin/orders/book", "/admin/orders/accounts"];

function finish(formData: FormData, key: "ok" | "error", msg: string): never {
  const back = String(formData.get("back") || "");
  revalidatePath("/", "layout");
  redirect(`${PAGES.includes(back) ? back : "/"}?${key}=${encodeURIComponent(msg)}`);
}

/** Users manage their own PostEx account; the admin can manage anyone's. */
async function accountOwner(formData: FormData) {
  const { user, profile } = await requireUser();
  const target = String(formData.get("user_id") || "") || user.id;
  if (target !== user.id && profile.role !== "admin") finish(formData, "error", "Not allowed");
  return { target, actor: user.id };
}

export async function savePostexAccount(formData: FormData) {
  const { target, actor } = await accountOwner(formData);
  const token = String(formData.get("token") || "").trim();
  const pickup = String(formData.get("pickup_address_code") || "").trim() || "001";
  if (!/^[\w-]{1,20}$/.test(pickup)) finish(formData, "error", "Pickup address code is not valid.");

  let problem = "";
  try {
    if (token) {
      if (!/^[\x21-\x7e]{10,500}$/.test(token)) throw new Error("This does not look like a PostEx API token.");
      await fetchCities(token); // rejects a wrong token before it is saved
    } else if (!(await getPostexAccount(target))) throw new Error("Enter the PostEx API token.");

    const common = { pickup_address_code: pickup, updated_by: actor, updated_at: new Date().toISOString() };
    const table = createAdminClient().from("postex_accounts");
    const { error } = token
      ? await table.upsert({ user_id: target, token, token_last4: token.slice(-4), ...common })
      : await table.update(common).eq("user_id", target);
    if (error) throw new Error(error.message);
  } catch (e) {
    problem = e instanceof Error ? e.message : "Could not save the token.";
  }
  if (problem) finish(formData, "error", problem);
  finish(formData, "ok", token ? "PostEx account connected." : "Pickup address code saved.");
}

export async function removePostexAccount(formData: FormData) {
  const { target } = await accountOwner(formData);
  const { error } = await createAdminClient().from("postex_accounts").delete().eq("user_id", target);
  finish(formData, error ? "error" : "ok", error ? error.message : "PostEx token removed.");
}

/** Settles an order PostEx never clearly answered: a tracking number means booked, otherwise not booked. */
export async function resolveOrder(formData: FormData) {
  const { user, profile } = await requireUser();
  const tracking = String(formData.get("tracking") || "").trim();
  const booked = formData.get("decision") === "booked";
  if (booked && !/^[\w-]{5,40}$/.test(tracking)) finish(formData, "error", "Enter the tracking number from PostEx.");

  // "booking" is only stuck if it is older than any request that could still be running.
  const stuck = new Date(Date.now() - 2 * 60 * 1000).toISOString();
  let q = createAdminClient()
    .from("postex_orders")
    .update({
      status: booked ? "booked" : "failed",
      tracking_number: booked ? tracking : null,
      message: booked ? "Tracking number entered by hand." : "Checked by hand: not booked.",
      updated_at: new Date().toISOString(),
    })
    .eq("id", String(formData.get("id") || ""))
    .in("status", ["unknown", "booking"])
    .or(`status.eq.unknown,updated_at.lt.${stuck}`);
  if (profile.role !== "admin") q = q.eq("user_id", user.id);
  const { data, error } = await q.select("id");
  if (error) finish(formData, "error", error.message);
  if (!data?.length) finish(formData, "error", "This order is still being booked or was already settled.");
  finish(formData, "ok", booked ? "Order marked as booked." : "Marked as not booked. It can be sent again.");
}
