import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { pinWaitMs } from "@/lib/life/crypto";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";

export function PinSettings() {
  const pinHash = useSettings((state) => state.pinHash);
  const setPin = useSettings((state) => state.setPin);
  const clearPin = useSettings((state) => state.clearPin);
  const unlock = useSettings((state) => state.unlock);
  const showToast = useUi((state) => state.showToast);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");

  async function save() {
    if (!/^\d{4,6}$/.test(next)) {
      showToast("PIN 4–6 ta raqam");
      return;
    }
    if (pinHash) {
      const ok = await unlock(current);
      if (!ok) {
        showToast(pinWaitMs() > 0 ? "Ko'p urinish, biroz kut" : "Joriy PIN noto'g'ri");
        return;
      }
    }
    await setPin(next);
    setCurrent("");
    setNext("");
    showToast("Saqlandi");
  }

  return (
    <div className="grid gap-3">
      <p className="text-sm text-dim">{pinHash ? "PIN o'rnatilgan" : "PIN yo'q — kitob ochiq"}</p>
      <p className="text-xs text-dim">
        PIN tuzlangan PBKDF2 bilan saqlanadi, 5 ta noto'g'ri urinishdan keyin kutish vaqti qo'yiladi. PIN — ekran qulfi, u ma'lumotlarni shifrlamaydi.
      </p>
      {pinHash && (
        <Input
          label="Joriy PIN"
          inputMode="numeric"
          type="password"
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
        />
      )}
      <Input
        label="Yangi PIN"
        inputMode="numeric"
        type="password"
        value={next}
        onChange={(event) => setNext(event.target.value)}
      />
      <Button onClick={() => void save()}>PIN saqlash</Button>
      {pinHash && (
        <Button
          variant="danger"
          onClick={() => {
            void (async () => {
              if (pinHash && !(await unlock(current))) {
                showToast("Joriy PIN noto'g'ri");
                return;
              }
              await clearPin();
              showToast("PIN olib tashlandi");
            })();
          }}
        >
          PINni o'chirish
        </Button>
      )}
    </div>
  );
}
