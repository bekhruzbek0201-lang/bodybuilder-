import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { backupCounts, downloadBackup, exportBackup, validateBackup, restoreBackup } from "@/lib/life/backup";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";

export function BackupPanel() {
  const showToast = useUi((state) => state.showToast);
  const hydrate = useSettings((state) => state.hydrate);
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
        body: `Fayl ${new Date(data.exportedAt).toLocaleString("uz")} da olingan: ${Object.values(backupCounts(data)).reduce((a, b) => a + b, 0)} ta yozuv. Hozirgi ma'lumot almashtiriladi; undan oldin qurilmada himoya nusxasi saqlanadi.`,
        confirmLabel: "Tiklash",
      });
      if (!ok) return;
      await restoreBackup(data);
      await hydrate();
      showToast("Tiklandi");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Fayl yaroqsiz");
    }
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
      {dialog}
    </div>
  );
}
