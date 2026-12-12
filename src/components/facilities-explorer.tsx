"use client";

import { useMemo, useState } from "react";

import { formatArea, formatCurrency, formatPercent } from "@/lib/format";
import type {
  Facility,
  FacilityStatus,
  FacilityType,
} from "@/lib/types";

import { FacilityCard } from "./facility-card";
import { Icon } from "./icons";
import {
  facilityStatusLabels,
  facilityTypeLabels,
} from "./labels";
import { Button } from "./ui/button";
import { Field } from "./ui/field";
import { Input } from "./ui/input";
import { Select } from "./ui/select";

type SortKey = "name" | "beds" | "area" | "occupancy" | "capital";

type ComparisonRow = {
  label: string;
  value: (facility: Facility) => string;
  numeric?: boolean;
};

const sortOptions: { value: SortKey; label: string }[] = [
  { value: "name", label: "Name A–Z" },
  { value: "beds", label: "Licensed beds, high to low" },
  { value: "area", label: "Gross floor area, high to low" },
  { value: "occupancy", label: "Occupancy, high to low" },
  { value: "capital", label: "Committed capital, high to low" },
];

const typeOptions = Object.entries(facilityTypeLabels) as [
  FacilityType,
  string,
][];
const statusOptions = Object.entries(facilityStatusLabels) as [
  FacilityStatus,
  string,
][];

const comparisonRows: ComparisonRow[] = [
  { label: "Type", value: (facility) => facilityTypeLabels[facility.type] },
  {
    label: "Status",
    value: (facility) => facilityStatusLabels[facility.status],
  },
  {
    label: "Licensed beds",
    value: (facility) =>
      facility.licensedBeds === null
        ? "Outpatient"
        : facility.licensedBeds.toLocaleString("en-US"),
    numeric: true,
  },
  {
    label: "Gross floor area",
    value: (facility) => formatArea(facility.grossFloorAreaSqm),
    numeric: true,
  },
  {
    label: "Site area",
    value: (facility) => formatArea(facility.siteAreaSqm),
    numeric: true,
  },
  {
    label: "Occupancy",
    value: (facility) => formatPercent(facility.occupancyPct),
    numeric: true,
  },
  {
    label: "Functional zones",
    value: (facility) => String(facility.zones.length),
    numeric: true,
  },
  {
    label: "Active projects",
    value: (facility) =>
      String(
        facility.projects.filter((project) => project.phase !== "complete")
          .length,
      ),
    numeric: true,
  },
  {
    label: "Committed capital",
    value: (facility) =>
      formatCurrency(
        facility.projects
          .filter((project) => project.phase !== "complete")
          .reduce((total, project) => total + project.budgetCents, 0),
      ),
    numeric: true,
  },
];

function committedCapital(facility: Facility) {
  return facility.projects
    .filter((project) => project.phase !== "complete")
    .reduce((total, project) => total + project.budgetCents, 0);
}

function matchesQuery(facility: Facility, query: string) {
  if (!query) {
    return true;
  }

  return `${facility.name} ${facility.city} ${facility.region}`
    .toLowerCase()
    .includes(query);
}

