import { SubmitButton } from "@/components/SubmitButton";
import { setOpeningBalance } from "@/app/admin/dues/actions";

/** Admin-only: enter or change a salesman's previous dues. Positive = he owes you, negative = advance. */
export function OpeningBalanceForm({
  salesmanId,
  amount,
  back,
  compact = false,
}: {
  salesmanId: string;
  amount: number;
  back: string;
  compact?: boolean;
}) {
  return (
    <form action={setOpeningBalance} className="flex items-center gap-2">
      <input type="hidden" name="salesman_id" value={salesmanId} />
      <input type="hidden" name="back" value={back} />
      <input
        name="amount"
        type="number"
        step="0.01"
        required
        defaultValue={amount}
        aria-label="Previous dues"
        className={`rounded border p-1.5 text-right ${compact ? "w-32" : "w-44"}`}
      />
      <SubmitButton className="rounded border px-3 py-1.5 hover:bg-gray-50">Save</SubmitButton>
    </form>
  );
}
