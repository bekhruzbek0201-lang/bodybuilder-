import { ArrowDown, ArrowUp, Trash2 } from "lucide-react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/lib/life/db";
import { todayISO } from "@/lib/life/date";
import type { BookBlock } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";

export function BlockEditor({
  blocks,
  onChange,
}: {
  blocks: BookBlock[];
  onChange: (blocks: BookBlock[]) => void;
}) {
  const capsules = useLiveQuery(() => db.timeCapsules.toArray(), [], []);
  const showToast = useUi((state) => state.showToast);
  const today = todayISO();

  function update(id: string, patch: Partial<BookBlock>) {
    onChange(blocks.map((block) => (block.id === id ? ({ ...block, ...patch } as BookBlock) : block)));
  }

  function move(index: number, direction: number) {
    const next = index + direction;
    if (next < 0 || next >= blocks.length) return;
    const copy = blocks.slice();
    const [item] = copy.splice(index, 1);
    copy.splice(next, 0, item);
    onChange(copy);
  }

  async function openCapsule(id: string) {
    const capsule = capsules?.find((item) => item.id === id);
    if (!capsule) return;
    if (capsule.openAt > today) {
      showToast(`${capsule.openAt} da ochiladi`);
      return;
    }
    await db.timeCapsules.update(id, { opened: true });
    showToast("Kapsula ochildi");
  }

  return (
    <div className="grid gap-3">
      {blocks.map((block, index) => (
        <article key={block.id} className="rounded-card border border-line bg-surface p-3">
          <div className="mb-2 flex items-center gap-1 text-dim">
            <span className="flex-1 text-xs uppercase tracking-widest">
              {block.type === "text"
                ? "Matn"
                : block.type === "image"
                  ? "Rasm"
                  : block.type === "quote"
                    ? "Iqtibos"
                    : block.type === "letter"
                      ? "Xat"
                      : "Kapsula"}
            </span>
            <button type="button" aria-label="Yuqoriga" className="grid size-11 place-items-center" onClick={() => move(index, -1)}>
              <ArrowUp className="size-4" />
            </button>
            <button type="button" aria-label="Pastga" className="grid size-11 place-items-center" onClick={() => move(index, 1)}>
              <ArrowDown className="size-4" />
            </button>
            <button
              type="button"
              aria-label="O'chirish"
              className="grid size-11 place-items-center text-danger"
              onClick={() => onChange(blocks.filter((item) => item.id !== block.id))}
            >
              <Trash2 className="size-4" />
            </button>
          </div>
          {block.type === "text" && (
            <textarea
              value={block.text}
              onChange={(event) => update(block.id, { text: event.target.value })}
              className="min-h-28 w-full bg-transparent outline-none"
            />
          )}
          {block.type === "letter" && (
            <textarea
              value={block.text}
              onChange={(event) => update(block.id, { text: event.target.value })}
              className="ruled min-h-36 w-full bg-surface-2 px-3 py-2 font-hand text-2xl outline-none"
            />
          )}
          {block.type === "quote" && (
            <div className="grid gap-2">
              <textarea
                value={block.text}
                onChange={(event) => update(block.id, { text: event.target.value })}
                className="min-h-20 w-full bg-transparent font-serif text-2xl italic text-gold outline-none"
              />
              <input
                value={block.by}
                onChange={(event) => update(block.id, { by: event.target.value })}
                placeholder="Kim aytgan"
                className="min-h-11 bg-transparent text-sm text-dim outline-none"
              />
            </div>
          )}
          {block.type === "image" && (
            <div className="grid gap-2">
              {block.src && <img src={block.src} alt="" className="max-h-72 w-full rounded-btn object-cover" />}
              <input
                value={block.caption}
                onChange={(event) => update(block.id, { caption: event.target.value })}
                placeholder="Izoh"
                className="min-h-11 bg-transparent outline-none"
              />
            </div>
          )}
          {block.type === "capsule" && <CapsuleView id={block.capsuleId} today={today} onOpen={() => void openCapsule(block.capsuleId)} />}
        </article>
      ))}
    </div>
  );
}

function CapsuleView({ id, today, onOpen }: { id: string; today: string; onOpen: () => void }) {
  const capsule = useLiveQuery(() => db.timeCapsules.get(id), [id]);
  if (!capsule) return <p className="text-sm text-dim">Kapsula topilmadi</p>;
  const locked = !capsule.opened && capsule.openAt > today;
  if (locked || !capsule.opened) {
    return (
      <div className="rounded-btn border border-gold/40 bg-surface-2 p-4 text-center">
        <p className="font-serif text-2xl text-gold">{capsule.title}</p>
        <p className="text-sm text-dim">{locked ? `${capsule.openAt} gacha muhrlangan` : "Ochish vaqti keldi"}</p>
        <button type="button" onClick={onOpen} className="mt-3 min-h-11 px-4 text-gold">
          {locked ? "Hali erta" : "Ochish"}
        </button>
      </div>
    );
  }
  return (
    <div>
      <p className="font-serif text-2xl text-gold">{capsule.title}</p>
      <p className="mt-2 whitespace-pre-wrap font-hand text-2xl">{capsule.content}</p>
    </div>
  );
}
