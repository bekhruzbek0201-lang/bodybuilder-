import { useNavigate } from "@tanstack/react-router";
import { BookOpen, CheckSquare, Plus, Repeat, Wallet } from "lucide-react";
import { Sheet } from "@/components/ui/Sheet";
import { useUi } from "@/stores/useUi";

const ACTIONS = [
  { label: "Vazifa", icon: CheckSquare, run: "task" },
  { label: "Odat belgilash", icon: Repeat, run: "habits" },
  { label: "Jurnal yozuv", icon: BookOpen, run: "journal" },
  { label: "Xarajat", icon: Wallet, run: "expense" },
] as const;

export function QuickAdd() {
  const open = useUi((state) => state.quickOpen);
  const setQuickOpen = useUi((state) => state.setQuickOpen);
  const openTask = useUi((state) => state.openTask);
  const openHabitCheck = useUi((state) => state.openHabitCheck);
  const openTx = useUi((state) => state.openTx);
  const navigate = useNavigate();

  function choose(run: (typeof ACTIONS)[number]["run"]) {
    setQuickOpen(false);
    if (run === "task") openTask();
    if (run === "habits") openHabitCheck();
    if (run === "expense") openTx("expense");
    if (run === "journal") void navigate({ to: "/journal/$date", params: { date: "today" } });
  }

  return (
    <>
      <div className="pointer-events-none fixed bottom-[calc(4.6rem+env(safe-area-inset-bottom))] left-1/2 z-30 w-full max-w-[480px] -translate-x-1/2 lg:hidden">
        <button
          type="button"
          aria-label="Tez qo'shish"
          onClick={() => setQuickOpen(true)}
          className="pointer-events-auto absolute right-4 bottom-0 grid size-14 place-items-center rounded-full bg-gold text-ink shadow-gold"
        >
          <Plus className="size-6" />
        </button>
      </div>
      <Sheet open={open} onClose={() => setQuickOpen(false)} title="Tez qo'shish">
        <div className="grid gap-2 pb-2">
          {ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.label}
                type="button"
                onClick={() => choose(action.run)}
                className="flex min-h-14 items-center gap-3 rounded-card border border-line bg-surface-2 px-4 text-left transition duration-200 hover:shadow-gold"
              >
                <Icon className="size-5 text-gold" />
                <span>{action.label}</span>
              </button>
            );
          })}
        </div>
      </Sheet>
    </>
  );
}
