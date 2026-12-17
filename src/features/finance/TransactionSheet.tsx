import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input, Select } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { EXPENSE_CATEGORIES, INCOME_CATEGORIES } from "@/lib/life/constants";
import { db, uid } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import type { TxType } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

async function shift(walletId: string, delta: number) {
  const wallet = await db.wallets.get(walletId);
  if (!wallet) return;
  await db.wallets.update(walletId, { balance: wallet.balance + delta });
}

export function TransactionSheet() {
  const composer = useUi((state) => state.composer);
  const close = useUi((state) => state.closeComposer);
  const showToast = useUi((state) => state.showToast);
  const open = composer?.kind === "tx";
  const editingId = open ? composer.id : undefined;
  const wallets = useLiveQuery(() => db.wallets.toArray(), [], []);
  const [type, setType] = useState<TxType>("expense");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0]);
  const [wallet, setWallet] = useState("");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (!open) return;
    if (editingId) {
      void db.transactions.get(editingId).then((tx) => {
        if (!tx) return;
        setType(tx.type);
        setAmount(String(tx.amount));
        setCategory(tx.category);
        setWallet(tx.wallet);
        setDate(tx.date);
        setNote(tx.note);
      });
      return;
    }
    const nextType = composer?.kind === "tx" ? composer.type : "expense";
    setType(nextType);
    setAmount("");
    setCategory(nextType === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
    setWallet(wallets?.[0]?.id ?? "");
    setDate(todayISO());
    setNote("");
  }, [open, editingId, composer, wallets]);

  const categories = type === "income" ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  async function save() {
    const value = Number(amount);
    if (!value || value <= 0 || !wallet) {
      showToast("Summa va hamyon kerak");
      return;
    }
    const next = {
      type,
      amount: value,
      category,
      wallet,
      date,
      note: note.trim(),
    };
    if (editingId) {
      const prev = await db.transactions.get(editingId);
      if (prev) {
        const prevDelta = prev.type === "income" ? prev.amount : -prev.amount;
        await shift(prev.wallet, -prevDelta);
      }
      await db.transactions.update(editingId, next);
    } else {
      await db.transactions.add({ id: uid(), ...next });
    }
    const delta = type === "income" ? value : -value;
    await shift(wallet, delta);
    showToast("Saqlandi");
    close();
  }

  async function remove() {
    if (!editingId) return;
    const ok = await confirm({
      title: "Operatsiyani o'chirish",
      body: "Hamyon balansi qaytariladi.",
    });
    if (!ok) return;
    const prev = await db.transactions.get(editingId);
    if (prev) {
      const delta = prev.type === "income" ? prev.amount : -prev.amount;
      await shift(prev.wallet, -delta);
      await db.transactions.delete(editingId);
    }
    showToast("O'chirildi");
    close();
  }

  return (
    <Sheet open={open} onClose={close} title={type === "income" ? "Kirim" : "Chiqim"}>
      <div className="grid gap-3 pb-3">
        <div className="grid grid-cols-2 gap-2">
          {(["expense", "income"] as TxType[]).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => {
                setType(item);
                setCategory(item === "income" ? INCOME_CATEGORIES[0] : EXPENSE_CATEGORIES[0]);
              }}
              className={`min-h-11 rounded-btn border ${type === item ? "border-gold bg-gold text-ink" : "border-line"}`}
            >
              {item === "income" ? "Kirim" : "Chiqim"}
            </button>
          ))}
        </div>
        <Input label="Summa" inputMode="numeric" value={amount} onChange={(event) => setAmount(event.target.value)} />
        <Select label="Turkum" value={category} onChange={(event) => setCategory(event.target.value)}>
          {categories.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </Select>
        <Select label="Hamyon" value={wallet} onChange={(event) => setWallet(event.target.value)}>
          {(wallets ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </Select>
        <Input label="Sana" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
        <Input label="Izoh" value={note} onChange={(event) => setNote(event.target.value)} />
        <Button full onClick={() => void save()}>
          Saqlash
        </Button>
        {editingId && (
          <Button variant="danger" full onClick={() => void remove()}>
            O'chirish
          </Button>
        )}
      </div>
      {dialog}
    </Sheet>
  );
}
