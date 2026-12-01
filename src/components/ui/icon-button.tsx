"use client";

import type { ButtonHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  tone?: "neutral" | "danger";
};

export function IconButton({
  label,
  tone = "neutral",
  type = "button",
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-6 shrink-0 place-items-center rounded-md border border-border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-brand",
        tone === "danger"
          ? "text-muted-foreground hover:border-crit hover:text-crit"
          : "hover:bg-background",
        className,
      )}
      {...props}
    />
  );
}
