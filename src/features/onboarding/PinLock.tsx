import { useEffect, useState } from "react";
import { Delete } from "lucide-react";
import { pinLength, pinWaitMs } from "@/lib/life/crypto";
import { useSettings } from "@/stores/useSettings";

export function PinLock() {
  const unlock = useSettings((state) => state.unlock);
  const pinHash = useSettings((state) => state.pinHash);
  const known = pinLength(pinHash);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(() => pinWaitMs());

  useEffect(() => {
    if (wait <= 0) return;
    const timer = window.setInterval(() => setWait(pinWaitMs()), 1000);
    return () => window.clearInterval(timer);
  }, [wait]);

  async function attempt(value: string) {
    setBusy(true);
    const ok = await unlock(value);
    setBusy(false);
    if (!ok) {
      setError(true);
      setPin("");
      setWait(pinWaitMs());
    }
  }

  async function push(digit: string) {
    if (busy || wait > 0) return;
    const next = `${pin}${digit}`.slice(0, 6);
    setPin(next);
    setError(false);
    if (known ? next.length === known : next.length === 6) await attempt(next);
  }

  const seconds = Math.ceil(wait / 1000);
  return (
    <div className="shell flex min-h-dvh flex-col items-center justify-center px-6">
      <p className="text-xs tracking-widest text-gold uppercase">Muhrlangan</p>
      <h1 className="mt-2 font-serif text-4xl text-gold">Hayot kitobi</h1>
      <div className="mt-6 flex gap-2" aria-label={`${pin.length} ta raqam kiritildi`}>
        {Array.from({ length: known ?? 6 }, (_, index) => (
          <span key={index} className={`size-2.5 rounded-full ${index < pin.length ? "bg-gold" : "bg-surface-2"}`} />
        ))}
      </div>
      <p role="status" aria-live="polite" className="mt-3 min-h-5 text-sm text-danger">
        {wait > 0 ? `Ko'p urinish. ${seconds} soniyadan keyin qayta urin.` : error ? "PIN noto'g'ri" : busy ? <span className="text-dim">Tekshirilmoqda…</span> : ""}
      </p>
      <div className="mt-6 grid w-full max-w-xs grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={wait > 0}
            onClick={() => void push(digit)}
            className="grid h-16 place-items-center rounded-card border border-line bg-surface font-serif text-2xl disabled:opacity-40"
          >
            {digit}
          </button>
        ))}
        <button
          type="button"
          disabled={wait > 0 || pin.length < 4 || busy}
          onClick={() => void attempt(pin)}
          className="grid h-16 place-items-center text-sm text-gold disabled:opacity-40"
        >
          Ochish
        </button>
        <button
          type="button"
          disabled={wait > 0}
          onClick={() => void push("0")}
          className="grid h-16 place-items-center rounded-card border border-line bg-surface font-serif text-2xl disabled:opacity-40"
        >
          0
        </button>
        <button type="button" aria-label="O'chirish" onClick={() => setPin((value) => value.slice(0, -1))} className="grid h-16 place-items-center text-dim">
          <Delete className="size-5" />
        </button>
      </div>
      <p className="mt-8 max-w-xs text-center text-xs text-dim">
        PIN shu qurilmada ekranni qulflaydi. U ma'lumotlarni shifrlamaydi — qurilmang ham parol bilan himoyalangan bo'lsin.
      </p>
    </div>
  );
}

export function Splash() {
  return (
    <div className="shell grid min-h-dvh place-items-center">
      <div className="text-center">
        <p className="font-serif text-7xl text-gold">15</p>
        <p className="mt-2 text-sm tracking-widest text-dim uppercase">Hayot kitobi</p>
      </div>
    </div>
  );
}
