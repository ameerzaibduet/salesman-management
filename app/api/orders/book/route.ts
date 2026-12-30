import { NextResponse } from "next/server";
import { apiUser, createPostexOrder, getPostexAccount } from "@/lib/postex";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanOrder, orderProblems, refKey } from "@/lib/orders";

export const maxDuration = 60;

const fail = (message: string, status = 400) => NextResponse.json({ status: "failed", message }, { status });

/**
 * Books one order with the signed-in user's own PostEx token. The row is saved as "booking"
 * before PostEx is called, so a double click, second tab or crash can never book it twice.
 */
export async function POST(req: Request) {
  const user = await apiUser();
  if (!user) return fail("Please sign in again.", 401);
  const body = await req.json().catch(() => null);
  if (!body?.order || typeof body.order !== "object") return fail("Invalid request");

  const order = cleanOrder(body.order);
  const problems = orderProblems(order);
  if (problems.length) return fail(problems.join("; "));

  let account;
  try {
    account = await getPostexAccount(user.id);
  } catch (e) {
    return fail(e instanceof Error ? e.message : "Could not read the PostEx account", 500);
  }
  if (!account) return fail("Add your PostEx API token first.");

  const db = createAdminClient();
  const row = {
    user_id: user.id,
    order_ref: order.orderRef,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    delivery_address: order.deliveryAddress,
    city_name: order.cityName,
    cod_amount: Number(order.codAmount),
    items: Number(order.items),
    weight: Number(order.weight),
    order_detail: order.orderDetail || null,
    source: body.source === "csv" ? "csv" : "manual",
    status: "booking",
    message: null,
    updated_at: new Date().toISOString(),
  };

  let id: string;
  const inserted = await db.from("postex_orders").insert(row).select("id").single();
  if (!inserted.error) id = inserted.data.id;
  else if (inserted.error.code === "23505") {
    // Same reference again: only an order that definitely failed may be sent again.
    const retry = await db
      .from("postex_orders")
      .update(row)
      .eq("user_id", user.id)
      .eq("ref_key", refKey(order.orderRef))
      .eq("status", "failed")
      .select("id");
    if (retry.error) return fail(retry.error.message, 500);
    if (!retry.data.length) {
      return NextResponse.json(
        { status: "duplicate", message: `Reference ${order.orderRef} is already saved in your orders.` },
        { status: 409 }
      );
    }
    id = retry.data[0].id;
  } else return fail(inserted.error.message, 500);

  const result = await createPostexOrder(account, order);
  const patch = {
    status: result.status,
    tracking_number: result.status === "booked" ? result.tracking : null,
    message: result.status === "booked" ? null : result.message,
    updated_at: new Date().toISOString(),
  };
  let { error } = await db.from("postex_orders").update(patch).eq("id", id);
  if (error) ({ error } = await db.from("postex_orders").update(patch).eq("id", id));
  if (error && result.status === "booked") {
    return NextResponse.json({
      status: "unknown",
      tracking: result.tracking,
      message: `PostEx booked this as ${result.tracking}, but saving it failed. Do not send it again; enter this tracking number in the orders list.`,
    });
  }
  return NextResponse.json(result);
}
