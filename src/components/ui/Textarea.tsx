import type { TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Textarea({
  label,
  className,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-dim">
      {label && <span>{label}</span>}
      <textarea
        className={cn(
          "w-full min-h-28 rounded-btn bg-surface-2 border border-line px-3 py-3 text-text outline-none focus:border-gold resize-y",
          className,
        )}
        {...props}
      />
    </label>
  );
}
