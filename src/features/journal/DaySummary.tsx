import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { CheckCircle2, ChevronLeft, ChevronRight, Repeat, Target, Wallet, HeartPulse, GraduationCap } from "lucide-react";
import { db } from "@/lib/life/db";
import { addISO, todayISO } from "@/lib/life/date";
import { onThisDay, snippet } from "@/lib/life/memories";
import { periodId } from "@/lib/life/period";

function isoOf(ts: number): string {
  const d = new Date(ts);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Everything the app already knows about a day — recorded automatically. */
export function DaySummary({ date }: { date: string }) {
  const today = todayISO();
  const data = useLiveQuery(async () => {
    const [tasks, habits, logs, plan, txs, health, edu, days] = await Promise.all([
      db.tasks.filter((task) => task.done && task.completedAt !== null && isoOf(task.completedAt) === date).toArray(),
      db.habits.toArray(),
      db.habitLogs.where("date").equals(date).toArray(),
      db.periods.get(periodId("day", date)),
      db.transactions.where("date").equals(date).toArray(),
      db.healthLogs.where("date").equals(date).first(),
      db.educationLogs.where("date").equals(date).toArray(),
      db.days.toArray(),
    ]);
    const habitNames = new Map(habits.map((habit) => [habit.id, habit.name]));
    return {
      tasks,
      habitsDone: logs.filter((log) => log.value > 0).map((log) => habitNames.get(log.habitId) ?? "Odat"),
      plan,
      expense: txs.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0),
      income: txs.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0),
      health,
      studyHours: edu.reduce((sum, log) => sum + log.hours, 0),
      past: onThisDay(days, date),
    };
  }, [date]);

  const rows: { icon: typeof Target; text: string }[] = [];
  if (data?.plan?.focus) rows.push({ icon: Target, text: `Diqqat: ${data.plan.focus}` });
  if (data?.plan?.priorities.length) {
    const done = data.plan.priorities.filter((item) => item.done).length;
    rows.push({ icon: Target, text: `Ustuvor ishlar: ${done}/${data.plan.priorities.length} bajarildi` });
  }
  if (data?.tasks.length) {
    rows.push({
      icon: CheckCircle2,
      text: `${data.tasks.length} ta vazifa: ${data.tasks.slice(0, 3).map((task) => task.title).join(", ")}${data.tasks.length > 3 ? "…" : ""}`,
    });
  }
  if (data?.habitsDone.length) rows.push({ icon: Repeat, text: `Odatlar: ${data.habitsDone.join(", ")}` });
  if (data?.studyHours) rows.push({ icon: GraduationCap, text: `O'qish: ${data.studyHours} soat` });
  if (data?.health) {
    rows.push({
      icon: HeartPulse,
      text: `Uyqu ${data.health.sleep} soat · suv ${data.health.water} · mashq ${data.health.exercise} daq`,
    });
  }
  if (data?.expense || data?.income) {
    rows.push({
      icon: Wallet,
      text: `Xarajat ${data.expense.toLocaleString("uz-UZ")}${data.income ? ` · kirim ${data.income.toLocaleString("uz-UZ")}` : ""}`,
    });
  }

  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-2">
        <Link
          to="/journal/$date"
          params={{ date: addISO(date, -1) }}
          aria-label="Oldingi kun"
          className="grid size-11 place-items-center rounded-btn border border-line text-dim"
        >
          <ChevronLeft className="size-5" />
        </Link>
        <Link
          to="/plan"
          search={{ tab: "day", key: date }}
          className="flex min-h-11 flex-1 items-center justify-center rounded-btn border border-line text-sm text-gold"
        >
          Shu kun rejasi va sharhi
        </Link>
        {date < today ? (
          <Link
            to="/journal/$date"
            params={{ date: addISO(date, 1) }}
            aria-label="Keyingi kun"
            className="grid size-11 place-items-center rounded-btn border border-line text-dim"
          >
            <ChevronRight className="size-5" />
          </Link>
        ) : (
          <span className="size-11" />
        )}
      </div>

      <section className="rounded-card border border-line bg-surface p-4">
        <p className="text-xs tracking-widest text-gold uppercase">Kun xulosasi · avtomatik</p>
        {rows.length === 0 ? (
          <p className="mt-2 text-sm text-dim">
            Bu kun hali bo'sh. Vazifa, odat, xarajat yoki reja belgilasang, shu yerda o'zi yozilib qoladi.
          </p>
        ) : (
          <ul className="mt-2 grid gap-2">
            {rows.map((row, index) => {
              const Icon = row.icon;
              return (
                <li key={index} className="flex gap-2 text-sm">
                  <Icon className="mt-0.5 size-4 shrink-0 text-gold" />
                  <span className="min-w-0">{row.text}</span>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {data && data.past.length > 0 && (
        <section className="grid gap-2">
          {data.past.map((hit) => (
            <Link
              key={hit.entry.id}
              to="/journal/$date"
              params={{ date: hit.entry.id }}
              className="rounded-card border border-gold/40 bg-surface-2 p-3"
            >
              <p className="text-xs tracking-widest text-gold uppercase">{hit.label}</p>
              <p className="mt-1 line-clamp-2 text-sm">{snippet(hit.entry)}</p>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
