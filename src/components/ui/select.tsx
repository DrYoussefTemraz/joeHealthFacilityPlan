"use client";

import type { SelectHTMLAttributes } from "react";

import { cn } from "@/lib/cn";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

export type SelectOptionGroup = {
  label: string;
  options: SelectOption[];
};

type SelectProps = Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> & {
  options?: SelectOption[];
  groups?: SelectOptionGroup[];
  placeholder?: string;
  placeholderValue?: string;
  fullWidth?: boolean;
};

export function Select({
  options = [],
  groups = [],
  placeholder,
  placeholderValue = "",
  fullWidth = true,
  className,
  ...props
}: SelectProps) {
  return (
    <select
      className={cn(
        fullWidth ? "w-full" : "w-auto",
        "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand",
        className,
      )}
      {...props}
    >
      {placeholder ? (
        <option value={placeholderValue}>{placeholder}</option>
      ) : null}
      {groups.map((group) => (
        <optgroup key={group.label} label={group.label}>
          {group.options.map((option) => (
            <option
              key={option.value}
              value={option.value}
              disabled={option.disabled}
            >
              {option.label}
            </option>
          ))}
        </optgroup>
      ))}
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
          disabled={option.disabled}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}
