import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { BackupPanel } from "@/features/settings/BackupPanel";
import { CloudPanel } from "@/features/settings/CloudPanel";
import { PinSettings } from "@/features/settings/PinSettings";
import { NotifySettingsPanel } from "@/features/settings/NotifySettings";
import { DataProtection } from "@/features/settings/DataProtection";
import { useSettings } from "@/stores/useSettings";
import { useUi } from "@/stores/useUi";
import { setLang, useLang } from "@/lib/i18n";

export function SettingsPage() {
  const userName = useSettings((state) => state.userName);
  const dayOne = useSettings((state) => state.dayOneDate);
  const theme = useSettings((state) => state.theme);
  const setName = useSettings((state) => state.setName);
  const setDayOne = useSettings((state) => state.setDayOne);
  const setTheme = useSettings((state) => state.setTheme);
  const deferred = useSettings((state) => state.deferredPrompt);
  const showToast = useUi((state) => state.showToast);
  const lang = useLang();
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
          <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Mavzu">
            <Button role="radio" aria-checked={theme === "dark"} variant={theme === "dark" ? "primary" : "ghost"} onClick={() => void setTheme("dark")}>
              Tungi
            </Button>
            <Button role="radio" aria-checked={theme === "ivory"} variant={theme === "ivory" ? "primary" : "ghost"} onClick={() => void setTheme("ivory")}>
              Yorug'
            </Button>
            <Button role="radio" aria-checked={theme === "system"} variant={theme === "system" ? "primary" : "ghost"} onClick={() => void setTheme("system")}>
              Tizim
            </Button>
          </div>
        </Card>
        <Card className="grid gap-2 hover:shadow-none">
          <h2 className="font-serif text-2xl">Til</h2>
          <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Til">
            <Button role="radio" aria-checked={lang === "uz"} variant={lang === "uz" ? "primary" : "ghost"} onClick={() => setLang("uz")}>
              O'zbekcha
            </Button>
            <Button role="radio" aria-checked={lang === "en"} variant={lang === "en" ? "primary" : "ghost"} onClick={() => setLang("en")}>
              English
            </Button>
          </div>
          <p className="text-xs text-dim">English hozircha menyu va asosiy yorliqlar uchun. Asosiy til o'zbekcha.</p>
        </Card>
        <Card className="grid gap-3 hover:shadow-none" id="notify">
          <h2 className="font-serif text-2xl">Eslatmalar</h2>
          <NotifySettingsPanel />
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
        <Card className="grid gap-3 hover:shadow-none" id="protection">
          <h2 className="font-serif text-2xl">Ma'lumot himoyasi</h2>
          <DataProtection />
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
