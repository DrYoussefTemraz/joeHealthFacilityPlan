import type { Floor } from "../types";

export interface FloorNonRoomSummary {
  totalPercent: number;
  isLayoutConfigured: boolean;
  definedAreaSqm: number | null;
  actualUnallocatedAreaSqm: number | null;
  actualNonRoomPercent: number | null;
  overAllocatedAreaSqm: number;
  differenceAreaSqm: number | null;
  suggestedGrossAreaSqm: number | null;
}

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

export function calculateFloorNonRoomSummary(
  floor: Floor,
  netRoomAreaSqm: number,
): FloorNonRoomSummary {
  const totalPercent = (floor.nonRoomAreas ?? []).reduce(
    (total, line) => total + nonNegative(line.percentOfGross),
    0,
  );
  const grossAreaSqm = nonNegative(floor.grossAreaSqm);
  const netAreaSqm = nonNegative(netRoomAreaSqm);
  const isLayoutConfigured = grossAreaSqm > 0;
  const definedAreaSqm = isLayoutConfigured
    ? (grossAreaSqm * totalPercent) / 100
    : null;
  const overAllocatedAreaSqm = isLayoutConfigured
    ? Math.max(netAreaSqm - grossAreaSqm, 0)
    : 0;
  const actualUnallocatedAreaSqm = isLayoutConfigured
    ? Math.max(grossAreaSqm - netAreaSqm, 0)
    : null;
  const actualNonRoomPercent =
    isLayoutConfigured && actualUnallocatedAreaSqm !== null
      ? (actualUnallocatedAreaSqm / grossAreaSqm) * 100
      : null;
  const differenceAreaSqm =
    definedAreaSqm !== null && actualUnallocatedAreaSqm !== null
      ? definedAreaSqm - actualUnallocatedAreaSqm
      : null;
  const suggestedGrossAreaSqm =
    netAreaSqm > 0 && totalPercent < 100
      ? netAreaSqm / (1 - totalPercent / 100)
      : null;

  return {
    totalPercent,
    isLayoutConfigured,
    definedAreaSqm,
    actualUnallocatedAreaSqm,
    actualNonRoomPercent,
    overAllocatedAreaSqm,
    differenceAreaSqm,
    suggestedGrossAreaSqm,
  };
}
