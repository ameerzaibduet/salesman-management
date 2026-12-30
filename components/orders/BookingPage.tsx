import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveRange, type SP } from "@/lib/format";
import { getPostexAccount } from "@/lib/postex";
import { Flash } from "@/components/Shell";
import { RangeFilter } from "@/components/RangeFilter";
import { BookingPanel } from "@/components/orders/BookingPanel";
import { OrdersTable } from "@/components/orders/OrdersTable";
import { PostexAccountForm } from "@/components/orders/PostexAccountForm";

export function SetupError({ message }: { message: string }) {
  return (
    <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">
      Order booking is not set up yet. Run supabase/postex_orders.sql in the Supabase SQL Editor. ({message})
    </p>
  );
}

/** The whole booking screen for the signed-in user: token, CSV/manual booking and their own orders. */
export async function BookingPage({
  supabase,
  userId,
  path,
  sp,
}: {
  supabase: SupabaseClient;
  userId: string;
  path: string;
  sp: SP;
}) {
  const range = resolveRange({ from: "2000-01-01", to: "2999-12-31", ...sp });
  let account;
  try {
    account = await getPostexAccount(userId);
  } catch (e) {
    return <SetupError message={e instanceof Error ? e.message : "database error"} />;
  }
  const info = account && { token_last4: account.token_last4, pickup_address_code: account.pickup_address_code };

  return (
    <>
      <Flash sp={sp} />
      {info ? (
        <>
          <details className="rounded-xl border bg-white p-4">
            <summary className="cursor-pointer text-sm">
              <span className="font-semibold">PostEx account</span>{" "}
              <span className="text-green-700">Connected (token ends in {info.token_last4})</span>
            </summary>
            <div className="mt-3"><PostexAccountForm account={info} back={path} /></div>
          </details>
          <BookingPanel />
        </>
      ) : (
        <section className="space-y-3 rounded-xl border bg-white p-4">
          <h2 className="font-semibold">Connect your PostEx account</h2>
          <p className="text-sm text-gray-500">
            Paste the API token from your PostEx merchant portal. All your orders will be booked in that account.
          </p>
          <PostexAccountForm account={null} back={path} />
        </section>
      )}
      <RangeFilter path={path} from={range.from} to={range.to} />
      <OrdersTable supabase={supabase} userId={userId} path={path} sp={sp} range={range} />
    </>
  );
}
