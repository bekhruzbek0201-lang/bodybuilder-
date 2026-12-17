import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { LAST_EXPORT_KEY, resetDatabase, wipeEverything } from "@/lib/life/backup";
import { deleteCloud, readCloud, writeCloud } from "@/lib/life/cloud";
import { listSnapshots, restoreSnapshot, saveSnapshot, SNAPSHOTS_CHANGED, storageEstimate, type Snapshot } from "@/lib/life/snapshots";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";

type SnapMeta = Omit<Snapshot, "data">;

const REASON: Record<string, string> = { daily: "Kunlik", restore: "Tiklashdan oldin", reset: "Tozalashdan oldin", manual: "Qo'lda" };

function size(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

export function DataProtection() {
  const showToast = useUi((state) => state.showToast);
  const hydrate = useSettings((state) => state.hydrate);
  const markReset = useSettings((state) => state.markReset);
  const { confirm, dialog } = useConfirm();
  const [snaps, setSnaps] = useState<SnapMeta[]>([]);
  const [estimate, setEstimate] = useState<Awaited<ReturnType<typeof storageEstimate>>>(null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const lastExport = Number(localStorage.getItem(LAST_EXPORT_KEY) || 0);
  const cloud = readCloud();
  const lastSafe = Math.max(lastExport, cloud?.lastSync ?? 0);
  const staleDays = lastSafe ? Math.floor((Date.now() - lastSafe) / 86400000) : null;

  async function refresh() {
    setSnaps(await listSnapshots().catch(() => []));
    setEstimate(await storageEstimate().catch(() => null));
  }

  useEffect(() => {
    void refresh();
    const onChange = () => void refresh();
    window.addEventListener(SNAPSHOTS_CHANGED, onChange);
    return () => window.removeEventListener(SNAPSHOTS_CHANGED, onChange);
  }, []);

  async function snapshotNow() {
    await saveSnapshot("manual");
    await refresh();
    showToast("Himoya nusxasi saqlandi");
  }

  async function restore(snap: SnapMeta) {
    const total = Object.values(snap.counts).reduce((a, b) => a + b, 0);
    const ok = await confirm({
      title: "Nusxadan tiklash",
      body: `${new Date(snap.createdAt).toLocaleString("uz")} holatiga (${total} ta yozuv) qaytiladi. Hozirgi holat ham avval nusxa sifatida saqlanadi.`,
      confirmLabel: "Tiklash",
      danger: false,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await restoreSnapshot(snap.id);
      await hydrate();
      await refresh();
      showToast("Tiklandi");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Tiklab bo'lmadi");
    } finally {
      setBusy(false);
    }
  }

  async function clearData() {
    const ok = await confirm({
      title: "Ma'lumotlarni tozalash",
      body: "Barcha yozuvlar o'chadi, lekin shu qurilmada himoya nusxasi qoladi va undan qaytarish mumkin.",
      confirmLabel: "Tozalash",
    });
    if (!ok) return;
    await resetDatabase();
    markReset();
    showToast("Tozalandi. Himoya nusxasi saqlandi.");
  }

  async function wipeAll() {
    if (typed.trim().toUpperCase() !== "O'CHIR") {
      showToast("Tasdiqlash uchun O'CHIR deb yoz");
      return;
    }
    const ok = await confirm({
      title: "Hammasini butunlay o'chirish",
      body: cloud
        ? "Qurilmadagi barcha ma'lumot, himoya nusxalari va bulutdagi shifrlangan nusxa o'chadi. Buni qaytarib bo'lmaydi."
        : "Qurilmadagi barcha ma'lumot va himoya nusxalari o'chadi. Buni qaytarib bo'lmaydi.",
    });
    if (!ok) return;
    setBusy(true);
    try {
      if (cloud) {
        await deleteCloud(cloud.phrase);
        writeCloud(null);
      }
      await wipeEverything();
      if ("serviceWorker" in navigator) {
        for (const registration of await navigator.serviceWorker.getRegistrations()) await registration.unregister();
      }
      markReset();
      showToast("Hammasi o'chirildi");
    } catch (error) {
      showToast(error instanceof Error ? `To'xtatildi: ${error.message}` : "O'chirib bo'lmadi");
    } finally {
      setBusy(false);
      setTyped("");
    }
  }

  return (
    <div className="grid gap-4 text-sm">
      <p className="text-dim">
        Ma'lumot avvalo shu qurilmada saqlanadi. Har kuni bir marta avtomatik himoya nusxasi olinadi (oxirgi 7 tasi). Ular brauzer ma'lumotlari
        tozalansa yo'qoladi, shuning uchun bulut yoki fayl nusxasi ham kerak.
      </p>
      {staleDays === null ? (
        <p className="rounded-btn border border-gold/40 p-3">Hali tashqi nusxa olinmagan. Bulutli nusxani yoq yoki JSON fayl yukla.</p>
      ) : staleDays >= 7 ? (
        <p className="rounded-btn border border-gold/40 p-3">Oxirgi tashqi nusxa {staleDays} kun oldin olingan.</p>
      ) : (
        <p className="text-dim">Oxirgi tashqi nusxa: {new Date(lastSafe).toLocaleString("uz")}</p>
      )}
      {estimate && (
        <p className="text-dim">
          Band joy: {size(estimate.usage)} / {size(estimate.quota)}. Doimiy saqlash: {estimate.persisted ? "yoqilgan" : "brauzer hali ruxsat bermagan"}.
        </p>
      )}
      <div className="grid gap-2">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">Himoya nusxalari</h3>
          <Button variant="quiet" onClick={() => void snapshotNow()}>
            Hozir saqlash
          </Button>
        </div>
        {snaps.length === 0 && <p className="text-dim">Hali nusxa yo'q.</p>}
        <ul className="grid gap-2">
          {snaps.map((snap) => (
            <li key={snap.id} className="flex items-center justify-between gap-2 rounded-btn border border-line p-2">
              <span>
                {new Date(snap.createdAt).toLocaleString("uz")}
                <span className="block text-xs text-dim">
                  {REASON[snap.reason] ?? snap.reason} · {Object.values(snap.counts).reduce((a, b) => a + b, 0)} yozuv · {size(snap.size)}
                </span>
              </span>
              <Button variant="ghost" disabled={busy} onClick={() => void restore(snap)}>
                Tiklash
              </Button>
            </li>
          ))}
        </ul>
      </div>
      <div className="grid gap-2 border-t border-line pt-3">
        <Button variant="ghost" onClick={() => void clearData()}>
          Ma'lumotlarni tozalash (qaytarsa bo'ladi)
        </Button>
        <label className="grid gap-1 text-dim">
          Butunlay o'chirish uchun O'CHIR deb yoz
          <input
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            placeholder="O'CHIR"
            aria-label="Tasdiqlash so'zi"
            className="min-h-11 rounded-btn border border-line bg-surface-2 px-3 text-text outline-none focus:border-gold"
          />
        </label>
        <Button variant="danger" disabled={busy} onClick={() => void wipeAll()}>
          Hammasini butunlay o'chirish
        </Button>
      </div>
      {dialog}
    </div>
  );
}
