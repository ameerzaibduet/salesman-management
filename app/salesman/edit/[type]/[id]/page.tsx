import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/session";
import { TABLES, isTxType, one, today, type SP } from "@/lib/format";
import { productNames } from "@/lib/data";
import { TransactionForm } from "@/components/TransactionForm";
import { Flash } from "@/components/Shell";

export default async function SalesmanEditPage({
  params,
  searchParams,
}: {
  params: Promise<{ type: string; id: string }>;
  searchParams: Promise<SP>;
}) {
  const [{ type, id }, sp] = await Promise.all([params, searchParams]);
  if (!isTxType(type)) notFound();
  const { supabase, user } = await requireRole("salesman");

  const b = one(sp.back) ?? "/salesman/dashboard";
  const back = b.startsWith("/salesman/") ? b.split("?")[0] : "/salesman/dashboard";

  const { data: row } = await supabase
    .from(TABLES[type])
    .select("*")
    .eq("id", id)
    .eq("salesman_id", user.id)
    .maybeSingle();
  if (!row) notFound();
  if (row.status === "approved") {
    redirect(`${back}?error=${encodeURIComponent("Approved entries can't be edited.")}`);
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Flash sp={sp} />
      <p className="text-sm text-gray-500">
        {row.status === "rejected" && row.rejection_reason ? (
          <span className="mb-2 block rounded bg-red-50 p-2 text-red-700">Rejected: {row.rejection_reason}</span>
        ) : null}
        After you save, this entry goes to the admin for approval again.{" "}
        <Link href={back} className="text-blue-600">← Back</Link>
      </p>
      <TransactionForm
        type={type}
        back={back}
        today={today()}
        id={id}
        submitLabel="Save and send for approval"
        products={type === "payment" ? [] : await productNames(supabase)}
        defaults={{
          date: type === "payment" ? row.payment_date : row.entry_date,
          product_name: row.product_name,
          quantity: row.quantity,
          unit_price: row.unit_price,
          amount: row.amount,
          payment_method: row.payment_method,
          reference: row.reference,
          note: row.note,
        }}
      />
    </div>
  );
}
