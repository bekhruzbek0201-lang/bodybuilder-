import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export function IeltsTracker({ points }: { points: { date: string; band: number }[] }) {
  if (points.length === 0) return <p className="text-sm text-dim">Hali IELTS bali yozilmagan.</p>;
  return (
    <div className="h-48 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={points}>
          <XAxis dataKey="date" stroke="var(--text-dim)" fontSize={11} tickLine={false} axisLine={false} />
          <YAxis domain={[0, 9]} stroke="var(--text-dim)" fontSize={11} width={28} tickLine={false} axisLine={false} />
          <Tooltip
            contentStyle={{ background: "var(--surface)", border: "1px solid var(--border)", borderRadius: 12 }}
          />
          <Line type="monotone" dataKey="band" name="Band" stroke="var(--gold)" strokeWidth={2} dot={{ r: 3 }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
