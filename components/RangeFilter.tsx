"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { today } from "@/lib/format";
import { Spinner } from "@/components/SubmitButton";

function monthStart(t: string) {
  return t.slice(0, 8) + "01";
}

export function RangeFilter({ path, from, to, user }: { path: string; from: string; to: string; user?: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [which, setWhich] = useState<"apply" | "month" | "30" | null>(null);

  const go = (f: string, t: string, w: "apply" | "month" | "30") => {
    setWhich(w);
    startTransition(() => router.push(`${path}?from=${f}&to=${t}${user ? `&user=${user}` : ""}`));
  };

  const t = today();
  const d30 = new Date(t);
  d30.setDate(d30.getDate() - 29);
  const last30 = d30.toISOString().slice(0, 10);

  const isMonth = to === t && from === monthStart(t);
  const is30 = to === t && from === last30 && !isMonth;

  const btn =
    "btn btn-sm";

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const fd = new FormData(e.currentTarget);
        go(String(fd.get("from") || from), String(fd.get("to") || to), "apply");
      }}
      className="grid grid-cols-2 items-end gap-2 panel p-3 text-sm sm:flex sm:flex-wrap sm:gap-3"
    >
      <label>
        From
        <input type="date" name="from" defaultValue={from} className="mt-1 w-full rounded-lg border p-1.5 sm:ml-2 sm:mt-0 sm:w-auto" />
      </label>
      <label>
        To
        <input type="date" name="to" defaultValue={to} className="mt-1 w-full rounded-lg border p-1.5 sm:ml-2 sm:mt-0 sm:w-auto" />
      </label>
      <button type="submit" disabled={pending} className={`${btn} btn-primary col-span-2`}>
        {pending && which === "apply" && <Spinner />}Apply
      </button>
      <button type="button" disabled={pending} aria-pressed={isMonth} onClick={() => go(monthStart(t), t, "month")} className={`${btn} ${isMonth ? "btn-gold" : "btn-outline"}`}>
        {pending && which === "month" && <Spinner />}This month
      </button>
      <button type="button" disabled={pending} aria-pressed={is30} onClick={() => go(last30, t, "30")} className={`${btn} ${is30 ? "btn-gold" : "btn-outline"}`}>
        {pending && which === "30" && <Spinner />}Last 30 days
      </button>
    </form>
  );
}
