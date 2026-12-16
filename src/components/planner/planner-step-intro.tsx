"use client";

import { Badge } from "@/components/badge";

import {
  PLANNER_STEPS,
  formatRemainingSteps,
  getPlannerStepIndex,
  type PlannerStepDefinition,
  type PlannerStepStatus,
} from "./planner-steps";

type PlannerStepIntroProps = {
  step: PlannerStepDefinition;
  status: PlannerStepStatus;
};

/** Shared heading for every step of the planning workspace. */
export function PlannerStepIntro({ step, status }: PlannerStepIntroProps) {
  const index = getPlannerStepIndex(step.id);

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-wide text-brand">
          Step {index + 1} of {PLANNER_STEPS.length}
        </p>
        <h2
          id={`step-heading-${step.id}`}
          tabIndex={-1}
          className="mt-1 text-xl font-semibold tracking-tight focus:outline-none"
        >
          {step.label}
        </h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {step.description}
        </p>
      </div>
      {status.remainingCount > 0 ? (
        <Badge variant="neutral">
          {formatRemainingSteps(status.remainingCount)}
        </Badge>
      ) : status.complete ? (
        <Badge variant="good">Complete</Badge>
      ) : (
        <Badge variant="neutral">To do</Badge>
      )}
    </div>
  );
}
