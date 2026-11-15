"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/session";
import { createAdminClient } from "@/lib/supabase/admin";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const PARTNERS = ["khan_zaib", "hafeez"];

function safeBack(v: FormDataEntryValue | null) {
  const s = String(v ?? "");
  return /^\/admin\/rain-suits(\/[A-Za-z0-9-]+)*$/.test(s) ? s : "/admin/rain-suits";
}
function go(back: string, key: "ok" | "error", msg: string): never {
  revalidatePath("/", "layout");
  redirect(`${back}?${key}=${encodeURIComponent(msg)}`);
}
const num = (v: FormDataEntryValue | null) => Number(v);
const text = (v: FormDataEntryValue | null) => String(v ?? "").trim();

/* ---------- settings ---------- */
export async function setCost(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = safeBack(formData.get("back"));
  const effective_from = text(formData.get("effective_from"));
  const cost = num(formData.get("cost"));
  if (!ISO.test(effective_from) || !(cost >= 0)) go(back, "error", "Enter a valid date and cost.");
  const { error } = await supabase
    .from("rain_suit_costs")
    .upsert({ effective_from, cost }, { onConflict: "effective_from" });
  go(back, error ? "error" : "ok", error ? error.message : "Cost saved. Older entries keep their old cost.");
}

export async function setDeduction(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = safeBack(formData.get("back"));
  const v = num(formData.get("deduction"));
  if (!(v >= 0)) go(back, "error", "Enter a valid amount.");
  const { error } = await supabase.from("rain_suit_settings").upsert({ id: true, deduction_per_piece: v });
  go(back, error ? "error" : "ok", error ? error.message : "Saved.");
}

/* ---------- partner profit taken ---------- */
export async function addProfitTaken(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = safeBack(formData.get("back"));
  const partner = text(formData.get("partner"));
  const amount = num(formData.get("amount"));
  const entry_date = text(formData.get("entry_date"));
  if (!PARTNERS.includes(partner) || !(amount > 0) || !ISO.test(entry_date)) go(back, "error", "Enter a partner, date and amount.");
  const { error } = await supabase
    .from("rain_suit_ledger")
    .insert({ kind: "profit_taken", partner, amount, entry_date, note: text(formData.get("note")) || null });
  go(back, error ? "error" : "ok", error ? error.message : "Saved.");
}

/* ---------- generic delete ---------- */
function deleter(table: string) {
  return async (formData: FormData) => {
    const { supabase } = await requireRole("admin");
    const back = safeBack(formData.get("back"));
    const { error } = await supabase.from(table).delete().eq("id", text(formData.get("id")));
    go(back, error ? "error" : "ok", error ? error.message : "Deleted.");
  };
}
export const deleteProfitTaken = async (f: FormData) => deleter("rain_suit_ledger")(f);
export const deleteCheque = async (f: FormData) => deleter("rain_suit_cheques")(f);
export const deleteExpense = async (f: FormData) => deleter("rain_suit_expenses")(f);
export const deleteInvestment = async (f: FormData) => deleter("rain_suit_investments")(f);
export const deleteLabourWork = async (f: FormData) => deleter("labour_work")(f);
export const deleteLabourPayment = async (f: FormData) => deleter("labour_payments")(f);

/* ---------- cheques ---------- */
export async function addCheque(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = "/admin/rain-suits/cheques";
  const cheque_date = text(formData.get("cheque_date"));
  const amount = num(formData.get("amount"));
  const pieces = num(formData.get("pieces"));
  const cost_per_piece = num(formData.get("cost_per_piece"));
  if (!ISO.test(cheque_date) || !(amount > 0)) go(back, "error", "Enter a date and the cheque amount.");
  if (!(pieces >= 0) || !(cost_per_piece >= 0)) go(back, "error", "Pieces and cost must be zero or more.");
  const { error } = await supabase.from("rain_suit_cheques").insert({
    cheque_date, amount, pieces, cost_per_piece,
    courier: text(formData.get("courier")) || null,
    reference: text(formData.get("reference")) || null,
    note: text(formData.get("note")) || null,
  });
  go(back, error ? "error" : "ok", error ? error.message : "Cheque saved.");
}

