import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-2 min-h-11 px-4 rounded-btn text-sm font-medium transition duration-200 ease-out disabled:opacity-40",
  {
    variants: {
      variant: {
        primary: "bg-gold text-ink shadow-gold hover:brightness-110",
        ghost: "bg-surface text-text border border-line hover:shadow-gold",
        quiet: "bg-transparent text-dim hover:text-text",
        danger: "bg-transparent text-danger border border-danger",
      },
      full: {
        true: "w-full",
      },
    },
    defaultVariants: { variant: "primary" },
  },
);

type Props = ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>;

export function Button({ className, variant, full, type = "button", ...props }: Props) {
  return <button type={type} className={cn(button({ variant, full }), className)} {...props} />;
}
