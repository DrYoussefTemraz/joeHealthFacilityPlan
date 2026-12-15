import { plannerVerticalLabels } from "@/components/labels";
import { prisma } from "@/lib/db";
import type { PlannerVertical } from "@/lib/types";

import { AdminInputError } from "../errors";
import type { AdminOption } from "../types";

export function bedClassCacheTags(vertical: string): string[] {
  return ["planner-catalog", `planner-catalog-${vertical}`];
}

export async function bedClassOptions(): Promise<AdminOption[]> {
  const bedClasses = await prisma.bedClass.findMany({
    select: {
      id: true,
      name: true,
      vertical: true,
      includeInBedCount: true,
    },
    orderBy: [{ vertical: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });

  return bedClasses.map((bedClass) => ({
    value: bedClass.id,
    label: `${plannerVerticalLabels[bedClass.vertical as PlannerVertical] ?? bedClass.vertical} · ${bedClass.name}${
      bedClass.includeInBedCount ? "" : " (not in total)"
    }`,
  }));
}

export async function assertBedClass(
  vertical: string,
  bedClassId: string | null | undefined,
  field = "defaultBedClassId",
): Promise<void> {
  if (!bedClassId) {
    return;
  }

  const bedClass = await prisma.bedClass.findUnique({
    where: { id: bedClassId },
    select: { name: true, vertical: true },
  });

  if (!bedClass) {
    throw new AdminInputError(
      "The selected bed class no longer exists. Refresh the page and try again.",
      field,
    );
  }

  if (bedClass.vertical !== vertical) {
    throw new AdminInputError(
      `"${bedClass.name}" belongs to the other planner. Choose a bed class from this planner.`,
      field,
    );
  }
}
