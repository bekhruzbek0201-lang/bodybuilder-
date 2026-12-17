import { useState } from "react";
import { Delete } from "lucide-react";
import { useSettings } from "@/stores/useSettings";

export function PinLock() {
  const unlock = useSettings((state) => state.unlock);
  const [pin, setPin] = useState("");
  const [error, setError] = useState(false);

  async function push(digit: string) {
    const next = `${pin}${digit}`.slice(0, 6);
    setPin(next);
    setError(false);
    if (next.length >= 4) {
      const ok = await unlock(next);
      if (!ok && next.length === 6) {
        setError(true);
        setPin("");
      }
      if (!ok && next.length < 6) return;
      if (!ok) return;
    }
  }

  async function tryNow() {
    const ok = await unlock(pin);
    if (!ok) {
      setError(true);
      setPin("");
    }
  }

  return (
    <div className="shell flex min-h-dvh flex-col items-center justify-center px-6">
      <p className="text-xs tracking-widest text-gold uppercase">Muhrlangan</p>
      <h1 className="mt-2 font-serif text-4xl text-gold">Hayot kitobi</h1>
      <div className="mt-6 flex gap-2">
        {Array.from({ length: 6 }, (_, index) => (
          <span
            key={index}
            className={`size-2.5 rounded-full ${index < pin.length ? "bg-gold" : "bg-surface-2"}`}
          />
        ))}
      </div>
      {error && <p className="mt-3 text-sm text-danger">PIN noto'g'ri</p>}
      <div className="mt-8 grid w-full max-w-xs grid-cols-3 gap-3">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((digit) => (
          <button
            key={digit}
            type="button"
            onClick={() => void push(digit)}
            className="grid h-16 place-items-center rounded-card border border-line bg-surface font-serif text-2xl"
          >
            {digit}
          </button>
        ))}
        <button type="button" onClick={() => void tryNow()} className="grid h-16 place-items-center text-sm text-gold">
          Ochish
        </button>
        <button
          type="button"
          onClick={() => void push("0")}
          className="grid h-16 place-items-center rounded-card border border-line bg-surface font-serif text-2xl"
        >
          0
        </button>
        <button
          type="button"
          aria-label="O'chirish"
          onClick={() => setPin((value) => value.slice(0, -1))}
          className="grid h-16 place-items-center text-dim"
        >
          <Delete className="size-5" />
        </button>
      </div>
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
