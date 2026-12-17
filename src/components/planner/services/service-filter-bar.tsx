"use client";

import { Field } from "@/components/ui/field";
import { Select } from "@/components/ui/select";

import type { PlannerOption } from "../room/types";

type ServiceFilterBarProps = {
  query: string;
  departmentFilter: string;
  categoryFilter: string;
  specialtyFilter: string;
  priceFilter: string;
  departmentOptions: PlannerOption[];
  categoryOptions: PlannerOption[];
  specialtyOptions: PlannerOption[];
  onQueryChange: (value: string) => void;
  onDepartmentChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onSpecialtyChange: (value: string) => void;
  onPriceChange: (value: string) => void;
};

export function ServiceFilterBar({
  query,
  departmentFilter,
  categoryFilter,
  specialtyFilter,
  priceFilter,
  departmentOptions,
  categoryOptions,
  specialtyOptions,
  onQueryChange,
  onDepartmentChange,
  onCategoryChange,
  onSpecialtyChange,
  onPriceChange,
}: ServiceFilterBarProps) {
  return (
    <div className="space-y-3">
      <Field label="Search compatible services" srOnly>
        <input
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.currentTarget.value)}
          placeholder="Search service name, code, Arabic name or synonym…"
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
      </Field>

      <div className="grid gap-2 sm:grid-cols-2">
        <Field label="Department">
          <Select
            value={departmentFilter}
            onChange={(event) =>
              onDepartmentChange(event.currentTarget.value)
            }
            options={departmentOptions}
            placeholder="All compatible departments"
            placeholderValue="all"
            className="text-xs"
          />
        </Field>

        <Field label="Category">
          <Select
            value={categoryFilter}
            onChange={(event) => onCategoryChange(event.currentTarget.value)}
            options={categoryOptions}
            placeholder="All categories"
            placeholderValue="all"
            className="text-xs"
          />
        </Field>

        <Field label="Specialty">
          <Select
            value={specialtyFilter}
            onChange={(event) => onSpecialtyChange(event.currentTarget.value)}
            options={specialtyOptions}
            placeholder="All specialties"
            placeholderValue="all"
            className="text-xs"
          />
        </Field>

        <Field label="Price status">
          <Select
            value={priceFilter}
            onChange={(event) => onPriceChange(event.currentTarget.value)}
            options={[
              { value: "Priced", label: "Priced" },
              { value: "Unpriced", label: "Unpriced" },
              { value: "Not Billable", label: "Not billable" },
            ]}
            placeholder="All price statuses"
            placeholderValue="all"
            className="text-xs"
          />
        </Field>
      </div>
    </div>
  );
}
