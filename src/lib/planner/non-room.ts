import type { Floor } from "../types";

export interface FloorNonRoomSummary {
  totalPercent: number;
  definedAreaSqm: number;
  actualUnallocatedAreaSqm: number;
  actualNonRoomPercent: number;
  differenceAreaSqm: number;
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
  const definedAreaSqm = (grossAreaSqm * totalPercent) / 100;
  const actualUnallocatedAreaSqm = grossAreaSqm - netAreaSqm;
  const actualNonRoomPercent =
    grossAreaSqm > 0
      ? (actualUnallocatedAreaSqm / grossAreaSqm) * 100
      : 0;
  const differenceAreaSqm =
    definedAreaSqm - actualUnallocatedAreaSqm;
  const suggestedGrossAreaSqm =
    netAreaSqm > 0 && totalPercent < 100
      ? netAreaSqm / (1 - totalPercent / 100)
      : null;

  return {
    totalPercent,
    definedAreaSqm,
    actualUnallocatedAreaSqm,
    actualNonRoomPercent,
    differenceAreaSqm,
    suggestedGrossAreaSqm,
  };
}
