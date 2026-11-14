"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";

function safeBack(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return /^\/admin\/(dues|accounts\/[0-9a-f-]{36})$/.test(s) ? s : "/admin/dues";
}

export async function setOpeningBalance(formData: FormData) {
  const { supabase, user } = await requireRole("admin");
  const back = safeBack(formData.get("back"));
  const go = (key: "ok" | "error", msg: string): never =>
    redirect(`${back}?${key}=${encodeURIComponent(msg)}`);

  const salesman_id = String(formData.get("salesman_id") || "");
  const amount = Number(formData.get("amount"));
  if (!salesman_id) go("error", "Salesman missing.");
  if (!Number.isFinite(amount) || Math.abs(amount) >= 1e12) go("error", "Enter a valid amount.");

  const { error } = await supabase.from("opening_balances").upsert(
    { salesman_id, amount, updated_by: user.id, updated_at: new Date().toISOString() },
    { onConflict: "salesman_id" }
  );
  revalidatePath("/", "layout");
  go(error ? "error" : "ok", error ? error.message : "Previous dues saved.");
}
