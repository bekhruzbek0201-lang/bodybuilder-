import { cn } from "@/lib/cn";

export function TimeLine({
  tasksReady,
  habitsReady,
  dayClosed,
}: {
  tasksReady: boolean;
  habitsReady: boolean;
  dayClosed: boolean;
}) {
  const steps = [
    { label: "Ertalab", text: "Uchta asosiy ish", done: tasksReady },
    { label: "Kun", text: "Odatlar", done: habitsReady },
    { label: "Kech", text: "Kunni yopish", done: dayClosed },
  ];
  return (
    <ol className="grid grid-cols-3 gap-2">
      {steps.map((step) => (
        <li key={step.label} className="rounded-btn border border-line bg-surface px-2 py-3">
          <span className={cn("block font-serif text-lg", step.done ? "text-gold" : "text-dim")}>
            {step.label}
          </span>
          <span className="text-xs text-dim">{step.text}</span>
        </li>
      ))}
    </ol>
  );
}
