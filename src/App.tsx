import { Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Onboarding } from "@/features/onboarding/Onboarding";
import { PinLock, Splash } from "@/features/onboarding/PinLock";
import { useSettings } from "@/stores/useSettings";
import { autoSync, readCloud } from "@/lib/life/cloud";
import { startNotifier } from "@/lib/life/notify";
import { recoverDrafts } from "@/lib/life/drafts";
import { dailySnapshot, requestPersistence } from "@/lib/life/snapshots";

const LOCK_AFTER_MS = 5 * 60 * 1000;

export function App() {
  const ready = useSettings((state) => state.ready);
  const onboarded = useSettings((state) => state.onboarded);
  const pinHash = useSettings((state) => state.pinHash);
  const unlocked = useSettings((state) => state.unlocked);
  const hydrate = useSettings((state) => state.hydrate);
  const setDeferredPrompt = useSettings((state) => state.setDeferredPrompt);
  const lock = useSettings((state) => state.lock);

  useEffect(() => {
    void hydrate();
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as never);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    if (import.meta.env.PROD && "serviceWorker" in navigator) {
      void navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => undefined);
    }
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [hydrate, setDeferredPrompt]);

  // Auto-lock: after 5 minutes in background or 10 minutes without interaction.
  useEffect(() => {
    if (!pinHash || !unlocked) return;
    let hiddenAt = 0;
    let idle = window.setTimeout(lock, 2 * LOCK_AFTER_MS);
    const touch = () => {
      window.clearTimeout(idle);
      idle = window.setTimeout(lock, 2 * LOCK_AFTER_MS);
    };
    const onVisibility = () => {
      if (document.visibilityState === "hidden") hiddenAt = Date.now();
      else if (hiddenAt && Date.now() - hiddenAt > LOCK_AFTER_MS) lock();
    };
    const events = ["pointerdown", "keydown", "scroll"] as const;
    for (const name of events) window.addEventListener(name, touch, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(idle);
      for (const name of events) window.removeEventListener(name, touch);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [pinHash, unlocked, lock]);

  const active = ready && onboarded && (!pinHash || unlocked);
  useEffect(() => {
    if (!active) return;
    void requestPersistence().catch(() => undefined);
    void recoverDrafts()
      .catch(() => 0)
      .then(() => dailySnapshot())
      .catch(() => undefined);
    const stopNotifier = startNotifier();
    const run = (force = false) => void autoSync(force).catch(() => undefined);
    run();
    const timer = window.setInterval(() => run(), 30 * 60 * 1000);
    const onHide = () => {
      if (document.visibilityState !== "hidden") return;
      const state = readCloud();
      if (state && Date.now() - state.lastSync > 10 * 60 * 1000) run(true);
    };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onHide);
      stopNotifier();
    };
  }, [active]);

  if (!ready) return <Splash />;
  if (!onboarded) return <Onboarding />;
  if (pinHash && !unlocked) return <PinLock />;
  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
