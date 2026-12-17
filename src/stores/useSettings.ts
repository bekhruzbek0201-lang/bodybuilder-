import { create } from "zustand";
import { hashPin, isLegacyPin, pinWaitMs, recordPinFailure, resetPinFailures, verifyPin } from "@/lib/life/crypto";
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
  /** Verifies the PIN. Throttled after repeated failures; `silent` attempts are not counted (used only when length is unknown). */
  unlock: (pin: string, options?: { silent?: boolean }) => Promise<boolean>;
  lock: () => void;
  setDeferredPrompt: (event: BeforeInstall | null) => void;
  markReset: () => void;
}

let systemQuery: MediaQueryList | null = null;
function paint(theme: ThemeName) {
  const light = theme === "ivory" || (theme === "system" && window.matchMedia("(prefers-color-scheme: light)").matches);
  document.documentElement.classList.toggle("theme-ivory", light);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", light ? "#F5F1E6" : "#0A0A0B");
}
const onSystemChange = () => paint("system");
function applyTheme(theme: ThemeName) {
  paint(theme);
  systemQuery ??= window.matchMedia("(prefers-color-scheme: light)");
  systemQuery.removeEventListener("change", onSystemChange);
  if (theme === "system") systemQuery.addEventListener("change", onSystemChange);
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
    const theme: ThemeName = themeRow?.value === "ivory" || themeRow?.value === "system" ? themeRow.value : "dark";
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
  async unlock(pin, options) {
    const stored = get().pinHash;
    if (!stored) return true;
    if (pinWaitMs() > 0) return false;
    const ok = await verifyPin(pin, stored);
    if (!ok) {
      if (!options?.silent) recordPinFailure();
      return false;
    }
    resetPinFailures();
    if (isLegacyPin(stored)) {
      // Upgrade old unsalted SHA-256 PIN to salted PBKDF2 on first successful unlock.
      const upgraded = await hashPin(pin);
      await db.settings.put({ id: "pinHash", value: upgraded });
      set({ pinHash: upgraded });
    }
    set({ unlocked: true });
    return true;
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
