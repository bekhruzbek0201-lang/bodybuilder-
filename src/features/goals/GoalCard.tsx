import { ChevronDown, ChevronRight, Plus } from "lucide-react";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { LEVELS, STATUS_LABEL } from "@/lib/life/constants";
import { deadlineLabel } from "@/lib/life/date";
import type { Goal } from "@/lib/life/types";
import { cn } from "@/lib/cn";

export function GoalCard({
  goal,
  progress,
  childCount,
  taskCount,
  habitCount,
  expanded,
  depth,
  onToggle,
  onOpen,
  onAddChild,
}: {
  goal: Goal;
  progress: number;
  childCount: number;
  taskCount: number;
  habitCount: number;
  expanded: boolean;
  depth: number;
  onToggle: () => void;
  onOpen: () => void;
  onAddChild: () => void;
}) {
  const level = LEVELS.find((item) => item.id === goal.level)?.label ?? goal.level;
  const due = deadlineLabel(goal.deadline);
  return (
    <div className="rounded-card border border-line bg-surface p-3" style={{ marginLeft: depth * 12 }}>
      <div className="flex items-start gap-1">
        <button
          type="button"
          aria-label={expanded ? "Yig'ish" : "Ochish"}
          onClick={onToggle}
          disabled={childCount === 0}
          className="grid size-11 place-items-center text-dim disabled:opacity-30"
        >
          {expanded ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
        <button type="button" onClick={onOpen} className="min-w-0 flex-1 py-2 text-left">
          <span className="block truncate">{goal.title}</span>
          <span className="mt-1 flex flex-wrap gap-2 text-xs text-dim">
            <span className="text-gold">{level}</span>
            <span>{STATUS_LABEL[goal.status]}</span>
            {due && <span className={due.includes("kechikkan") ? "text-danger" : ""}>{due}</span>}
            {taskCount > 0 && <span>{taskCount} vazifa</span>}
            {habitCount > 0 && <span>{habitCount} odat</span>}
          </span>
        </button>
        {goal.level !== "day" && (
          <button type="button" aria-label="Ichki maqsad" onClick={onAddChild} className="grid size-11 place-items-center text-gold">
            <Plus className="size-4" />
          </button>
        )}
      </div>
      <div className={cn("pr-2 pl-12")}>
        <ProgressBar value={progress} />
      </div>
    </div>
  );
}
