import { requireRole } from "@/lib/session";

export default async function AuditPage() {
  const { supabase } = await requireRole("admin");
  const { data } = await supabase
    .from("audit_logs")
    .select("*, actor:profiles!actor_id(full_name)")
    .order("created_at", { ascending: false })
    .limit(100);
  return (
    <section className="overflow-x-auto panel">
      <h3 className="panel-head">Admin activity (latest 100)</h3>
      <table className="stack w-full text-sm">
        <thead className="table-head">
          <tr><th className="px-3 py-2.5">When</th><th className="px-3 py-2.5">Admin</th><th className="px-3 py-2.5">Action</th><th className="px-3 py-2.5">Table</th><th className="px-3 py-2.5">Details</th></tr>
        </thead>
        <tbody>
          {(data ?? []).map((l: any) => (
            <tr key={l.id} className="border-t align-top">
              <td data-full className="px-3 py-2.5 whitespace-nowrap">{new Date(l.created_at).toLocaleString("en-GB", { timeZone: "Asia/Karachi" })}</td>
              <td data-label="Admin" className="px-3 py-2.5">{l.actor?.full_name}</td>
              <td data-label="Action" className="px-3 py-2.5">{l.action}</td>
              <td data-label="Table" className="px-3 py-2.5">{l.table_name}</td>
              <td data-full data-label="Details" className="px-3 py-2.5 text-xs text-stone-600">
                <details>
                  <summary className="cursor-pointer">view</summary>
                  <pre className="max-w-md overflow-auto whitespace-pre-wrap">{JSON.stringify({ old: l.old_data, new: l.new_data }, null, 1)}</pre>
                </details>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
