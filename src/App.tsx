import { Outlet } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/layout/AppShell";
import { Onboarding } from "@/features/onboarding/Onboarding";
import { PinLock, Splash } from "@/features/onboarding/PinLock";
import { useSettings } from "@/stores/useSettings";
import { autoSync, readCloud } from "@/lib/life/cloud";

export function App() {
  const ready = useSettings((state) => state.ready);
  const onboarded = useSettings((state) => state.onboarded);
  const pinHash = useSettings((state) => state.pinHash);
  const unlocked = useSettings((state) => state.unlocked);
  const hydrate = useSettings((state) => state.hydrate);
  const setDeferredPrompt = useSettings((state) => state.setDeferredPrompt);

  useEffect(() => {
    void hydrate();
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as never);
    };
    window.addEventListener("beforeinstallprompt", onPrompt);
    return () => window.removeEventListener("beforeinstallprompt", onPrompt);
  }, [hydrate, setDeferredPrompt]);

  const active = ready && onboarded && (!pinHash || unlocked);
  useEffect(() => {
    if (!active) return;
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
