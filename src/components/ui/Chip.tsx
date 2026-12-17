import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Chip({
  active,
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={cn(
        "min-h-11 rounded-full border px-3 text-sm transition duration-200 ease-out",
        active ? "border-gold bg-gold text-ink" : "border-line bg-surface text-dim hover:text-text",
        className,
      )}
      {...props}
    />
  );
}
