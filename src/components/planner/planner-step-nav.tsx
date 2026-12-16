"use client";

import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";

import {
  PLANNER_STEPS,
  describeStepStatus,
  getPlannerStepIndex,
  type PlannerStepId,
  type PlannerStepStatus,
} from "./planner-steps";

type PlannerStepNavProps = {
  activeStep: PlannerStepId;
  statuses: Record<PlannerStepId, PlannerStepStatus>;
  onSelect: (step: PlannerStepId) => void;
};

export function PlannerStepNav({
  activeStep,
  statuses,
  onSelect,
}: PlannerStepNavProps) {
  const activeIndex = getPlannerStepIndex(activeStep);

  return (
    <nav aria-label="Planning steps" className="min-w-0">
      <div className="sticky top-[var(--site-header-height)] z-30 rounded-2xl border border-border bg-card/95 p-2.5 shadow-sm backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
            Step {activeIndex + 1}/{PLANNER_STEPS.length}
          </span>
          <select
            value={activeStep}
            onChange={(event) =>
              onSelect(event.currentTarget.value as PlannerStepId)
            }
            className="min-w-0 flex-1 cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand"
            aria-label="Choose a planning step"
          >
            {PLANNER_STEPS.map((step, index) => (
              <option key={step.id} value={step.id}>
                {index + 1}. {step.label} ·{" "}
                {describeStepStatus(statuses[step.id])}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ol className="hidden space-y-1 lg:sticky lg:top-[calc(var(--site-header-height)_+_1rem)] lg:block">
        {PLANNER_STEPS.map((step, index) => {
          const active = step.id === activeStep;
          const status = statuses[step.id];

          return (
            <li key={step.id}>
              <button
                type="button"
                onClick={() => onSelect(step.id)}
                aria-current={active ? "step" : undefined}
                className={cn(
                  "group flex w-full items-start gap-3 rounded-2xl border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand",
                  active
                    ? "border-brand/30 bg-brand-soft"
                    : "border-transparent hover:border-border hover:bg-muted/60",
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    "grid size-7 shrink-0 place-items-center rounded-full text-xs font-semibold",
                    active
                      ? "bg-brand text-brand-foreground"
                      : status.complete
                        ? "bg-good-soft text-good"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  {status.complete ? (
                    <Icon name="check" className="size-3.5" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "block text-sm font-semibold",
                      active ? "text-foreground" : "text-foreground/90",
                    )}
                  >
                    {step.label}
                  </span>
                  <span
                    className={cn(
                      "mt-0.5 block text-[11px]",
                      status.complete
                        ? "text-good"
                        : active
                          ? "text-brand"
                          : "text-muted-foreground",
                    )}
                  >
                    {describeStepStatus(status)}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
