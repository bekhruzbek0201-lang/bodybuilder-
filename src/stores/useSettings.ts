import { create } from "zustand";
import { hashPin } from "@/lib/life/crypto";
import { db, uid } from "@/lib/life/db";
import { ensureSeed } from "@/lib/life/seed";
import { todayISO } from "@/lib/life/date";
import type { ThemeName } from "@/lib/life/types";

interface BeforeInstall extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

interface SettingsState {
  ready: boolean;
  onboarded: boolean;
  userName: string;
  dayOneDate: string;
  pinHash: string | null;
  unlocked: boolean;
  theme: ThemeName;
  deferredPrompt: BeforeInstall | null;
  hydrate: () => Promise<void>;
  completeOnboarding: (input: {
    userName: string;
    dayOneDate: string;
    pin: string | null;
  }) => Promise<void>;
  setTheme: (theme: ThemeName) => Promise<void>;
  setName: (userName: string) => Promise<void>;
  setDayOne: (dayOneDate: string) => Promise<void>;
  setPin: (pin: string) => Promise<void>;
  clearPin: () => Promise<void>;
  unlock: (pin: string) => Promise<boolean>;
  lock: () => void;
  setDeferredPrompt: (event: BeforeInstall | null) => void;
  markReset: () => void;
}

function applyTheme(theme: ThemeName) {
  document.documentElement.classList.toggle("theme-ivory", theme === "ivory");
}

export const useSettings = create<SettingsState>((set, get) => ({
  ready: false,
  onboarded: false,
  userName: "",
  dayOneDate: todayISO(),
  pinHash: null,
  unlocked: true,
  theme: "dark",
  deferredPrompt: null,
  async hydrate() {
    await ensureSeed();
    const meta = await db.meta.get("profile");
    const pin = await db.settings.get("pinHash");
    const themeRow = await db.settings.get("theme");
    const theme: ThemeName = themeRow?.value === "ivory" ? "ivory" : "dark";
    applyTheme(theme);
    const pinHash = typeof pin?.value === "string" && pin.value ? pin.value : null;
    set({
      ready: true,
      onboarded: Boolean(meta),
      userName: meta?.userName ?? "",
      dayOneDate: meta?.dayOneDate ?? todayISO(),
      pinHash,
      unlocked: !pinHash,
      theme,
    });
  },
  async completeOnboarding({ userName, dayOneDate, pin }) {
    const name = userName.trim() || "Do'stim";
    await db.meta.put({ id: "profile", userName: name, dayOneDate });
    let pinHash: string | null = null;
    if (pin) {
      pinHash = await hashPin(pin);
      await db.settings.put({ id: "pinHash", value: pinHash });
    }
    if ((await db.wallets.count()) === 0) {
      await db.wallets.bulkAdd([
        { id: uid(), name: "Naqd", balance: 0, currency: "UZS", color: "#D4AF37" },
        { id: uid(), name: "Karta", balance: 0, currency: "UZS", color: "#46A758" },
      ]);
    }
    if ((await db.goals.count()) === 0) {
      await db.goals.add({
        id: uid(),
        title: "15 yillik hayot",
        description: `${name} uchun yo'l xaritasi`,
        level: "15y",
        parentId: null,
        deadline: null,
        progress: 0,
        status: "active",
        createdAt: Date.now(),
      });
    }
    set({
      onboarded: true,
      userName: name,
      dayOneDate,
      pinHash,
      unlocked: true,
    });
  },
  async setTheme(theme) {
    applyTheme(theme);
    await db.settings.put({ id: "theme", value: theme });
    set({ theme });
  },
  async setName(userName) {
    const meta = await db.meta.get("profile");
    if (!meta) return;
    const name = userName.trim() || meta.userName;
    await db.meta.put({ ...meta, userName: name });
    set({ userName: name });
  },
  async setDayOne(dayOneDate) {
    const meta = await db.meta.get("profile");
    if (!meta) return;
    await db.meta.put({ ...meta, dayOneDate });
    set({ dayOneDate });
  },
  async setPin(pin) {
    const pinHash = await hashPin(pin);
    await db.settings.put({ id: "pinHash", value: pinHash });
    set({ pinHash, unlocked: true });
  },
  async clearPin() {
    await db.settings.delete("pinHash");
    set({ pinHash: null, unlocked: true });
  },
  async unlock(pin) {
    const hash = await hashPin(pin);
    const ok = hash === get().pinHash;
    if (ok) set({ unlocked: true });
    return ok;
  },
  lock() {
    if (get().pinHash) set({ unlocked: false });
  },
  setDeferredPrompt(event) {
    set({ deferredPrompt: event });
  },
  markReset() {
    applyTheme("dark");
    set({
      onboarded: false,
      userName: "",
      dayOneDate: todayISO(),
      pinHash: null,
      unlocked: true,
      theme: "dark",
    });
  },
}));
