import type {
  BuildingPlan,
  PlannerCatalog,
  UniversityCoverageSummary,
  UniversityProgramCoverage,
} from "../types";

/** Selected university programme ids, safe for older saved plans. */
export function getSelectedProgramIds(building: BuildingPlan): string[] {
  const ids = building.university?.selectedProgramIds;
  return Array.isArray(ids) ? ids.filter((id) => typeof id === "string") : [];
}

function countPlacedByTemplate(building: BuildingPlan): Map<string, number> {
  const counts = new Map<string, number>();
  for (const room of building.rooms) {
    counts.set(room.templateId, (counts.get(room.templateId) ?? 0) + 1);
  }
  return counts;
}

export function assertValidUniversityCatalog(catalog: PlannerCatalog): void {
  if (catalog.vertical !== "universities") {
    return;
  }

  const roomIds = new Set(catalog.roomTemplates.map((room) => room.id));
  const fieldIds = new Set<string>();

  for (const field of catalog.universityFields) {
    if (fieldIds.has(field.id)) {
      throw new Error(`Duplicate university field id "${field.id}"`);
    }
    fieldIds.add(field.id);
    if (!field.name.trim() || !field.description.trim()) {
      throw new Error(`University field "${field.id}" needs a name and description`);
    }
  }

  if (catalog.universityFields.length === 0) {
    throw new Error("The university catalog needs at least one field");
  }

  const programIds = new Set<string>();
  for (const program of catalog.universityPrograms) {
    if (programIds.has(program.id)) {
      throw new Error(`Duplicate university programme id "${program.id}"`);
    }
    programIds.add(program.id);

    if (!fieldIds.has(program.fieldId)) {
      throw new Error(
        `University programme "${program.id}" references unknown field "${program.fieldId}"`,
      );
    }
    if (!program.name.trim() || !program.description.trim()) {
      throw new Error(
        `University programme "${program.id}" needs a name and description`,
      );
    }
    if (program.requiredRooms.length === 0) {
      throw new Error(
        `University programme "${program.id}" needs at least one required room`,
      );
    }

    for (const list of [program.requiredRooms, program.recommendedRooms]) {
      const seen = new Set<string>();
      for (const requirement of list) {
        if (!roomIds.has(requirement.templateId)) {
          throw new Error(
            `University programme "${program.id}" references unknown room template "${requirement.templateId}"`,
          );
        }
        if (!Number.isInteger(requirement.quantity) || requirement.quantity < 1) {
          throw new Error(
            `University programme "${program.id}" has an invalid quantity for "${requirement.templateId}"`,
          );
        }
        if (seen.has(requirement.templateId)) {
          throw new Error(
            `University programme "${program.id}" lists "${requirement.templateId}" more than once`,
          );
        }
        seen.add(requirement.templateId);
      }
    }
  }

  for (const preset of catalog.buildingPresets) {
    for (const presetRoom of preset.rooms) {
      if (!roomIds.has(presetRoom.templateId)) {
        throw new Error(
          `University preset "${preset.id}" references unknown room template "${presetRoom.templateId}"`,
        );
      }
    }
  }
}

/**
 * Compare the selected university programmes with the rooms placed in the
 * plan and report which required teaching/lab spaces are still missing.
 */
export function summarizeUniversityCoverage(
  building: BuildingPlan,
  catalog: PlannerCatalog,
): UniversityCoverageSummary {
  const selected = new Set(getSelectedProgramIds(building));
  const placed = countPlacedByTemplate(building);
  const templates = new Map(
    catalog.roomTemplates.map((template) => [template.id, template]),
  );

  const programs: UniversityProgramCoverage[] = catalog.universityPrograms.map(
    (program) => {
      const isSelected = selected.has(program.id);
      const missingRooms: UniversityProgramCoverage["missingRooms"] = [];
      let coveredRoomCount = 0;

      for (const requirement of program.requiredRooms) {
        const placedQuantity = placed.get(requirement.templateId) ?? 0;
        if (placedQuantity >= requirement.quantity) {
          coveredRoomCount += 1;
          continue;
        }
        const template = templates.get(requirement.templateId);
        missingRooms.push({
          templateId: requirement.templateId,
          templateName: template?.name ?? requirement.templateId,
          requiredQuantity: requirement.quantity,
          placedQuantity,
        });
      }

      return {
        programId: program.id,
        fieldId: program.fieldId,
        programName: program.name,
        isSelected,
        requiredRoomCount: program.requiredRooms.length,
        coveredRoomCount,
        missingRooms,
      };
    },
  );

  const selectedPrograms = programs.filter((program) => program.isSelected);
  const missingRoomCount = selectedPrograms.reduce(
    (total, program) => total + program.missingRooms.length,
    0,
  );

  return {
    selectedProgramIds: [...selected],
    selectedProgramCount: selectedPrograms.length,
    programCount: catalog.universityPrograms.length,
    programs,
    missingRoomCount,
  };
}
