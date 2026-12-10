
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "outline" | "secondary";
}

export default function Button({
  children,
  variant = "primary",
  className,
  ...props
}: ButtonProps) {
  const variants = {
    primary:
      "bg-primary-dark text-white hover:bg-violet-800",
    outline:
      "border border-primary-dark text-primary-dark hover:bg-lavender",
    secondary:
      "bg-lavender text-primary-dark hover:bg-violet-200",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2",
        "rounded-full px-6 py-3 text-sm font-semibold",
        "transition-colors disabled:opacity-50",
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}
