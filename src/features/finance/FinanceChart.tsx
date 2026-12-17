import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";

export function FinanceChart({
  data,
}: {
  data: { label: string; income: number; expense: number }[];
}) {
  if (data.every((item) => item.income === 0 && item.expense === 0)) {
    return <p className="text-sm text-dim">Hali oylik harakat yo'q.</p>;
  }
  return (
    <div className="h-52 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data}>
          <XAxis dataKey="label" stroke="var(--text-dim)" fontSize={12} tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ fill: "var(--surface-2)" }}
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12 }}
          />
          <Bar dataKey="income" name="Kirim" fill="var(--success)" radius={4} />
          <Bar dataKey="expense" name="Chiqim" fill="var(--danger)" radius={4} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
