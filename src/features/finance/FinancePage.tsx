import { useLiveQuery } from "dexie-react-hooks";
import { format, subMonths } from "date-fns";
import { uz } from "date-fns/locale";
import { Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { EXPENSE_CATEGORIES } from "@/lib/life/constants";
import { db, uid } from "@/lib/life/db";
import { monthKey, todayISO } from "@/lib/life/date";
import { useUi } from "@/stores/useUi";
import { FinanceChart } from "@/features/finance/FinanceChart";
import { money, WalletCard } from "@/features/finance/WalletCard";

export function FinancePage() {
  const wallets = useLiveQuery(() => db.wallets.toArray(), [], undefined);
  const txs = useLiveQuery(() => db.transactions.toArray(), [], []);
  const budgetsRow = useLiveQuery(() => db.settings.get("budgets"), []);
  const openTx = useUi((state) => state.openTx);
  const showToast = useUi((state) => state.showToast);
  const [name, setName] = useState("");
  const [budgets, setBudgets] = useState<Record<string, number>>({});

  useEffect(() => {
    const value = budgetsRow?.value;
    if (value && typeof value === "object") setBudgets(value as Record<string, number>);
  }, [budgetsRow]);

  const month = monthKey(todayISO());
  const monthTx = (txs ?? []).filter((tx) => tx.date.startsWith(month));
  const spent = useMemo(() => {
    const map: Record<string, number> = {};
    for (const tx of monthTx) {
      if (tx.type !== "expense") continue;
      map[tx.category] = (map[tx.category] ?? 0) + tx.amount;
    }
    return map;
  }, [monthTx]);

  const chart = useMemo(() => {
    return Array.from({ length: 6 }, (_, index) => {
      const date = subMonths(new Date(), 5 - index);
      const key = format(date, "yyyy-MM");
      const label = format(date, "LLL", { locale: uz });
      const slice = (txs ?? []).filter((tx) => tx.date.startsWith(key));
      return {
        label,
        income: slice.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0),
        expense: slice.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0),
      };
    });
  }, [txs]);

  async function addWallet() {
    const title = name.trim();
    if (!title) return;
    await db.wallets.add({ id: uid(), name: title, balance: 0, currency: "UZS", color: "#D4AF37" });
    setName("");
    showToast("Saqlandi");
  }

  async function saveBudget(category: string, value: string) {
    const next = { ...budgets, [category]: Number(value) || 0 };
    setBudgets(next);
    await db.settings.put({ id: "budgets", value: next });
    showToast("Saqlandi");
  }

  const income = monthTx.filter((tx) => tx.type === "income").reduce((sum, tx) => sum + tx.amount, 0);
  const expense = monthTx.filter((tx) => tx.type === "expense").reduce((sum, tx) => sum + tx.amount, 0);

  return (
    <div>
      <Header
        title="Moliya"
        back
        action={
          <Button className="mr-1 px-3" onClick={() => openTx("expense")}>
            Chiqim
          </Button>
        }
      />
      <div className="grid gap-4 px-4">
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-card border border-line bg-surface p-3">
            <p className="text-xs text-dim">Kirim</p>
            <p className="font-serif text-xl text-success">{money(income)}</p>
          </div>
          <div className="rounded-card border border-line bg-surface p-3">
            <p className="text-xs text-dim">Chiqim</p>
            <p className="font-serif text-xl text-danger">{money(expense)}</p>
          </div>
        </div>
        <Button variant="ghost" onClick={() => openTx("income")}>
          Kirim qo'shish
        </Button>
        {wallets === undefined && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {wallets && wallets.length === 0 && (
          <EmptyState icon={Wallet} title="Hamyon yo'q" text="Naqd yoki karta qo'sh." />
        )}
        <div className="grid gap-2">
          {wallets?.map((wallet) => (
            <WalletCard key={wallet.id} wallet={wallet} />
          ))}
        </div>
        <div className="flex gap-2">
          <Input value={name} placeholder="Yangi hamyon" onChange={(event) => setName(event.target.value)} />
          <Button variant="ghost" onClick={() => void addWallet()}>
            Qo'shish
          </Button>
        </div>
        <section>
          <h2 className="mb-2 font-serif text-2xl">Olti oy</h2>
          <FinanceChart data={chart} />
        </section>
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">Oylik byudjet</h2>
          {EXPENSE_CATEGORIES.map((category) => {
            const limit = budgets[category] ?? 0;
            const used = spent[category] ?? 0;
            return (
              <div key={category} className="rounded-card border border-line p-3">
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span>{category}</span>
                  <span className="text-xs text-dim">
                    {money(used)}
                    {limit ? ` / ${money(limit)}` : ""}
                  </span>
                </div>
                {limit > 0 && <ProgressBar value={(used / limit) * 100} />}
                <input
                  inputMode="numeric"
                  defaultValue={limit || ""}
                  placeholder="Limit"
                  key={`${category}-${limit}`}
                  onBlur={(event) => void saveBudget(category, event.target.value)}
                  className="mt-2 min-h-11 w-full rounded-btn border border-line bg-surface-2 px-3 outline-none"
                />
              </div>
            );
          })}
        </section>
        <section>
          <h2 className="mb-2 font-serif text-2xl">So'nggi yozuvlar</h2>
          {(txs ?? []).length === 0 && <p className="text-sm text-dim">Hali operatsiya yo'q.</p>}
          <ul className="grid gap-2">
            {[...(txs ?? [])]
              .sort((a, b) => b.date.localeCompare(a.date))
              .slice(0, 12)
              .map((tx) => (
                <li key={tx.id}>
                  <button
                    type="button"
                    onClick={() => openTx(tx.type, tx.id)}
                    className="flex min-h-14 w-full items-center justify-between rounded-btn border border-line px-3 text-left"
                  >
                    <span>
                      <span className="block">{tx.category}</span>
                      <span className="text-xs text-dim">{tx.date}</span>
                    </span>
                    <span className={tx.type === "income" ? "text-success" : "text-danger"}>
                      {tx.type === "income" ? "+" : "−"}
                      {money(tx.amount)}
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
