import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { OrderInput } from "@/lib/orders";

const BASE = "https://api.postex.pk/services/integration/api/order";

/** For API routes: the signed-in, active user, or null (no redirect, unlike requireUser). */
export async function apiUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("is_active").eq("id", user.id).single();
  return data?.is_active ? user : null;
}

export type PostexAccount = { token: string; token_last4: string; pickup_address_code: string };

export async function getPostexAccount(userId: string): Promise<PostexAccount | null> {
  const { data, error } = await createAdminClient()
    .from("postex_accounts")
    .select("token, token_last4, pickup_address_code")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return data;
}

/** Delivery cities. Also how a token is tested: PostEx answers this only for a valid one. */
export async function fetchCities(token: string): Promise<string[]> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/v2/get-operational-city`, {
      headers: { token },
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new Error("PostEx is not responding. Try again in a moment.");
  }
  const data = await res.json().catch(() => null);
  const list: { isDeliveryCity?: boolean; operationalCityName?: string }[] = Array.isArray(data?.dist) ? data.dist : [];
  const cities = list
    .filter((c) => c.isDeliveryCity === true)
    .map((c) => String(c.operationalCityName ?? "").trim())
    .filter(Boolean);
  if (!res.ok || !cities.length) throw new Error("PostEx did not accept this API token. Check the token and try again.");
  return [...new Set<string>(cities)].sort();
}

export type BookingResult =
  | { status: "booked"; tracking: string }
  | { status: "failed" | "unknown"; message: string };

const UNCLEAR = "PostEx gave no clear answer, so this order may already be booked. Check the PostEx portal before sending it again.";

export async function createPostexOrder(account: PostexAccount, o: OrderInput): Promise<BookingResult> {
  let res: Response;
  try {
    res = await fetch(`${BASE}/v3/create-order`, {
      method: "POST",
      headers: { "Content-Type": "application/json", token: account.token },
      body: JSON.stringify({
        orderRefNumber: o.orderRef,
        invoicePayment: o.codAmount,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        deliveryAddress: o.deliveryAddress,
        cityName: o.cityName,
        items: Number(o.items),
        weight: Number(o.weight),
        orderType: "Normal",
        pickupAddressCode: account.pickup_address_code,
        transactionNotes: "Allowed To Open",
        orderDetail: o.orderDetail || `${o.items} item(s)`,
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(40000),
    });
  } catch (e) {
    const code = (e as { cause?: { code?: string } })?.cause?.code ?? "";
    // These mean we never connected, so nothing was sent.
    if (["ENOTFOUND", "ECONNREFUSED", "EAI_AGAIN", "UND_ERR_CONNECT_TIMEOUT"].includes(code)) {
      return { status: "failed", message: "Could not connect to PostEx. The order was not sent." };
    }
    return { status: "unknown", message: UNCLEAR };
  }

  const data = await res.json().catch(() => null);
  const tracking = data?.dist?.trackingNumber;
  if (res.ok && String(data?.statusCode) === "200" && tracking) return { status: "booked", tracking: String(tracking) };

  const message = typeof data?.statusMessage === "string" ? data.statusMessage : "";
  const rejected = res.ok
    ? data?.statusCode != null && String(data.statusCode) !== "200"
    : res.status < 500 || !!message;
  return rejected
    ? { status: "failed", message: message || `PostEx rejected the order (${res.status}).` }
    : { status: "unknown", message: UNCLEAR };
}
