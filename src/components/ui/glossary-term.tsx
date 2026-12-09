"use client";

import { useId, type ReactNode } from "react";

import { cn } from "@/lib/cn";
import {
  plannerGlossary,
  type PlannerGlossaryKey,
} from "@/lib/planner-glossary";

type GlossaryTermProps = {
  term: PlannerGlossaryKey;
  children?: ReactNode;
  className?: string;
};

export function GlossaryTerm({
  term,
  children,
  className,
}: GlossaryTermProps) {
  const tooltipId = useId();
  const entry = plannerGlossary[term];

  return (
    <span
      tabIndex={0}
      aria-describedby={tooltipId}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        event.currentTarget.focus();
      }}
      className={cn(
        "group relative inline-flex cursor-help items-center gap-1 rounded-sm align-baseline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
        className,
      )}
    >
      <span className="underline decoration-dotted decoration-1 underline-offset-2">
        {children ?? entry.label}
      </span>
      <span
        aria-hidden="true"
        className="grid size-3.5 place-items-center rounded-full border border-muted-foreground/40 text-[9px] font-bold leading-none"
      >
        i
      </span>
      <span
        id={tooltipId}
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-56 -translate-x-1/2 rounded-lg bg-foreground px-3 py-2 text-left text-xs font-normal leading-5 text-background shadow-lg group-hover:block group-focus-within:block sm:w-64"
      >
        {entry.definition}
      </span>
    </span>
  );
}
