"use client";

import { Button } from "@/components/ui/button";

import {
  formatRemainingSteps,
  type PlannerStepDefinition,
  type PlannerStepId,
} from "./planner-steps";

type PlannerStepFooterProps = {
  activeIndex: number;
  totalSteps: number;
  activeStep: PlannerStepDefinition;
  previousStep: PlannerStepDefinition | null;
  nextStep: PlannerStepDefinition | null;
  totalRemainingCount: number;
  canOpenSummary?: boolean;
  onGoToStep: (step: PlannerStepId) => void;
  onOpenSummary: () => void;
};

/** Back/next controls that stay at the end of every planning step. */
export function PlannerStepFooter({
  activeIndex,
  totalSteps,
  activeStep,
  previousStep,
  nextStep,
  totalRemainingCount,
  canOpenSummary = true,
  onGoToStep,
  onOpenSummary,
}: PlannerStepFooterProps) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
      <Button
        variant="secondary"
        onClick={() => previousStep && onGoToStep(previousStep.id)}
        disabled={!previousStep}
      >
        ← Back
      </Button>
      <p className="text-xs font-medium text-muted-foreground">
        Step {activeIndex + 1} of {totalSteps} ·{" "}
        {activeStep.shortLabel}
        {totalRemainingCount > 0 ? (
          <span className="text-brand">
            {" "}
            · {formatRemainingSteps(totalRemainingCount)}
          </span>
        ) : null}
      </p>
      {nextStep ? (
        <Button onClick={() => onGoToStep(nextStep.id)}>
          Next: {nextStep.label} →
        </Button>
      ) : canOpenSummary ? (
        <Button onClick={onOpenSummary}>Open summary</Button>
      ) : null}
    </div>
  );
}
