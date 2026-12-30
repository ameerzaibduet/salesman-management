import { requireRole } from "@/lib/session";
import type { SP } from "@/lib/format";
import { createAdminClient } from "@/lib/supabase/admin";
import { Flash } from "@/components/Shell";
import { SetupError } from "@/components/orders/BookingPage";
import { PostexAccountForm, type AccountInfo } from "@/components/orders/PostexAccountForm";

export default async function AccountsPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const [{ data: users }, { data: accounts, error }] = await Promise.all([
    supabase.from("profiles").select("id, full_name, role").eq("is_active", true).order("full_name"),
    // Never select the token itself here.
    createAdminClient().from("postex_accounts").select("user_id, token_last4, pickup_address_code"),
  ]);
  if (error) return <SetupError message={error.message} />;
  const byUser = new Map((accounts ?? []).map((a) => [a.user_id as string, a as AccountInfo]));

  return (
    <>
      <Flash sp={sp} />
      <section className="overflow-x-auto rounded-xl border bg-white">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-left text-gray-500">
            <tr><th className="p-2">User</th><th className="p-2">PostEx</th><th className="p-2">Token</th></tr>
          </thead>
          <tbody>
            {(users ?? []).map((u) => {
              const account = byUser.get(u.id) ?? null;
              return (
                <tr key={u.id} className="border-t align-top">
                  <td className="p-2 font-medium">
                    {u.full_name}
                    <div className="text-xs font-normal capitalize text-gray-400">{u.role}</div>
                  </td>
                  <td className="p-2">
                    <span className={`rounded-full px-2 py-0.5 text-xs ${account ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>
                      {account ? "Connected" : "No token"}
                    </span>
                  </td>
                  <td className="p-2"><PostexAccountForm account={account} back="/admin/orders/accounts" userId={u.id} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </>
  );
}
