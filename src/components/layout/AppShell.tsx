import { useRouterState } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect, type ReactNode } from "react";
import { BottomNav } from "@/components/layout/BottomNav";
import { GlobalSheets } from "@/components/layout/GlobalSheets";
import { QuickAdd } from "@/components/layout/QuickAdd";
import { SearchDialog } from "@/components/layout/SearchDialog";
import { Sidebar } from "@/components/layout/Sidebar";
import { useT } from "@/lib/i18n";
import { ToastViewport } from "@/components/ui/Toast";
import { useUi } from "@/stores/useUi";

export function AppShell({ children }: { children: ReactNode }) {
  const path = useRouterState({ select: (state) => state.location.pathname });
  const setSearchOpen = useUi((state) => state.setSearchOpen);
  const t = useT();

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [setSearchOpen]);

  return (
    <div className="shell">
      <a href="#main" className="skip-link">
        {t("Asosiy tarkibga o'tish")}
      </a>
      <Sidebar />
      <AnimatePresence mode="wait">
        <motion.main
          key={path}
          id="main"
          tabIndex={-1}
          className="pb-nav main-col min-h-dvh outline-none"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
        >
          {children}
        </motion.main>
      </AnimatePresence>
      <BottomNav />
      <QuickAdd />
      <SearchDialog />
      <GlobalSheets />
      <ToastViewport />
    </div>
  );
}
