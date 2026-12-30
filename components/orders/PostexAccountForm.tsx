import { removePostexAccount, savePostexAccount } from "@/app/actions/orders";
import { SubmitButton } from "@/components/SubmitButton";

export type AccountInfo = { token_last4: string; pickup_address_code: string } | null;

/** Connect or replace a PostEx token. The saved token itself is never sent to the browser. */
export function PostexAccountForm({ account, back, userId }: { account: AccountInfo; back: string; userId?: string }) {
  const owner = (
    <>
      <input type="hidden" name="back" value={back} />
      {userId && <input type="hidden" name="user_id" value={userId} />}
    </>
  );
  return (
    <div className="flex flex-wrap items-end gap-2 text-sm">
      <form action={savePostexAccount} className="flex flex-wrap items-end gap-2">
        {owner}
        <label>
          {account ? "New API token" : "API token"}
          <input
            type="password"
            name="token"
            required={!account}
            autoComplete="new-password"
            placeholder={account ? `Saved, ends in ${account.token_last4}` : "Paste PostEx API token"}
            className="block w-64 max-w-full rounded-lg border p-2"
          />
        </label>
        <label>
          Pickup address code
          <input
            name="pickup_address_code"
            defaultValue={account?.pickup_address_code ?? "001"}
            className="block w-36 rounded-lg border p-2"
          />
        </label>
        <SubmitButton className="rounded-lg bg-black px-4 py-2 text-white">{account ? "Update" : "Connect"}</SubmitButton>
      </form>
      {account && (
        <form action={removePostexAccount}>
          {owner}
          <SubmitButton className="rounded-lg border px-3 py-2 text-red-600" confirmText="Remove this PostEx token? Orders cannot be booked until a new one is added.">
            Remove
          </SubmitButton>
        </form>
      )}
    </div>
  );
}
