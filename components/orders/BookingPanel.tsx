"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileUp, Pencil, RefreshCw, SearchCheck, Truck } from "lucide-react";
import { Spinner } from "@/components/SubmitButton";
import {
  CSV_TEMPLATE,
  EMPTY_ORDER,
  cleanOrder,
  orderProblems,
  readOrdersCsv,
  refKey,
  resultsCsv,
  type OrderInput,
} from "@/lib/orders";

type State = "new" | "ready" | "invalid" | "duplicate" | "booking" | "booked" | "failed" | "review";
type Row = { line: number; order: OrderInput; state: State; message: string; tracking?: string };
type Task = "check" | "book" | "retry" | "save" | "savebook" | "manual" | `status-${number}`;

const STATE_LABEL: Record<State, string> = {
  new: "Not checked",
  ready: "Ready",
  invalid: "Fix needed",
  duplicate: "Duplicate",
  booking: "Booking",
  booked: "Booked",
  failed: "Failed",
  review: "Check PostEx",
};
const STATE_CLASS: Record<State, string> = {
  new: "bg-gray-100 text-gray-700",
  ready: "bg-blue-100 text-blue-800",
  booking: "bg-violet-100 text-violet-800",
  booked: "bg-green-100 text-green-700",
  duplicate: "bg-yellow-100 text-yellow-800",
  invalid: "bg-red-100 text-red-700",
  failed: "bg-red-100 text-red-700",
  review: "bg-red-100 text-red-700",
};

const btn =
  "inline-flex items-center justify-center gap-1.5 rounded-lg px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50";
const REVIEW = "No clear answer came back, so this order may already be booked. Check your orders list and the PostEx portal.";

// Booked rows, and rows that may be booked, must never be edited or sent again.
const locked = (r: Row) => r.state === "booked" || r.state === "booking" || r.state === "review";
const errorText = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

/** Flags rows that repeat a reference, and releases rows that no longer do. */
function markRepeats(rows: Row[]): Row[] {
  const seen = new Set(rows.filter(locked).map((r) => refKey(r.order.orderRef)));
  return rows.map((r) => {
    if (locked(r)) return r;
    const key = refKey(r.order.orderRef);
    const repeated = !!key && seen.has(key);
    if (key) seen.add(key);
    if (repeated && r.state !== "invalid")
      return { ...r, state: "duplicate", message: "Another row in this CSV has the same reference." };
    if (!repeated && r.state === "duplicate" && r.message.startsWith("Another row"))
      return { ...r, state: "new", message: "" };
    return r;
  });
}

function validated(line: number, raw: OrderInput): Row {
  const order = cleanOrder(raw);
  const problems = orderProblems(order);
  return { line, order, state: problems.length ? "invalid" : "new", message: problems.join("; ") };
}

async function getJson(url: string, body?: unknown) {
  const res = await fetch(
    url,
    body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : { cache: "no-store" }
  );
  if (res.redirected) throw new Error("Your session has ended. Sign in again.");
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}

type Saved = { ref_key: string; status: string; tracking_number: string | null };
async function findSaved(rows: Row[]) {
  const { existing } = await getJson("/api/orders/check", { references: rows.map((r) => r.order.orderRef) });
  return new Map((existing as Saved[]).map((e) => [e.ref_key, e]));
}

async function sendOrder(row: Row, source: "csv" | "manual"): Promise<Row> {
  try {
    const res = await fetch("/api/orders/book", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ order: row.order, source }),
    });
    if (res.redirected) return { ...row, state: "failed", message: "Your session has ended. Sign in again." };
    const r = await res.json();
    if (r.status === "booked") return { ...row, state: "booked", tracking: r.tracking, message: "" };
    if (r.status === "failed") return { ...row, state: "failed", message: r.message };
    if (r.status === "duplicate") return { ...row, state: "duplicate", message: r.message };
    return { ...row, state: "review", tracking: r.tracking, message: r.message || REVIEW };
  } catch {
    return { ...row, state: "review", message: REVIEW };
  }
}