export function FacilitiesExplorer({ facilities }: { facilities: Facility[] }) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<"all" | FacilityType>("all");
  const [status, setStatus] = useState<"all" | FacilityStatus>("all");
  const [sort, setSort] = useState<SortKey>("name");

  const visibleFacilities = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    return facilities
      .filter((facility) => {
        return (
          matchesQuery(facility, normalizedQuery) &&
          (type === "all" || facility.type === type) &&
          (status === "all" || facility.status === status)
        );
      })
      .sort((left, right) => {
        if (sort === "beds") {
          return (right.licensedBeds ?? 0) - (left.licensedBeds ?? 0);
        }

        if (sort === "area") {
          return right.grossFloorAreaSqm - left.grossFloorAreaSqm;
        }

        if (sort === "occupancy") {
          return right.occupancyPct - left.occupancyPct;
        }

        if (sort === "capital") {
          return committedCapital(right) - committedCapital(left);
        }

        return left.name.localeCompare(right.name);
      });
  }, [facilities, query, sort, status, type]);

  const hasFilters = query !== "" || type !== "all" || status !== "all";

  function resetFilters() {
    setQuery("");
    setType("all");
    setStatus("all");
    setSort("name");
  }

  return (
    <>
      <section
        aria-label="Filter and sort facilities"
        className="mt-8 rounded-2xl border border-border bg-card p-4 sm:p-5"
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.1fr)]">
          <Field label="Search facilities" hint="Name, city or region">
            <div className="relative">
              <Icon
                name="search"
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              />
              <Input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="e.g. Cairo or surgical"
                className="pl-9"
              />
            </div>
          </Field>

          <Field label="Facility type">
            <Select
              value={type}
              onChange={(event) =>
                setType(event.target.value as "all" | FacilityType)
              }
              options={[
                { value: "all", label: "All types" },
                ...typeOptions.map(([value, label]) => ({ value, label })),
              ]}
            />
          </Field>

          <Field label="Status">
            <Select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as "all" | FacilityStatus)
              }
              options={[
                { value: "all", label: "All statuses" },
                ...statusOptions.map(([value, label]) => ({ value, label })),
              ]}
            />
          </Field>

          <Field label="Sort by">
            <Select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortKey)}
              options={sortOptions}
            />
          </Field>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <p aria-live="polite" className="text-sm text-muted-foreground">
            Showing {visibleFacilities.length} of {facilities.length} facilities
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={resetFilters}
            disabled={!hasFilters && sort === "name"}
          >
            Reset filters
          </Button>
        </div>
      </section>

      {visibleFacilities.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-border bg-muted/50 p-8 text-center">
          <p className="font-medium">No facilities match those filters.</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Try a different search, type or status.
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={resetFilters}
            className="mt-4"
          >
            Clear filters
          </Button>
        </div>
      ) : (
        <>
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            {visibleFacilities.map((facility) => (
              <FacilityCard key={facility.slug} facility={facility} />
            ))}
          </div>

          <section className="mt-16">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-xl font-semibold tracking-tight">
                Portfolio comparison
              </h2>
              <p className="text-sm text-muted-foreground">
                Compare the facilities that match your filters.
              </p>
            </div>

            <p className="mt-3 text-sm text-muted-foreground sm:hidden">
              Scroll the table horizontally to see every facility.
            </p>

            <div
              role="region"
              aria-label="Facility comparison table"
              tabIndex={0}
              className="mt-4 overflow-x-auto rounded-2xl border border-border bg-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              <table className="w-full min-w-[52rem] border-collapse text-sm">
                <caption className="sr-only">
                  Capacity, condition and capital comparison for{" "}
                  {visibleFacilities.length} facilities
                </caption>
                <thead>
                  <tr className="border-b border-border bg-card">
                    <th
                      scope="col"
                      className="sticky left-0 z-10 border-r border-border bg-card p-4 text-left font-medium text-muted-foreground"
                    >
                      Measure
                    </th>
                    {visibleFacilities.map((facility) => (
                      <th
                        key={facility.slug}
                        scope="col"
                        className="p-4 text-left font-semibold"
                      >
                        {facility.name}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {comparisonRows.map((row) => (
                    <tr
                      key={row.label}
                      className="border-b border-border last:border-0"
                    >
                      <th
                        scope="row"
                        className="sticky left-0 z-10 border-r border-border bg-card p-4 text-left font-normal text-muted-foreground"
                      >
                        {row.label}
                      </th>
                      {visibleFacilities.map((facility) => (
                        <td
                          key={facility.slug}
                          className={
                            row.numeric
                              ? "p-4 text-right tabular-nums"
                              : "p-4"
                          }
                        >
                          {row.value(facility)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </>
  );
}
