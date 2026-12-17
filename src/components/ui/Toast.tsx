import { AnimatePresence, motion } from "framer-motion";
import { useUi } from "@/stores/useUi";

export function ToastViewport() {
  const toast = useUi((state) => state.toast);
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          role="status"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 8 }}
          transition={{ duration: 0.2 }}
          className="pointer-events-none fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] left-1/2 z-[70] w-[min(440px,calc(100%-2rem))] -translate-x-1/2"
        >
          <div className="mx-auto w-fit max-w-full rounded-btn border border-line bg-surface-2 px-4 py-3 text-sm text-text shadow-gold">
            {toast}
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
