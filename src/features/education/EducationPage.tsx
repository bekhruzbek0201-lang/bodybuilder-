import { useLiveQuery } from "dexie-react-hooks";
import { GraduationCap } from "lucide-react";
import { useMemo, useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input, Select } from "@/components/ui/Input";
import { db, uid } from "@/lib/life/db";
import { todayISO, weekStartISO } from "@/lib/life/date";
import { useUi } from "@/stores/useUi";
import { FlashcardReview } from "@/features/education/FlashcardReview";
import { IeltsTracker } from "@/features/education/IeltsTracker";

export function EducationPage() {
  const logs = useLiveQuery(() => db.educationLogs.toArray(), [], undefined);
  const cards = useLiveQuery(() => db.flashcards.toArray(), [], []);
  const showToast = useUi((state) => state.showToast);
  const { confirm, dialog } = useConfirm();
  const [subject, setSubject] = useState("Ingliz tili");
  const [topic, setTopic] = useState("");
  const [hours, setHours] = useState("1");
  const [band, setBand] = useState("");
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [deck, setDeck] = useState("Umumiy");
  const [deckFilter, setDeckFilter] = useState("Hammasi");

  const subjects = useMemo(() => {
    const map = new Map<string, number>();
    for (const log of logs ?? []) map.set(log.subject, (map.get(log.subject) ?? 0) + log.hours);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [logs]);

  const weekHours = (logs ?? [])
    .filter((log) => log.date >= weekStartISO(todayISO()) && log.date <= todayISO())
    .reduce((sum, log) => sum + log.hours, 0);

  const points = (logs ?? [])
    .filter((log) => log.ieltsBand !== null)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((log) => ({ date: log.date.slice(5), band: log.ieltsBand ?? 0 }));

  const decks = ["Hammasi", ...new Set((cards ?? []).map((card) => card.deck))];
  const visibleCards = (cards ?? []).filter((card) => deckFilter === "Hammasi" || card.deck === deckFilter);

  async function addLog() {
    const name = subject.trim();
    const amount = Number(hours);
    if (!name || !amount) {
      showToast("Fan va soat kerak");
      return;
    }
    await db.educationLogs.add({
      id: uid(),
      date: todayISO(),
      subject: name,
      topic: topic.trim(),
      hours: amount,
      ieltsBand: band ? Number(band) : null,
      note: "",
    });
    setTopic("");
    setBand("");
    showToast("Saqlandi");
  }

  async function addCard() {
    if (!front.trim() || !back.trim()) {
      showToast("Ikki tomon ham kerak");
      return;
    }
    await db.flashcards.add({
      id: uid(),
      front: front.trim(),
      back: back.trim(),
      deck: deck.trim() || "Umumiy",
      ease: 2.5,
      interval: 0,
      dueDate: todayISO(),
      reviews: 0,
    });
    setFront("");
    setBack("");
    showToast("Saqlandi");
  }

  async function removeCard(id: string) {
    const ok = await confirm({ title: "Kartochkani o'chirish", body: "Bu kartochka o'chadi." });
    if (!ok) return;
    await db.flashcards.delete(id);
    showToast("O'chirildi");
  }

  return (
    <div>
      <Header title="Ta'lim" back />
      <div className="grid gap-5 px-4">
        <p className="text-sm text-dim">Shu hafta: {weekHours} soat</p>
        <section className="grid gap-3 rounded-card border border-line bg-surface p-4">
          <h2 className="font-serif text-2xl">Dars yozuvi</h2>
          <Input label="Fan" value={subject} onChange={(event) => setSubject(event.target.value)} />
          <Input label="Mavzu" value={topic} onChange={(event) => setTopic(event.target.value)} />
          <Input label="Soat" inputMode="decimal" value={hours} onChange={(event) => setHours(event.target.value)} />
          <Input
            label="IELTS band (ixtiyoriy)"
            inputMode="decimal"
            value={band}
            onChange={(event) => setBand(event.target.value)}
          />
          <Button onClick={() => void addLog()}>Saqlash</Button>
        </section>
        {logs && logs.length === 0 && (
          <EmptyState icon={GraduationCap} title="Hali dars yo'q" text="Bugungi o'qishni yozib qo'y." />
        )}
        {subjects.length > 0 && (
          <ul className="grid gap-2">
            {subjects.map(([name, total]) => (
              <li key={name} className="flex min-h-12 items-center justify-between rounded-btn border border-line px-3">
                <span>{name}</span>
                <span className="text-gold">{total} soat</span>
              </li>
            ))}
          </ul>
        )}
        <section>
          <h2 className="mb-2 font-serif text-2xl">IELTS</h2>
          <IeltsTracker points={points} />
        </section>
        <section className="grid gap-3">
          <h2 className="font-serif text-2xl">Kartochkalar</h2>
          <Select label="To'plam" value={deckFilter} onChange={(event) => setDeckFilter(event.target.value)}>
            {decks.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </Select>
          <FlashcardReview cards={visibleCards} />
          <Input label="Old tomoni" value={front} onChange={(event) => setFront(event.target.value)} />
          <Input label="Orqa tomoni" value={back} onChange={(event) => setBack(event.target.value)} />
          <Input label="To'plam nomi" value={deck} onChange={(event) => setDeck(event.target.value)} />
          <Button variant="ghost" onClick={() => void addCard()}>
            Kartochka qo'shish
          </Button>
          <ul className="grid gap-2">
            {visibleCards.slice(0, 8).map((card) => (
              <li key={card.id} className="flex items-center gap-2 rounded-btn border border-line px-3">
                <span className="min-w-0 flex-1 truncate py-3 text-sm">{card.front}</span>
                <button type="button" className="min-h-11 text-sm text-danger" onClick={() => void removeCard(card.id)}>
                  O'chirish
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
      {dialog}
    </div>
  );
}
