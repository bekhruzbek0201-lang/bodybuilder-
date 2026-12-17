import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Sheet } from "@/components/ui/Sheet";
import { Textarea } from "@/components/ui/Textarea";
import { addISO, todayISO } from "@/lib/life/date";

export function TimeCapsuleSheet({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (input: { title: string; content: string; openAt: string }) => void;
}) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [openAt, setOpenAt] = useState(addISO(todayISO(), 365));

  return (
    <Sheet open={open} onClose={onClose} title="Vaqt kapsulasi">
      <div className="grid gap-3 pb-3">
        <Input label="Sarlavha" value={title} onChange={(event) => setTitle(event.target.value)} />
        <Textarea
          label="Kelajakdagi o'zingga"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          className="font-hand text-2xl"
        />
        <Input label="Ochiladigan kun" type="date" value={openAt} onChange={(event) => setOpenAt(event.target.value)} />
        <Button
          full
          onClick={() => {
            if (!title.trim() || !content.trim() || !openAt) return;
            onCreate({ title: title.trim(), content: content.trim(), openAt });
            setTitle("");
            setContent("");
            onClose();
          }}
        >
          Muhrlash
        </Button>
      </div>
    </Sheet>
  );
}
