"use client";

import { Badge } from "@/components/badge";
import { Button } from "@/components/ui/button";
import type {
  UniversityCoverageSummary,
  UniversityField,
} from "@/lib/types";

import { SummaryCard } from "./summary-card";

type UniversityCoverageCardProps = {
  fields: UniversityField[];
  coverage: UniversityCoverageSummary;
  onToggleProgram?: (programId: string) => void;
  onAddMissingRoom?: (templateId: string) => void;
};

export function UniversityCoverageCard({
  fields,
  coverage,
  onToggleProgram,
  onAddMissingRoom,
}: UniversityCoverageCardProps) {
  const selectedPrograms = coverage.programs.filter(
    (program) => program.isSelected,
  );
  const missingByTemplate = new Map<
    string,
    {
      templateId: string;
      templateName: string;
      requiredQuantity: number;
      placedQuantity: number;
      programs: string[];
    }
  >();

  for (const program of selectedPrograms) {
    for (const missing of program.missingRooms) {
      const existing = missingByTemplate.get(missing.templateId);
      if (existing) {
        existing.requiredQuantity = Math.max(
          existing.requiredQuantity,
          missing.requiredQuantity,
        );
        existing.placedQuantity = Math.max(
          existing.placedQuantity,
          missing.placedQuantity,
        );
        existing.programs.push(program.programName);
      } else {
        missingByTemplate.set(missing.templateId, {
          ...missing,
          programs: [program.programName],
        });
      }
    }
  }
  const missingRooms = [...missingByTemplate.values()].sort((a, b) =>
    a.templateName.localeCompare(b.templateName),
  );

  return (
    <SummaryCard title="Specialties & labs" icon="graduation-cap">
      <p className="mt-1 text-xs text-muted-foreground">
        Tick the fields and programmes the university offers. The planner checks
        the required teaching and lab spaces against the rooms placed on the
        floors.
      </p>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <Badge variant={coverage.selectedProgramCount > 0 ? "brand" : "neutral"}>
          {coverage.selectedProgramCount} of {coverage.programCount} programmes
          selected
        </Badge>
        <Badge variant={coverage.missingRoomCount > 0 ? "warn" : "good"}>
          {coverage.missingRoomCount === 0
            ? "All required spaces covered"
            : `${coverage.missingRoomCount} required ${
                coverage.missingRoomCount === 1 ? "space" : "spaces"
              } missing`}
        </Badge>
      </div>

      <div className="mt-4 space-y-4">
        {fields.map((field) => {
          const fieldPrograms = coverage.programs.filter(
            (program) => program.fieldId === field.id,
          );
          if (fieldPrograms.length === 0) {
            return null;
          }

          return (
            <div key={field.id}>
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="text-sm font-semibold">{field.name}</h3>
                <span className="text-xs text-muted-foreground">
                  {fieldPrograms.filter((program) => program.isSelected).length}{" "}
                  selected
                </span>
              </div>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {field.description}
              </p>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {fieldPrograms.map((program) => {
                  const definition = coverage.programs.find(
                    (candidate) => candidate.programId === program.programId,
                  );
                  const allCovered =
                    program.isSelected && program.missingRooms.length === 0;
                  return (
                    <li key={program.programId}>
                      <label
                        className={`flex items-start gap-2 rounded-xl border border-border bg-background p-2.5 text-sm transition-colors focus-within:ring-2 focus-within:ring-brand ${
                          onToggleProgram
                            ? "cursor-pointer hover:bg-muted/60"
                            : "cursor-default"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={program.isSelected}
                          disabled={!onToggleProgram}
                          onChange={() =>
                            onToggleProgram?.(program.programId)
                          }
                          className="mt-0.5 h-4 w-4 accent-brand focus-visible:outline-none"
                        />
                        <span className="min-w-0 flex-1">
                          <span className="flex flex-wrap items-center gap-1.5">
                            <span className="font-medium">
                              {program.programName}
                            </span>
                            {program.isSelected ? (
                              <Badge variant={allCovered ? "good" : "warn"}>
                                {program.coveredRoomCount}/
                                {program.requiredRoomCount} spaces
                              </Badge>
                            ) : null}
                          </span>
                          {definition ? (
                            <span className="mt-0.5 block text-xs text-muted-foreground">
                              {program.missingRooms.length > 0
                                ? `Missing: ${program.missingRooms
                                    .map(
                                      (room) =>
                                        `${room.templateName} (${room.placedQuantity}/${room.requiredQuantity})`,
                                    )
                                    .join(", ")}`
                                : allCovered
                                  ? "All required spaces placed."
                                  : "Tick to check lab coverage."}
                            </span>
                          ) : null}
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </div>

      <div className="mt-5 border-t border-border pt-4">
        <h3 className="text-sm font-semibold">Required spaces still missing</h3>
        {coverage.selectedProgramCount === 0 ? (
          <p className="mt-2 text-xs text-muted-foreground">
            Select at least one programme to see which teaching and lab spaces
            are missing.
          </p>
        ) : missingRooms.length === 0 ? (
          <p className="mt-2 text-xs text-good">
            All required spaces for the selected programmes are in the plan.
          </p>
        ) : (
          <ul className="mt-2 space-y-2">
            {missingRooms.map((missing) => (
              <li
                key={missing.templateId}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-warn/40 bg-warn-soft/50 p-2.5 text-xs"
              >
                <span>
                  <span className="font-medium">{missing.templateName}</span>{" "}
                  · placed {missing.placedQuantity} of{" "}
                  {missing.requiredQuantity} · needed by{" "}
                  {[...new Set(missing.programs)].join(", ")}
                </span>
                {onAddMissingRoom ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onAddMissingRoom(missing.templateId)}
                  >
                    Add to a floor
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
    </SummaryCard>
  );
}
