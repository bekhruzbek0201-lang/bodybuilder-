import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { downloadBackup, exportBackup, resetDatabase, validateBackup, restoreBackup } from "@/lib/life/backup";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";

export function BackupPanel() {
  const showToast = useUi((state) => state.showToast);
  const markReset = useSettings((state) => state.markReset);
  const hydrate = useSettings((state) => state.hydrate);
  const [phrase, setPhrase] = useState("");
  const { confirm, dialog } = useConfirm();

  async function exportFile() {
    const data = await exportBackup();
    downloadBackup(data);
    showToast("Nusxa yuklandi");
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    try {
      const parsed: unknown = JSON.parse(await file.text());
      const data = validateBackup(parsed);
      const ok = await confirm({
        title: "Nusxani tiklash",
        body: "Hozirgi ma'lumot shu fayl bilan almashtiriladi.",
        confirmLabel: "Tiklash",
      });
      if (!ok) return;
      await restoreBackup(data);
      await hydrate();
      showToast("Tikladi");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Fayl yaroqsiz");
    }
  }

  async function reset() {
    if (phrase !== "O'CHIR") {
      showToast("Tasdiqlash uchun O'CHIR yoz");
      return;
    }
    const ok = await confirm({
      title: "Hammasini o'chirish",
      body: "Barcha vazifa, jurnal va kitob o'chadi. Nusxa olganingga ishonch hosil qil.",
    });
    if (!ok) return;
    await resetDatabase();
    markReset();
    setPhrase("");
    showToast("Tozalandi");
  }

  return (
    <div className="grid gap-3">
      <Button variant="ghost" onClick={() => void exportFile()}>
        JSON nusxa olish
      </Button>
      <label className="flex min-h-11 cursor-pointer items-center justify-center rounded-btn border border-line text-sm">
        Nusxani tiklash
        <input
          type="file"
          accept="application/json"
          className="hidden"
          onChange={(event) => {
            void onFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      <input
        value={phrase}
        onChange={(event) => setPhrase(event.target.value)}
        placeholder="O'CHIR"
        className="min-h-11 rounded-btn border border-line bg-surface-2 px-3 outline-none"
      />
      <Button variant="danger" onClick={() => void reset()}>
        Barcha ma'lumotni o'chirish
      </Button>
      {dialog}
    </div>
  );
}