function download(name: string, text: string) {
  // The BOM lets Excel read Urdu text correctly.
  const url = URL.createObjectURL(new Blob(["\uFEFF" + text], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

function OrderFields({
  order,
  onChange,
  disabled,
  autoRef,
}: {
  order: OrderInput;
  onChange: (o: OrderInput) => void;
  disabled: boolean;
  autoRef?: boolean;
}) {
  const field = (key: keyof OrderInput, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, wide = false) => (
    <label className={`text-sm ${wide ? "sm:col-span-2" : ""}`}>
      {label}
      <input
        {...props}
        name={key}
        value={order[key]}
        disabled={disabled}
        onChange={(e) => onChange({ ...order, [key]: e.target.value })}
        className="w-full rounded-lg border bg-white p-2 disabled:opacity-60"
      />
    </label>
  );
  return (
    <>
      {field("customerName", "Customer name", { required: true })}
      {field("customerPhone", "Customer phone", { required: true, type: "tel", placeholder: "03001234567" })}
      {field("deliveryAddress", "Delivery address", { required: true }, true)}
      {field("cityName", "City", { required: true, list: "postex-cities", autoComplete: "off", placeholder: "Type to search" })}
      {field("codAmount", "COD amount (Rs.)", { required: true, inputMode: "decimal" })}
      {field("items", "Items", { inputMode: "numeric" })}
      {field("weight", "Weight (kg)", { inputMode: "decimal" })}
      {field("orderDetail", "Order detail (optional)")}
      {field("orderRef", autoRef ? "Reference (optional)" : "Order reference", {
        required: !autoRef,
        placeholder: autoRef ? "Made automatically if empty" : undefined,
      })}
    </>
  );
}

export function BookingPanel() {
  const router = useRouter();
  const [mode, setMode] = useState<"csv" | "manual">("csv");
  const [rows, setRows] = useState<Row[]>([]);
  const [cities, setCities] = useState<string[]>([]);
  const [task, setTask] = useState<Task | null>(null);
  const [progress, setProgress] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [draft, setDraft] = useState<Row | null>(null);
  const [manual, setManual] = useState<OrderInput>(EMPTY_ORDER);
  const dialog = useRef<HTMLDialogElement>(null);
  const busy = task !== null;
  const booking = task === "book" || task === "retry" || task === "savebook" || task === "manual";

  useEffect(() => {
    // City suggestions only; a failure here is reported when orders are checked.
    getJson("/api/orders/cities").then((d) => setCities(d.cities), () => {});
  }, []);

  useEffect(() => {
    if (draft) dialog.current?.showModal();
    else dialog.current?.close();
  }, [draft]);

  useEffect(() => {
    if (!booking) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [booking]);

  async function run(name: Task, work: () => Promise<void>) {
    setTask(name);
    setError("");
    setNotice("");
    try {
      await work();
    } catch (e) {
      setError(errorText(e, "Something went wrong"));
    } finally {
      setTask(null);
      setProgress("");
    }
  }

  const replace = (updated: Row[]) => {
    const byLine = new Map(updated.map((r) => [r.line, r]));
    setRows((cur) => cur.map((r) => byLine.get(r.line) ?? r));
  };

  /** Checks rows against PostEx cities and this user's saved orders. */
  async function preflight(targets: Row[]): Promise<Row[]> {
    let list = cities;
    if (!list.length) {
      list = (await getJson("/api/orders/cities")).cities as string[];
      setCities(list);
    }
    const saved = await findSaved(targets);
    const lookup = new Map(list.map((c) => [c.toLowerCase(), c]));
    return targets.map((r): Row => {
      const old = saved.get(refKey(r.order.orderRef));
      if (old && old.status !== "failed")
        return {
          ...r,
          state: "duplicate",
          message: old.tracking_number
            ? `Already booked with tracking ${old.tracking_number}.`
            : "This reference is already saved in your orders.",
        };
      const city = lookup.get(r.order.cityName.toLowerCase());
      if (!city) return { ...r, state: "invalid", message: `PostEx does not deliver to "${r.order.cityName}". Check the spelling.` };
      return { ...r, order: { ...r.order, cityName: city }, state: "ready", message: "" };
    });
  }

  async function readFile(file?: File) {
    if (!file) return;
    setError("");
    setNotice("");
    try {
      const parsed = markRepeats(readOrdersCsv(await file.text()).map(({ line, order }) => validated(line, order)));
      setRows(parsed);
      setNotice(`${parsed.length} order(s) loaded. Now select Check CSV.`);
    } catch (e) {
      setError(errorText(e, "Could not read the CSV"));
    }
  }

  const checkCsv = () =>
    run("check", async () => {
      const checked = await preflight(rows.filter((r) => r.state === "new" || r.state === "ready"));
      replace(checked);
      const ready = checked.filter((r) => r.state === "ready").length;
      setNotice(`${ready} ready to book, ${checked.length - ready} need a correction.`);
    });

  async function bookRows(targets: Row[]) {
    const results: Row[] = [];
    for (const target of targets) {
      setProgress(`Booking ${results.length + 1} of ${targets.length}…`);
      replace([{ ...target, state: "booking", message: "" }]);
      const result = await sendOrder(target, "csv");
      results.push(result);
      replace([result]);
    }
    const booked = results.filter((r) => r.state === "booked").length;
    if (booked === results.length) setNotice(`${booked} order(s) booked.`);
    else setError(`${booked} booked, ${results.length - booked} need attention. The reason is shown on each row.`);
    router.refresh();
  }

  const saveDraft = (bookNow: boolean) =>
    run(bookNow ? "savebook" : "save", async () => {
      if (!draft) return;
      let edited = validated(draft.line, draft.order);
      if (edited.state === "new" && rows.some((r) => r.line !== edited.line && refKey(r.order.orderRef) === refKey(edited.order.orderRef)))
        edited = { ...edited, state: "duplicate", message: "Another row in this CSV has the same reference." };
      if (edited.state === "new") {
        try {
          [edited] = await preflight([edited]);
        } catch (e) {
          edited = { ...edited, message: `Saved, but not checked: ${errorText(e, "the check failed")}` };
        }
      }
      setRows((cur) => markRepeats(cur.map((r) => (r.line === edited.line ? edited : r))));
      if (edited.state !== "ready") return setDraft(edited);
      setDraft(null);
      if (bookNow) await bookRows([edited]);
      else setNotice(`${edited.order.orderRef} is ready to book.`);
    });

  /** Re-reads what the server saved for a row whose answer never arrived. */
  const checkStatus = (row: Row) =>
    run(`status-${row.line}`, async () => {
      const saved = (await findSaved([row])).get(refKey(row.order.orderRef));
      if (saved?.status === "booked") replace([{ ...row, state: "booked", tracking: saved.tracking_number ?? undefined, message: "" }]);
      else if (saved?.status === "failed") replace([{ ...row, state: "failed", message: "Not booked. You can send it again." }]);
      else if (!saved) replace([{ ...row, state: "failed", message: "This order never reached the server. You can send it again." }]);
      else setError(`${row.order.orderRef} is still not settled. Check it in the PostEx portal, then settle it in the orders list below.`);
      router.refresh();
    });

  const bookManual = () =>
    run("manual", async () => {
      const now = new Date();
      const ref = manual.orderRef.trim() || `ORD-${now.toISOString().slice(2, 10).replaceAll("-", "")}-${now.getTime().toString(36).slice(-5).toUpperCase()}`;
      let row = validated(0, { ...manual, orderRef: ref });
      // Keeping the reference means pressing the button again can never book it twice.
      setManual(row.order);
      if (row.state === "new") [row] = await preflight([row]);
      if (row.state === "ready") row = await sendOrder(row, "manual");
      if (row.state === "booked") {
        setManual(EMPTY_ORDER);
        setNotice(`Order ${ref} booked. Tracking: ${row.tracking}`);
      } else setError(row.message);
      router.refresh();
    });

  const count = (...states: State[]) => rows.filter((r) => states.includes(r.state)).length;
  const ready = count("ready");
  const failed = count("failed");

  return (
    <section className="space-y-4 rounded-xl border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-semibold">Book orders</h2>
        <div className="inline-flex rounded-lg border bg-gray-50 p-1" role="group" aria-label="Booking method">
          {(["csv", "manual"] as const).map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              disabled={busy}
              onClick={() => {
                setMode(m);
                setError("");
                setNotice("");
              }}
              className={`rounded-md px-4 py-1.5 text-sm font-medium disabled:cursor-not-allowed ${
                mode === m ? "bg-black text-white shadow-sm" : "text-gray-600 hover:bg-gray-200"
              }`}
            >
              {m === "csv" ? "CSV upload" : "Manual"}
            </button>
          ))}
        </div>
      </div>

      {notice && <p role="status" className="rounded bg-green-50 p-3 text-sm text-green-700">{notice}</p>}
      {error && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      <datalist id="postex-cities">{cities.map((c) => <option key={c} value={c} />)}</datalist>

      {mode === "manual" ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!busy) void bookManual();
          }}
          className="grid gap-3 sm:grid-cols-2"
        >
          <OrderFields order={manual} onChange={setManual} disabled={busy} autoRef />
          <div className="flex gap-2 sm:col-span-2">
            <button type="submit" disabled={busy} className={`${btn} bg-black text-white`}>
              {task === "manual" ? <Spinner /> : <Truck size={16} />}
              {task === "manual" ? "Booking…" : "Book order"}
            </button>
            <button type="button" disabled={busy} onClick={() => setManual(EMPTY_ORDER)} className={`${btn} border`}>
              Clear
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="text-sm text-gray-500">
            Download the template, fill in your orders and upload it. Items, weight and order detail are optional.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => download("orders-template.csv", CSV_TEMPLATE)} className={`${btn} border hover:bg-gray-50`}>
              <Download size={16} /> Template
            </button>
            <label
              className={`${btn} focus-within:ring-2 focus-within:ring-black focus-within:ring-offset-2 ${
                busy ? "cursor-not-allowed opacity-50" : "cursor-pointer"
              } ${rows.length ? "border" : "bg-black text-white"}`}
            >
              <FileUp size={16} /> 1. Upload CSV
              <input
                type="file"
                accept=".csv,text/csv"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  void readFile(e.target.files?.[0]);
                  e.currentTarget.value = "";
                }}
              />
            </label>
            <button
              type="button"
              onClick={() => void checkCsv()}
              disabled={busy || !count("new", "ready")}
              className={`${btn} ${count("new") ? "bg-black text-white" : "border"}`}
            >
              {task === "check" ? <Spinner /> : <SearchCheck size={16} />}
              {task === "check" ? "Checking…" : "2. Check CSV"}
            </button>
            <button
              type="button"
              onClick={() => void run("book", () => bookRows(rows.filter((r) => r.state === "ready")))}
              disabled={busy || !ready}
              className={`${btn} ${ready || task === "book" ? "bg-green-700 text-white" : "border"}`}
            >
              {task === "book" ? <Spinner /> : <Truck size={16} />}
              {task === "book" ? progress : `3. Book ${ready} order(s)`}
            </button>
            {(failed > 0 || task === "retry") && (
              <button
                type="button"
                onClick={() => void run("retry", () => bookRows(rows.filter((r) => r.state === "failed")))}
                disabled={busy}
                className={`${btn} border border-red-200 text-red-700`}
              >
                {task === "retry" ? <Spinner /> : <RefreshCw size={16} />}
                {task === "retry" ? progress : `Retry failed (${failed})`}
              </button>
            )}
            {rows.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  download(
                    "booking-results.csv",
                    resultsCsv(rows.map((r) => ({ ...r.order, result: STATE_LABEL[r.state], tracking: r.tracking, message: r.message })))
                  )
                }
                className={`${btn} border`}
              >
                <Download size={16} /> Results
              </button>
            )}
          </div>

          {rows.length > 0 && (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full min-w-[800px] text-sm">
                <thead className="bg-gray-50 text-left text-gray-500">
                  <tr>
                    <th className="p-2">Row / reference</th>
                    <th className="p-2">Customer</th>
                    <th className="p-2">City</th>
                    <th className="p-2 text-right">COD</th>
                    <th className="p-2">Result</th>
                    <th className="p-2"><span className="sr-only">Actions</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => (
                    <tr key={r.line} className="border-t align-top">
                      <td className="p-2">
                        <span className="text-gray-400">{r.line}.</span> {r.order.orderRef || "—"}
                      </td>
                      <td className="p-2">
                        {r.order.customerName || "—"}
                        <div className="text-xs text-gray-500">{r.order.customerPhone}</div>
                        <div className="max-w-60 truncate text-xs text-gray-500" title={r.order.deliveryAddress}>{r.order.deliveryAddress}</div>
                      </td>
                      <td className="p-2">{r.order.cityName || "—"}</td>
                      <td className="p-2 text-right">{r.order.codAmount || "—"}</td>
                      <td className="max-w-xs p-2">
                        <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs ${STATE_CLASS[r.state]}`}>
                          {r.state === "booking" && <Spinner />}
                          {STATE_LABEL[r.state]}
                        </span>
                        {r.tracking && <div className="mt-1 text-xs text-green-700">Tracking: {r.tracking}</div>}
                        {r.message && <div className="mt-1 text-xs text-red-700">{r.message}</div>}
                      </td>
                      <td className="p-2 text-right">
                        {!locked(r) && (
                          <button type="button" disabled={busy} onClick={() => setDraft(r)} className="inline-flex items-center gap-1 rounded border px-2 py-1 disabled:opacity-50">
                            <Pencil size={14} /> Edit
                          </button>
                        )}
                        {r.state === "review" && (
                          <button type="button" disabled={busy} onClick={() => void checkStatus(r)} className="inline-flex items-center gap-1 whitespace-nowrap rounded border px-2 py-1 disabled:opacity-50">
                            {task === `status-${r.line}` && <Spinner />} Check status
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      <dialog
        ref={dialog}
        aria-labelledby="edit-order-title"
        onCancel={(e) => busy && e.preventDefault()}
        onClose={() => setDraft(null)}
        className="w-[calc(100%-2rem)] max-w-2xl rounded-xl p-5 backdrop:bg-black/40"
      >
        {draft && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void saveDraft(false);
            }}
            className="grid gap-3 sm:grid-cols-2"
          >
            <h3 id="edit-order-title" className="font-semibold sm:col-span-2">Edit order (row {draft.line})</h3>
            {draft.message && <p role="alert" className="rounded bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{draft.message}</p>}
            <OrderFields order={draft.order} onChange={(order) => setDraft({ ...draft, order })} disabled={busy} />
            <div className="flex flex-wrap justify-end gap-2 sm:col-span-2">
              <button type="button" disabled={busy} onClick={() => setDraft(null)} className={`${btn} border`}>Cancel</button>
              <button type="submit" disabled={busy} className={`${btn} border`}>
                {task === "save" && <Spinner />} Save
              </button>
              <button type="button" disabled={busy} onClick={() => void saveDraft(true)} className={`${btn} bg-green-700 text-white`}>
                {task === "savebook" ? <Spinner /> : <Truck size={16} />} Save and book
              </button>
            </div>
          </form>
        )}
      </dialog>
    </section>
  );
}
