"use client";

import { Icon } from "@/components/icons";
import { cn } from "@/lib/cn";
import type { PlannerVertical } from "@/lib/types";

import { getPlannerStepIcon } from "./planner-icons";
import {
  describeStepStatus,
  getPlannerStepIndex,
  getPlannerSteps,
  type PlannerStepId,
  type PlannerStepStatus,
} from "./planner-steps";

type PlannerStepNavProps = {
  vertical: PlannerVertical;
  activeStep: PlannerStepId;
  statuses: Record<PlannerStepId, PlannerStepStatus>;
  /** Steps the viewer may open; omitted means all steps. */
  allowedSteps?: PlannerStepId[];
  onSelect: (step: PlannerStepId) => void;
};

export function PlannerStepNav({
  vertical,
  activeStep,
  statuses,
  allowedSteps,
  onSelect,
}: PlannerStepNavProps) {
  const allSteps = getPlannerSteps(vertical);
  const steps = allowedSteps
    ? allSteps.filter((step) => allowedSteps.includes(step.id))
    : allSteps;
  const activeIndex = getPlannerStepIndex(activeStep);

  return (
    <nav aria-label="Planning steps" className="min-w-0">
      <div className="sticky top-[var(--site-header-height)] z-30 rounded-2xl border border-border bg-card/95 p-2.5 shadow-sm backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="grid size-8 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand"
          >
            <Icon
              name={getPlannerStepIcon(activeStep, vertical)}
              className="size-4"
            />
          </span>
          <span className="shrink-0 text-[11px] font-medium text-muted-foreground">
            Step {activeIndex + 1}/{steps.length}
          </span>
          <select
            value={activeStep}
            onChange={(event) =>
              onSelect(event.currentTarget.value as PlannerStepId)
            }
            className="min-w-0 flex-1 cursor-pointer rounded-xl border border-border bg-background px-3 py-2 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-brand"
            aria-label="Choose a planning step"
          >
            {steps.map((step, index) => (
              <option key={step.id} value={step.id} data-route-id={step.routeId}>
                {index + 1}. {step.label} ·{" "}
                {describeStepStatus(statuses[step.id])}
              </option>
            ))}
          </select>
        </div>
      </div>

      <ol className="hidden space-y-1 lg:sticky lg:top-[calc(var(--site-header-height)_+_1rem)] lg:block">
        {steps.map((step) => {
          const active = step.id === activeStep;
          const status = statuses[step.id];

          return (
            <li key={step.id}>
              <button
                type="button"
                data-route-id={step.routeId}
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
                    "grid size-8 shrink-0 place-items-center rounded-xl transition-colors",
                    active
                      ? "bg-brand text-brand-foreground"
                      : status.complete
                        ? "bg-good-soft text-good"
                        : "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon
                    name={getPlannerStepIcon(step.id, vertical)}
                    className="size-4"
                  />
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
