import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BackupPanel } from "@/features/settings/BackupPanel";
import { CloudPanel } from "@/features/settings/CloudPanel";
import { PinSettings } from "@/features/settings/PinSettings";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";

export function SettingsPage() {
  const userName = useSettings((state) => state.userName);
  const dayOne = useSettings((state) => state.dayOneDate);
  const theme = useSettings((state) => state.theme);
  const setName = useSettings((state) => state.setName);
  const setDayOne = useSettings((state) => state.setDayOne);
  const setTheme = useSettings((state) => state.setTheme);
  const deferred = useSettings((state) => state.deferredPrompt);
  const showToast = useUi((state) => state.showToast);
  const [name, setLocalName] = useState(userName);
  const [date, setDate] = useState(dayOne);

  async function saveProfile() {
    await setName(name);
    await setDayOne(date);
    showToast("Saqlandi");
  }

  async function install() {
    if (deferred) {
      await deferred.prompt();
      showToast("O'rnatish so'raldi");
      return;
    }
    window.location.assign("/?install=1");
  }

  return (
    <div>
      <Header title="Sozlamalar" back />
      <div className="grid gap-4 px-4 pb-6">
        <Card className="grid gap-3 hover:shadow-none">
          <h2 className="font-serif text-2xl">Profil</h2>
          <Input label="Ism" value={name} onChange={(event) => setLocalName(event.target.value)} />
          <Input label="Birinchi kun" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <Button onClick={() => void saveProfile()}>Saqlash</Button>
        </Card>
        <Card className="hover:shadow-none">
          <h2 className="mb-3 font-serif text-2xl">Mavzu</h2>
          <div className="grid grid-cols-2 gap-2">
            <Button variant={theme === "dark" ? "primary" : "ghost"} onClick={() => void setTheme("dark")}>
              Tungi charm
            </Button>
            <Button variant={theme === "ivory" ? "primary" : "ghost"} onClick={() => void setTheme("ivory")}>
              Fil suyagi
            </Button>
          </div>
        </Card>
        <Card className="hover:shadow-none">
          <h2 className="mb-3 font-serif text-2xl">Qulf</h2>
          <PinSettings />
        </Card>
        <Card className="grid gap-3 hover:shadow-none" id="cloud">
          <h2 className="font-serif text-2xl">Bulutli nusxa</h2>
          <CloudPanel />
        </Card>
        <Card className="hover:shadow-none">
          <h2 className="mb-1 font-serif text-2xl">Fayl nusxa</h2>
          <p className="mb-3 text-sm text-dim">Qo'shimcha himoya: JSON faylni yuklab, o'zing saqla.</p>
          <BackupPanel />
        </Card>
        <Card className="hover:shadow-none">
          <h2 className="mb-2 font-serif text-2xl">Ilova</h2>
          <p className="mb-3 text-sm text-dim">
            Telefonga o'rnatish internet uzilganda ham ochilishi uchun. Safari'da Ulashish, keyin ekranga qo'shish.
          </p>
          <Button variant="ghost" onClick={() => void install()}>
            Telefonga o'rnatish
          </Button>
        </Card>
      </div>
    </div>
  );
}
