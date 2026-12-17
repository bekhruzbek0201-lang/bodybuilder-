import type { InputHTMLAttributes, SelectHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const field =
  "w-full min-h-11 rounded-btn bg-surface-2 border border-line px-3 text-text outline-none focus:border-gold";

export function Input({
  label,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-dim">
      {label && <span>{label}</span>}
      <input className={cn(field, className)} {...props} />
    </label>
  );
}

export function Select({
  label,
  className,
  children,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & { label?: string }) {
  return (
    <label className="flex flex-col gap-1.5 text-sm text-dim">
      {label && <span>{label}</span>}
      <select className={cn(field, className)} {...props}>
        {children}
      </select>
    </label>
  );
}
