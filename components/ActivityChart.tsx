"use client";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from "recharts";

export type DayPoint = { day: string; taken: number; returned: number; paid: number };

export function ActivityChart({ data }: { data: DayPoint[] }) {
  return (
    <div className="h-72 w-full panel p-4">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <CartesianGrid vertical={false} stroke="#d7ecdf" />
          <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} fontSize={12} tickLine={false} axisLine={false} />
          <YAxis fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip cursor={{ fill: "#eef7f1" }} contentStyle={{ borderRadius: 12, border: "1px solid #d7ecdf" }} formatter={(v) => `Rs. ${Number(v).toLocaleString()}`} />
          <Legend />
          <Bar dataKey="taken" name="Taken" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
          <Bar dataKey="returned" name="Returned" fill="#d97706" radius={[4, 4, 0, 0]} />
          <Bar dataKey="paid" name="Payments" fill="#047857" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
