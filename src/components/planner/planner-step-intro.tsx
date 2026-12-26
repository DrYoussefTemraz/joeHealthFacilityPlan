"use client";

import { Badge } from "@/components/badge";
import { Icon } from "@/components/icons";
import type { PlannerVertical } from "@/lib/types";

import { getPlannerStepIcon } from "./planner-icons";
import {
  formatRemainingSteps,
  getPlannerStepIndex,
  getPlannerSteps,
  type PlannerStepDefinition,
  type PlannerStepStatus,
} from "./planner-steps";

type PlannerStepIntroProps = {
  step: PlannerStepDefinition;
  status: PlannerStepStatus;
  vertical: PlannerVertical;
};

/** Shared heading for every step of the planning workspace. */
export function PlannerStepIntro({
  step,
  status,
  vertical,
}: PlannerStepIntroProps) {
  const index = getPlannerStepIndex(step.id);
  const stepCount = getPlannerSteps(vertical).length;

  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-border bg-card p-5 shadow-sm">
      <div className="flex min-w-0 items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand text-brand-foreground shadow-sm ring-1 ring-brand/20"
        >
          <Icon
            name={getPlannerStepIcon(step.id, vertical)}
            className="size-5"
          />
        </span>
        <div className="max-w-3xl">
          <p className="text-xs font-semibold uppercase tracking-wide text-brand">
            Step {index + 1} of {stepCount}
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
