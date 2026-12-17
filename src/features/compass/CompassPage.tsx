import { Link } from "@tanstack/react-router";
import { useLiveQuery } from "dexie-react-hooks";
import { ArrowRight, Flag, Plus, Scale, ScrollText } from "lucide-react";
import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Section } from "@/components/ui/Section";
import { Textarea } from "@/components/ui/Textarea";
import { activeAreas, areaCompleteness, areaIcon } from "@/lib/life/areas";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import type { LifeArea } from "@/lib/life/types";
import { AreaSheet, blankArea } from "@/features/compass/AreaSheet";
import { EntryList } from "@/features/compass/EntryList";
import { useCompassDoc } from "@/features/compass/useCompassDoc";

export function CompassPage() {
  const areas = useLiveQuery(() => db.areas.toArray(), []);
  const rules = useLiveQuery(() => db.items.where("kind").equals("rules").filter((row) => row.status !== "Arxiv").toArray(), []);
  const dreams = useLiveQuery(() => db.items.where("kind").equals("bucket").toArray(), []);
  const decisions = useLiveQuery(() => db.decisions.toArray(), []);
  const [editing, setEditing] = useState<LifeArea | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const today = todayISO();
  const active = activeAreas(areas ?? []);
  const archived = (areas ?? []).filter((area) => area.archived);
  const dueReviews = (decisions ?? []).filter((row) => row.status === "open" && row.reviewAt && row.reviewAt <= today).length;

  return (
    <div>
      <Header title="Kompas" />
      <div className="grid gap-7 px-4 pb-8">
        <p className="text-sm text-dim">
          Kim bo'lishni istayman, nimani qadrlayman va qayerga ketyapman. Bu sahifa qaror qabul qilmaydi — sen uchun
          yo'nalishni eslatib turadi.
        </p>

        <DocSection
          kind="philosophy"
          title="Hayot falsafam"
          hint="Bir necha jumlada: men qanday yashashni tanlayman?"
          placeholder="Masalan: Har kuni kechagidan bir qadam yaxshiroq bo'laman. Odamlarga foyda keltiraman…"
        />

        <Section title="Qadriyatlar" hint="Qiyin qarorda nimaga tayanasan?">
          <EntryList
            kind="value"
            itemLabel="Qadriyat"
            titleLabel="Qadriyat"
            noteLabel="Bu men uchun nimani anglatadi?"
            limit={7}
            empty="Hali qadriyat yozilmagan. Masalan: halollik, oila, bilim, erkinlik."
          />
        </Section>

        <Section title="Hayotiy ustuvorliklar" hint="Hozirgi davrda eng muhim narsalar, tartib bilan.">
          <EntryList
            kind="priority"
            itemLabel="Ustuvorlik"
            titleLabel="Ustuvorlik"
            noteLabel="Nega hozir aynan shu?"
            limit={5}
            numbered
            empty="Ustuvorliklar yo'q. 3 tadan boshlash yetarli."
          />
        </Section>

        <Section
          title="Hayot sohalari"
          hint="Har soha uchun: hozirgi holat, istalgan natija, maqsad va keyingi qadam."
          action={
            <button
              type="button"
              onClick={() => setEditing(blankArea((areas ?? []).length))}
              className="inline-flex min-h-11 shrink-0 items-center gap-1 text-sm text-gold"
            >
              <Plus className="size-4" />
              Soha
            </button>
          }
        >
          {areas && active.length === 0 && <p className="text-sm text-dim">Faol soha yo'q. Yangi soha qo'sh.</p>}
          <ul className="grid gap-2 sm:grid-cols-2">
            {active.map((area) => {
              const Icon = areaIcon(area.icon);
              const filled = areaCompleteness(area);
              return (
                <li key={area.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(area)}
                    className="flex h-full w-full items-start gap-3 rounded-card border border-line bg-surface p-3 text-left transition duration-200 hover:shadow-gold"
                  >
                    <span
                      className="grid size-10 shrink-0 place-items-center rounded-full"
                      style={{ background: `${area.color}26`, color: area.color }}
                    >
                      <Icon className="size-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="font-medium">{area.name}</span>
                        {area.score > 0 && (
                          <span className="font-serif text-lg text-gold tabular-nums">{area.score}/10</span>
                        )}
                      </span>
                      <span className="mt-0.5 block text-sm text-dim">
                        {area.nextStep ? `Keyingi qadam: ${area.nextStep}` : filled ? `${filled}% to'ldirilgan` : "Hali to'ldirilmagan"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          {archived.length > 0 && (
            <button type="button" onClick={() => setShowArchived(!showArchived)} className="min-h-11 text-left text-sm text-dim">
              {showArchived ? "Arxivni yashirish" : `Arxivdagi sohalar (${archived.length})`}
            </button>
          )}
          {showArchived && (
            <ul className="grid gap-2">
              {archived.map((area) => (
                <li key={area.id}>
                  <button
                    type="button"
                    onClick={() => setEditing(area)}
                    className="min-h-11 w-full rounded-btn border border-dashed border-line px-3 text-left text-sm text-dim"
                  >
                    {area.name}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Section>

        <DocSection
          kind="futureSelf"
          title="Kelajakdagi men"
          hint="15 yildan keyin qanday inson bo'lishni istayman?"
          placeholder="Kim bilan, qayerda, nima bilan shug'ullanaman? Qanday odat va fazilatlarim bor?"
        />

        <Section title="Hayot davrlari" hint="15 yillik yo'lni bosqichlarga ajrat. Har davr uchun alohida yo'nalish.">
          <EntryList
            kind="phase"
            itemLabel="Davr"
            titleLabel="Davr nomi"
            noteLabel="Bu davrda nimaga e'tibor beraman?"
            withYears
            empty="Davrlar yo'q."
          />
        </Section>

        <div className="grid gap-2 sm:grid-cols-3">
          <LinkCard to="/decisions" icon={Scale} title="Qarorlar jurnali" text={dueReviews ? `${dueReviews} ta qarorni qayta ko'rish vaqti keldi` : `${(decisions ?? []).length} ta qaror`} />
          <LinkCard to="/rules" icon={ScrollText} title="Shaxsiy qoidalar" text={`${(rules ?? []).length} ta faol qoida`} />
          <LinkCard to="/bucket" icon={Flag} title="Uzoq muddatli orzular" text={`${(dreams ?? []).length} ta orzu`} />
        </div>
      </div>
      <AreaSheet area={editing} onClose={() => setEditing(null)} />
    </div>
  );
}

function DocSection({
  kind,
  title,
  hint,
  placeholder,
}: {
  kind: "philosophy" | "futureSelf";
  title: string;
  hint: string;
  placeholder: string;
}) {
  const { text, setText, saved } = useCompassDoc(kind);
  return (
    <Section title={title} hint={hint} action={saved ? <span className="text-xs text-gold">Saqlandi</span> : undefined}>
      {text === null ? (
        <p className="text-sm text-dim">Ochilmoqda…</p>
      ) : (
        <Textarea aria-label={title} value={text} placeholder={placeholder} onChange={(event) => setText(event.target.value)} />
      )}
    </Section>
  );
}

function LinkCard({ to, icon: Icon, title, text }: { to: string; icon: typeof Scale; title: string; text: string }) {
  return (
    <Link to={to} className="flex items-center gap-3 rounded-card border border-line bg-surface p-3 transition duration-200 hover:shadow-gold">
      <Icon className="size-5 shrink-0 text-gold" />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        <span className="block text-sm text-dim">{text}</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-dim" />
    </Link>
  );
}