/* ---------- expenses ---------- */
export async function addExpense(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = "/admin/rain-suits/expenses";
  const category = text(formData.get("category"));
  const amount = num(formData.get("amount"));
  const expense_date = text(formData.get("expense_date"));
  const reason = text(formData.get("reason"));
  if (!["other", "material", "ads"].includes(category)) go(back, "error", "Choose a type.");
  if (!ISO.test(expense_date) || !(amount > 0)) go(back, "error", "Enter a date and amount.");
  if (category !== "ads" && !reason) go(back, "error", "Write a reason for this expense.");
  const { error } = await supabase
    .from("rain_suit_expenses")
    .insert({ expense_date, category, amount, reason: reason || null });
  go(back, error ? "error" : "ok", error ? error.message : "Expense saved.");
}

/* ---------- investment ---------- */
export async function addInvestment(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = "/admin/rain-suits/investments";
  const invest_date = text(formData.get("invest_date"));
  const amount = num(formData.get("amount"));
  const partner = text(formData.get("partner")) || null;
  if (!ISO.test(invest_date) || !(amount > 0)) go(back, "error", "Enter a date and amount.");
  if (partner && !PARTNERS.includes(partner)) go(back, "error", "Invalid partner.");
  const { error } = await supabase
    .from("rain_suit_investments")
    .insert({ invest_date, amount, partner, note: text(formData.get("note")) || null });
  go(back, error ? "error" : "ok", error ? error.message : "Investment saved.");
}

/* ---------- labour ---------- */
export async function createLabour(formData: FormData) {
  await requireRole("admin");
  const back = "/admin/rain-suits/labour";
  const email = text(formData.get("email"));
  const password = String(formData.get("password") || "");
  const full_name = text(formData.get("full_name"));
  if (!email || !full_name || password.length < 10) {
    go(back, "error", "Name, email and a password of at least 10 characters are required.");
  }
  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name, phone: text(formData.get("phone")) },
  });
  if (error || !data.user) go(back, "error", error?.message ?? "Could not create the account.");
  const { error: roleErr } = await admin.from("profiles").update({ role: "labour" }).eq("id", data!.user.id);
  go(back, roleErr ? "error" : "ok", roleErr ? roleErr.message : "Labour account created.");
}

export async function addLabourWork(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = safeBack(formData.get("back")) === "/admin/rain-suits" ? "/admin/rain-suits/labour" : safeBack(formData.get("back"));
  const labour_id = text(formData.get("labour_id"));
  const work_date = text(formData.get("work_date"));
  const pieces = num(formData.get("pieces"));
  const rate = num(formData.get("rate"));
  if (!labour_id || !ISO.test(work_date) || !(pieces > 0) || !(rate >= 0)) go(back, "error", "Choose a labour, date, pieces and rate.");
  const { error } = await supabase
    .from("labour_work")
    .insert({ labour_id, work_date, pieces, rate, note: text(formData.get("note")) || null });
  go(back, error ? "error" : "ok", error ? error.message : "Work entry saved.");
}

export async function addLabourPayment(formData: FormData) {
  const { supabase } = await requireRole("admin");
  const back = safeBack(formData.get("back")) === "/admin/rain-suits" ? "/admin/rain-suits/labour" : safeBack(formData.get("back"));
  const labour_id = text(formData.get("labour_id"));
  const pay_date = text(formData.get("pay_date"));
  const amount = num(formData.get("amount"));
  if (!labour_id || !ISO.test(pay_date) || !(amount > 0)) go(back, "error", "Choose a labour, date and amount.");
  const { error } = await supabase
    .from("labour_payments")
    .insert({ labour_id, pay_date, amount, note: text(formData.get("note")) || null });
  go(back, error ? "error" : "ok", error ? error.message : "Payment saved.");
}
