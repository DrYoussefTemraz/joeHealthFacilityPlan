import type { Floor, NonRoomAreaLine } from "../types";

export interface FloorNonRoomSummary {
  /** Defined non-room area as a share of the layout area, or null when unset. */
  totalPercent: number | null;
  isLayoutConfigured: boolean;
  /** Sum of the non-room lines in square metres. */
  definedAreaSqm: number;
  actualUnallocatedAreaSqm: number | null;
  actualNonRoomPercent: number | null;
  overAllocatedAreaSqm: number;
  differenceAreaSqm: number | null;
  suggestedGrossAreaSqm: number | null;
}

function nonNegative(value: number): number {
  return Number.isFinite(value) ? Math.max(0, value) : 0;
}

/**
 * Resolve a line's absolute area. A version-11 line saved without a layout
 * area or rooms keeps its percentage until the floor area is known.
 */
export function getNonRoomAreaSqm(
  line: Pick<NonRoomAreaLine, "areaSqm" | "legacyPercentOfGross">,
  grossAreaSqm: number,
): number {
  const storedArea = nonNegative(line.areaSqm);
  if (storedArea > 0 || line.legacyPercentOfGross === undefined) {
    return storedArea;
  }

  const gross = nonNegative(grossAreaSqm);
  return gross > 0
    ? (gross * nonNegative(line.legacyPercentOfGross)) / 100
    : storedArea;
}

export function calculateFloorNonRoomSummary(
  floor: Floor,
  netRoomAreaSqm: number,
): FloorNonRoomSummary {
  const grossAreaSqm = nonNegative(floor.grossAreaSqm);
  const definedAreaSqm = (floor.nonRoomAreas ?? []).reduce(
    (total, line) => total + getNonRoomAreaSqm(line, grossAreaSqm),
    0,
  );
  const netAreaSqm = nonNegative(netRoomAreaSqm);
  const isLayoutConfigured = grossAreaSqm > 0;
  const totalPercent = isLayoutConfigured
    ? (definedAreaSqm / grossAreaSqm) * 100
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
    isLayoutConfigured && actualUnallocatedAreaSqm !== null
      ? definedAreaSqm - actualUnallocatedAreaSqm
      : null;
  // Areas are absolute, so the layout that exactly fits the planned rooms and
  // the entered non-room areas is their sum.
  const suggestedGrossAreaSqm =
    netAreaSqm > 0 || definedAreaSqm > 0
      ? netAreaSqm + definedAreaSqm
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
