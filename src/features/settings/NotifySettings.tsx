import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { loadNotify, notifySupported, saveNotify, tick, type NotifySettings } from "@/lib/life/notify";
import { useUi } from "@/stores/useUi";

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3">
      <span>{label}</span>
      <input type="checkbox" className="size-5 accent-[var(--gold)]" checked={checked} onChange={(event) => onChange(event.target.checked)} />
    </label>
  );
}

export function NotifySettingsPanel() {
  const showToast = useUi((state) => state.showToast);
  const [settings, setSettings] = useState<NotifySettings>(loadNotify);
  const [permission, setPermission] = useState(notifySupported() ? Notification.permission : "denied");
  const supported = notifySupported();

  function update(patch: Partial<NotifySettings>) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveNotify(next);
  }

  async function enable(value: boolean) {
    if (!value) {
      update({ enabled: false });
      return;
    }
    const result = Notification.permission === "granted" ? "granted" : await Notification.requestPermission();
    setPermission(result);
    if (result !== "granted") {
      showToast("Brauzer ruxsat bermadi");
      return;
    }
    update({ enabled: true });
    void tick();
    showToast("Eslatmalar yoqildi");
  }

  if (!supported) return <p className="text-sm text-dim">Bu brauzer bildirishnomalarni qo'llab-quvvatlamaydi.</p>;

  return (
    <div className="grid gap-2 text-sm">
      <p className="text-dim">
        Eslatmalar faqat siz tanlaganlar bo'yicha, tinch soatlarda yuborilmaydi. Ilova veb-ilova bo'lgani uchun ular faqat ilova ochiq yoki yaqinda
        ochilgan paytda ishlaydi.
      </p>
      <Toggle label="Eslatmalarni yoqish" checked={settings.enabled && permission === "granted"} onChange={(value) => void enable(value)} />
      {permission === "denied" && <p className="text-dim">Ruxsat brauzer sozlamalarida o'chirilgan.</p>}
      {settings.enabled && permission === "granted" && (
        <div className="grid gap-2 border-t border-line pt-2">
          <Toggle label="Taqvim voqealari" checked={settings.events} onChange={(events) => update({ events })} />
          <Toggle label="Odat eslatmalari" checked={settings.habits} onChange={(habits) => update({ habits })} />
          <Toggle label="Yakshanba: haftalik ko'rib chiqish" checked={settings.weekly} onChange={(weekly) => update({ weekly })} />
          <div className="grid grid-cols-2 gap-2">
            <Input label="Ertalabki reja" type="time" value={settings.morning ?? ""} onChange={(event) => update({ morning: event.target.value || null })} />
            <Input label="Kechki kundalik" type="time" value={settings.evening ?? ""} onChange={(event) => update({ evening: event.target.value || null })} />
            <Input label="Tinch soat boshi" type="time" value={settings.quietFrom} onChange={(event) => update({ quietFrom: event.target.value || "23:00" })} />
            <Input label="Tinch soat oxiri" type="time" value={settings.quietTo} onChange={(event) => update({ quietTo: event.target.value || "07:00" })} />
          </div>
          <Input
            label="Kuniga ko'pi bilan"
            type="number"
            min={1}
            max={20}
            value={settings.cap}
            onChange={(event) => update({ cap: Math.min(20, Math.max(1, Number(event.target.value) || 1)) })}
          />
          <Button
            variant="ghost"
            onClick={() =>
              void navigator.serviceWorker?.getRegistration().then((registration) => {
                const options = { body: "Eslatmalar ishlayapti.", icon: "/icons/icon-192.png" };
                if (registration) return registration.showNotification("15 Yil", options);
                new Notification("15 Yil", options);
              })
            }
          >
            Sinov eslatmasi
          </Button>
        </div>
      )}
    </div>
  );
}
