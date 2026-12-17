import { useLiveQuery } from "dexie-react-hooks";
import { useEffect, useRef, useState } from "react";
import { Header } from "@/components/layout/Header";
import { CHAPTERS } from "@/lib/life/constants";
import { db, uid } from "@/lib/life/db";
import { formatStamp } from "@/lib/life/date";
import { compressImage } from "@/lib/life/image";
import type { BookBlock } from "@/lib/life/types";
import { useUi } from "@/stores/useUi";
import { BlockEditor } from "@/features/book/BlockEditor";
import { BlockPicker } from "@/features/book/BlockPicker";
import { TimeCapsuleSheet } from "@/features/book/TimeCapsuleSheet";

export function ChapterPage({ year }: { year: number }) {
  const chapter = useLiveQuery(() => db.bookChapters.where("year").equals(year).first(), [year]);
  const meta = CHAPTERS.find((item) => item.year === year);
  const showToast = useUi((state) => state.showToast);
  const [title, setTitle] = useState("");
  const [blocks, setBlocks] = useState<BookBlock[] | null>(null);
  const [capsuleOpen, setCapsuleOpen] = useState(false);
  const loadedId = useRef<string | null>(null);
  const snapshot = useRef("");

  useEffect(() => {
    if (!chapter || loadedId.current === chapter.id) return;
    loadedId.current = chapter.id;
    setTitle(chapter.title);
    setBlocks(chapter.blocks);
    snapshot.current = JSON.stringify({ title: chapter.title, blocks: chapter.blocks });
  }, [chapter]);

  useEffect(() => {
    if (!chapter || !blocks || loadedId.current !== chapter.id) return;
    const serial = JSON.stringify({ title, blocks });
    if (serial === snapshot.current) return;
    const timer = window.setTimeout(() => {
      snapshot.current = serial;
      void db.bookChapters.update(chapter.id, { title, blocks, lastEdited: Date.now() }).then(() => {
        showToast("Saqlandi");
      });
    }, 450);
    return () => window.clearTimeout(timer);
  }, [title, blocks, chapter, showToast]);

  async function add(type: "text" | "image" | "quote" | "letter" | "capsule") {
    if (!blocks) return;
    if (type === "capsule") {
      setCapsuleOpen(true);
      return;
    }
    if (type === "image") {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.onchange = () => {
        const file = input.files?.[0];
        if (!file) return;
        void compressImage(file)
          .then((src) => {
            setBlocks([...blocks, { id: uid(), type: "image", src, caption: "" }]);
          })
          .catch((error: unknown) => {
            showToast(error instanceof Error ? error.message : "Rasm qo'shilmadi");
          });
      };
      input.click();
      return;
    }
    if (type === "text") setBlocks([...blocks, { id: uid(), type: "text", text: "" }]);
    if (type === "quote") setBlocks([...blocks, { id: uid(), type: "quote", text: "", by: "" }]);
    if (type === "letter") setBlocks([...blocks, { id: uid(), type: "letter", text: "" }]);
  }

  async function createCapsule(input: { title: string; content: string; openAt: string }) {
    if (!blocks) return;
    const id = uid();
    await db.timeCapsules.add({
      id,
      title: input.title,
      content: input.content,
      openAt: input.openAt,
      createdAt: Date.now(),
      opened: false,
    });
    setBlocks([...blocks, { id: uid(), type: "capsule", capsuleId: id }]);
    showToast("Muhrlandi");
  }

  return (
    <div>
      <Header title={meta ? `${meta.ageLabel} yosh` : "Bob"} back />
      <div className="grid gap-4 px-4">
        {!chapter && <p className="text-sm text-dim">Ochilmoqda…</p>}
        {chapter && blocks && (
          <>
            <section className="rounded-card border border-gold/50 bg-surface px-4 py-6">
              <p className="text-xs tracking-widest text-dim uppercase">{year}-bob</p>
              <input
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                className="mt-1 w-full bg-transparent font-serif text-4xl text-gold outline-none"
              />
              <p className="mt-2 text-sm text-dim">
                {blocks.length} bet · {formatStamp(chapter.lastEdited)}
              </p>
            </section>
            {blocks.length === 0 && <p className="text-sm text-dim">Bu yil hali bo'sh. Birinchi betni yoz.</p>}
            <BlockEditor blocks={blocks} onChange={setBlocks} />
            <BlockPicker onPick={(type) => void add(type)} />
          </>
        )}
      </div>
      <TimeCapsuleSheet
        open={capsuleOpen}
        onClose={() => setCapsuleOpen(false)}
        onCreate={(input) => void createCapsule(input)}
      />
    </div>
  );
}
