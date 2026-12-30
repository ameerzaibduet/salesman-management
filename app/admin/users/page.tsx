import Link from "next/link";
import { requireRole } from "@/lib/session";
import type { SP } from "@/lib/format";
import { Flash } from "@/components/Shell";
import { createSalesman, resetPassword, setActive } from "./actions";
import { SubmitButton } from "@/components/SubmitButton";

export default async function UsersPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const { supabase } = await requireRole("admin");
  const { data } = await supabase.from("profiles").select("*").order("created_at", { ascending: false });
  const users = (data ?? []) as any[];
  const input = "field";

  return (
    <>
      <Flash sp={sp} />
      <form action={createSalesman} className="grid gap-3 panel p-4 sm:grid-cols-2">
        <h3 className="panel-title sm:col-span-2">Create salesman account</h3>
        <label className="text-sm">Full name<input name="full_name" required className={input} /></label>
        <label className="text-sm">Username<input name="username" className={input} /></label>
        <label className="text-sm">Email (used to log in)<input name="email" type="email" required className={input} /></label>
        <label className="text-sm">Phone<input name="phone" className={input} /></label>
        <label className="text-sm">Password (min 10 chars)<input name="password" type="text" minLength={10} required className={input} /></label>
        <label className="text-sm">Address<input name="address" className={input} /></label>
        <div className="sm:col-span-2">
          <SubmitButton className="btn btn-primary">Create account</SubmitButton>
        </div>
      </form>

      <section className="overflow-x-auto panel">
        <table className="stack w-full text-sm">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-2.5">Name</th><th className="px-3 py-2.5">Email</th><th className="px-3 py-2.5">Phone</th>
              <th className="px-3 py-2.5">Role</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id} className="border-t align-top">
                <td data-full className="px-3 py-2.5">
                  {u.role === "salesman" ? (
                    <Link href={`/admin/accounts/${u.id}`} className="link">{u.full_name}</Link>
                  ) : u.full_name}
                  {u.username && <div className="text-xs text-stone-600">@{u.username}</div>}
                </td>
                <td data-full data-label="Email" className="px-3 py-2.5">{u.email}</td>
                <td data-label="Phone" className="px-3 py-2.5">{u.phone}</td>
                <td data-label="Role" className="px-3 py-2.5 capitalize">{u.role}</td>
                <td data-label="Status" className="px-3 py-2.5">{u.is_active ? "Active" : "Disabled"}</td>
                <td data-full className="space-y-2 px-3 py-2.5">
                  <form action={setActive}>
                    <input type="hidden" name="id" value={u.id} />
                    <input type="hidden" name="active" value={String(!u.is_active)} />
                    <SubmitButton className="btn btn-sm btn-outline">{u.is_active ? "Disable" : "Enable"}</SubmitButton>
                  </form>
                  <form action={resetPassword} className="flex gap-1">
                    <input type="hidden" name="id" value={u.id} />
                    <input name="password" type="text" minLength={10} required placeholder="New password" className="w-36 rounded-lg border px-2 py-1.5" />
                    <SubmitButton className="btn btn-sm btn-outline">Reset</SubmitButton>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </>
  );
}
