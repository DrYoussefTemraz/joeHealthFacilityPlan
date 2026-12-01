"use client";

import { cn } from "@/lib/cn";

import { IconButton } from "./icon-button";

type QuantityStepperProps = {
  value: number;
  onDecrease: () => void;
  onIncrease: () => void;
  onRemove: () => void;
  decreaseLabel: string;
  increaseLabel: string;
  removeLabel: string;
  valueClassName?: string;
  className?: string;
};

export function QuantityStepper({
  value,
  onDecrease,
  onIncrease,
  onRemove,
  decreaseLabel,
  increaseLabel,
  removeLabel,
  valueClassName,
  className,
}: QuantityStepperProps) {
  return (
    <div className={cn("flex shrink-0 items-center gap-1", className)}>
      <IconButton label={decreaseLabel} onClick={onDecrease}>
        −
      </IconButton>
      <span
        className={cn("w-5 text-center text-xs font-medium", valueClassName)}
      >
        {value}
      </span>
      <IconButton label={increaseLabel} onClick={onIncrease}>
        +
      </IconButton>
      <IconButton label={removeLabel} tone="danger" onClick={onRemove}>
        ×
      </IconButton>
    </div>
  );
}
