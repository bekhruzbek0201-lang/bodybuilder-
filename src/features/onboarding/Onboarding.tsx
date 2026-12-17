import { AnimatePresence, motion } from "framer-motion";
import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { todayISO } from "@/lib/life/date";
import { useSettings } from "@/stores/useSettings";
import { downloadAndRestore, writeCloud } from "@/lib/life/cloud";

export function Onboarding() {
  const complete = useSettings((state) => state.completeOnboarding);
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [dayOne, setDayOne] = useState(todayISO());
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [restoreOpen, setRestoreOpen] = useState(false);
  const [phrase, setPhrase] = useState("");
  const [busy, setBusy] = useState(false);
  const hydrate = useSettings((state) => state.hydrate);

  async function restore() {
    setBusy(true);
    setError("");
    try {
      const meta = await downloadAndRestore(phrase.trim());
      writeCloud({ phrase: phrase.trim(), lastSync: meta.updatedAt, auto: true });
      await hydrate();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tiklab bo'lmadi");
    } finally {
      setBusy(false);
    }
  }

  async function finish(withPin: boolean) {
    if (withPin && !/^\d{4,6}$/.test(pin)) {
      setError("PIN 4–6 ta raqam bo'lsin");
      return;
    }
    await complete({ userName: name, dayOneDate: dayOne, pin: withPin ? pin : null });
  }

  return (
    <div className="shell flex min-h-dvh flex-col justify-between px-6 py-10">
      <div>
        <p className="text-xs tracking-widest text-gold uppercase">15 yil</p>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
          >
            {step === 0 && (
              <div className="mt-8">
                <h1 className="font-serif text-5xl leading-tight text-gold">Hayot kitobi</h1>
                <p className="mt-4 text-dim">
                  Bu sening 15 yillik kitobing. Hech kim o'qimaydi — faqat sen. Har kuni bir bet.
                </p>
                <ul className="mt-8 grid gap-3 text-sm">
                  <li className="border-l-2 border-gold pl-3">Har kun, hafta, oy va yil — aniq reja va halol sharh</li>
                  <li className="border-l-2 border-gold pl-3">Har bir kuning o'zi yozilib qoladi: vazifa, odat, kayfiyat, rasm</li>
                  <li className="border-l-2 border-gold pl-3">"Shu kuni" xotiralari — yillar o'tib bugunni qayta o'qiysan</li>
                  <li className="border-l-2 border-gold pl-3">Shifrlangan bulutli nusxa — telefon almashsa ham yo'qolmaydi</li>
                </ul>
                {restoreOpen && (
                  <div className="mt-8 grid gap-3 rounded-card border border-line bg-surface p-4">
                    <p className="text-sm text-dim">Avval bulutni yoqqan bo'lsang, kalit so'zingni kirit.</p>
                    <Input
                      type="password"
                      value={phrase}
                      onChange={(event) => setPhrase(event.target.value)}
                      placeholder="Kalit so'z"
                    />
                    {error && <p className="text-sm text-danger">{error}</p>}
                    <Button full disabled={busy || phrase.trim().length < 8} onClick={() => void restore()}>
                      {busy ? "Tiklanmoqda…" : "Bulutdan tiklash"}
                    </Button>
                  </div>
                )}
              </div>
            )}
            {step === 1 && (
              <div className="mt-8 grid gap-4">
                <h1 className="font-serif text-4xl text-gold">Seni nima deb chaqiray?</h1>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Isming" />
              </div>
            )}
            {step === 2 && (
              <div className="mt-8 grid gap-4">
                <h1 className="font-serif text-4xl text-gold">15 yil qachondan?</h1>
                <p className="text-sm text-dim">Hisoblagich shu kundan yuradi. 5475 kun.</p>
                <Input type="date" value={dayOne} onChange={(event) => setDayOne(event.target.value)} />
              </div>
            )}
            {step === 3 && (
              <div className="mt-8 grid gap-4">
                <h1 className="font-serif text-4xl text-gold">Kitobni qulflaymizmi?</h1>
                <p className="text-sm text-dim">Ixtiyoriy. 4–6 raqam. Qurilmada saqlanadi.</p>
                <Input
                  inputMode="numeric"
                  type="password"
                  value={pin}
                  onChange={(event) => setPin(event.target.value)}
                  placeholder="PIN"
                />
                {error && <p className="text-sm text-danger">{error}</p>}
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      <div className="grid gap-2">
        {step < 3 && (
          <Button
            full
            onClick={() => {
              if (step === 1 && !name.trim()) return;
              if (step === 2 && !dayOne) return;
              setStep(step + 1);
            }}
          >
            {step === 0 ? "Boshlash" : "Keyingi"}
          </Button>
        )}
        {step === 0 && !restoreOpen && (
          <Button variant="quiet" full onClick={() => setRestoreOpen(true)}>
            Avval foydalanganman — bulutdan tiklash
          </Button>
        )}
        {step === 3 && (
          <>
            <Button full onClick={() => void finish(true)}>
              Qulf bilan kirish
            </Button>
            <Button variant="quiet" full onClick={() => void finish(false)}>
              Hozircha shart emas
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
