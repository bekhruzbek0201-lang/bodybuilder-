import { Cloud, CloudOff, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useConfirm } from "@/components/ui/ConfirmDialog";
import { Input } from "@/components/ui/Input";
import { formatStamp } from "@/lib/life/date";
import {
  downloadAndRestore,
  fetchRemoteMeta,
  readCloud,
  uploadNow,
  writeCloud,
  type CloudState,
  type RemoteMeta,
} from "@/lib/life/cloud";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";

export function useCloudState(): CloudState | null {
  const [state, setState] = useState<CloudState | null>(() =>
    typeof window === "undefined" ? null : readCloud(),
  );
  useEffect(() => {
    const sync = () => setState(readCloud());
    window.addEventListener("15yil-cloud", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("15yil-cloud", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);
  return state;
}

export function CloudPanel() {
  const state = useCloudState();
  const showToast = useUi((s) => s.showToast);
  const hydrate = useSettings((s) => s.hydrate);
  const [phrase, setPhrase] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [remote, setRemote] = useState<RemoteMeta | null | undefined>(undefined);
  const [mode, setMode] = useState<"new" | "restore">("new");
  const { confirm, dialog } = useConfirm();

  useEffect(() => {
    if (!state) return;
    let alive = true;
    void fetchRemoteMeta(state.phrase)
      .then((meta) => alive && setRemote(meta))
      .catch(() => alive && setRemote(null));
    return () => {
      alive = false;
    };
  }, [state]);

  async function enable() {
    const value = phrase.trim();
    if (value.length < 8) return showToast("Kalit so'z kamida 8 belgi");
    if (value !== repeat.trim()) return showToast("Kalit so'zlar bir xil emas");
    setBusy(true);
    try {
      const existing = await fetchRemoteMeta(value);
      if (existing) {
        const ok = await confirm({
          title: "Bulutda nusxa bor",
          body: "Bu kalit so'z bilan avval saqlangan nusxa topildi. Uni shu qurilmadagi ma'lumot bilan almashtiraymi? Tiklamoqchi bo'lsang, Bekor qil va \"Boshqa qurilmadan tiklash\"ni tanla.",
          confirmLabel: "Almashtirish",
        });
        if (!ok) return;
      }
      const meta = await uploadNow(value);
      writeCloud({ phrase: value, lastSync: meta.updatedAt, auto: true });
      setPhrase("");
      setRepeat("");
      showToast("Bulut yoqildi");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xato");
    } finally {
      setBusy(false);
    }
  }

  async function restoreFrom(value: string, keep: boolean) {
    setBusy(true);
    try {
      const ok = await confirm({
        title: "Bulutdan tiklash",
        body: "Shu qurilmadagi hozirgi ma'lumot bulutdagi nusxa bilan almashtiriladi.",
        confirmLabel: "Tiklash",
      });
      if (!ok) return;
      const meta = await downloadAndRestore(value);
      if (keep) writeCloud({ phrase: value, lastSync: meta.updatedAt, auto: true });
      await hydrate();
      setPhrase("");
      showToast("Tiklandi");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xato");
    } finally {
      setBusy(false);
    }
  }

  async function saveNow() {
    if (!state) return;
    setBusy(true);
    try {
      const meta = await uploadNow(state.phrase);
      writeCloud({ ...state, lastSync: meta.updatedAt });
      setRemote(meta);
      showToast("Bulutga saqlandi");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Xato");
    } finally {
      setBusy(false);
    }
  }

  async function disconnect() {
    const ok = await confirm({
      title: "Bulutni uzish",
      body: "Bu qurilma bulutga saqlashni to'xtatadi. Bulutdagi nusxa o'chmaydi — kalit so'z bilan keyin qayta ulanish mumkin.",
      confirmLabel: "Uzish",
    });
    if (ok) writeCloud(null);
  }

  if (state) {
    const newerRemote = remote && remote.updatedAt > state.lastSync + 1000;
    return (
      <div className="grid gap-3">
        <div className="flex items-start gap-3 rounded-btn border border-success/40 bg-surface-2 p-3">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-success" />
          <div className="text-sm">
            <p>Bulut yoqilgan · shifrlangan</p>
            <p className="text-dim">
              Oxirgi saqlash: {state.lastSync ? formatStamp(state.lastSync) : "hali yo'q"}
              {remote?.stats?.days !== undefined && ` · ${remote.stats.days} kun`}
            </p>
          </div>
        </div>
        {newerRemote && (
          <p className="rounded-btn border border-gold/50 p-3 text-sm">
            Bulutda boshqa qurilmadan yangiroq nusxa bor ({formatStamp(remote.updatedAt)}). Avto-saqlash uni
            ustidan yozmaydi.
          </p>
        )}
        <Button disabled={busy} onClick={() => void saveNow()}>
          <Cloud className="size-4" />
          Hozir bulutga saqlash
        </Button>
        <Button variant="ghost" disabled={busy} onClick={() => void restoreFrom(state.phrase, true)}>
          Bulutdan tiklash
        </Button>
        <label className="flex min-h-11 items-center justify-between gap-3 text-sm">
          <span>Avtomatik saqlash (har 6 soatda va ilovadan chiqqanda)</span>
          <input
            type="checkbox"
            checked={state.auto}
            onChange={(event) => writeCloud({ ...state, auto: event.target.checked })}
            className="size-5 accent-[var(--gold)]"
          />
        </label>
        <Button variant="quiet" disabled={busy} onClick={() => void disconnect()}>
          <CloudOff className="size-4" />
          Bu qurilmada uzish
        </Button>
        {dialog}
      </div>
    );
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-dim">
        15 yillik kitobing faqat bitta telefonda turishi xavfli. Kalit so'z o'ylab top: ma'lumot shu qurilmada
        shifrlanadi, bulutga faqat shifrlangan nusxa ketadi. Kalit so'zni unutsang, nusxani hech kim ocha olmaydi —
        uni qog'ozga yozib qo'y.
      </p>
      <div className="grid grid-cols-2 gap-2">
        <Button variant={mode === "new" ? "primary" : "ghost"} onClick={() => setMode("new")}>
          Yangi bulut
        </Button>
        <Button variant={mode === "restore" ? "primary" : "ghost"} onClick={() => setMode("restore")}>
          Tiklash
        </Button>
      </div>
      <Input
        label="Kalit so'z"
        type="password"
        autoComplete="new-password"
        value={phrase}
        onChange={(event) => setPhrase(event.target.value)}
        placeholder="Kamida 8 belgi"
      />
      {mode === "new" ? (
        <>
          <Input
            label="Kalit so'zni takrorla"
            type="password"
            autoComplete="new-password"
            value={repeat}
            onChange={(event) => setRepeat(event.target.value)}
          />
          <Button disabled={busy} onClick={() => void enable()}>
            <Cloud className="size-4" />
            {busy ? "Saqlanmoqda…" : "Bulutni yoqish"}
          </Button>
        </>
      ) : (
        <Button disabled={busy || phrase.trim().length < 8} onClick={() => void restoreFrom(phrase.trim(), true)}>
          {busy ? "Tiklanmoqda…" : "Boshqa qurilmadan tiklash"}
        </Button>
      )}
      {dialog}
    </div>
  );
}
