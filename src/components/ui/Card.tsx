import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "bg-surface border border-line rounded-card p-4 transition duration-200 ease-out hover:shadow-gold",
        className,
      )}
      {...props}
    />
  );
}
