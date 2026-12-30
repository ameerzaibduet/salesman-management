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
        className={`rounded-lg border px-2 py-1.5 text-right ${compact ? "w-32" : "w-44"}`}
      />
      <SubmitButton className="btn btn-sm btn-outline">Save</SubmitButton>
    </form>
  );
}
