import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EgyCodeSummaryCard } from "@/components/planner/summary/egy-code-summary-card";
import type { EgyCodeSummary } from "@/lib/types";

const summary: EgyCodeSummary = {
  roomCount: 2,
  mappedRoomCount: 2,
  directCount: 1,
  partialCount: 0,
  notFoundCount: 1,
  missingSpecCount: 0,
  belowMinimumCount: 1,
  referenceOnlyCount: 0,
  newRoomCount: 1,
  generalRuleCount: 1,
  finishCount: 1,
  rooms: [
    {
      roomId: "room-1",
      roomName: "Patient room 1",
      templateId: "med-surg-patient-room",
      category: "inpatient",
      specId: "med-surg-patient-room",
      nameEn: "Med surg patient room",
      matchType: "direct",
      area: {
        status: "below-minimum",
        areaSqm: 9,
        minimumAreaSqm: 10,
        statedMinimumAreaSqm: 10,
        basisType: "room",
        basisText: "per room",
        bedCount: 1,
        message: "Below the 10 m² GAHAR-EgyCode minimum.",
      },
      codeClause: "1.1.2.1",
      codePage: "2-4",
    },
    {
      roomId: "room-2",
      roomName: "Bariatric room 1",
      templateId: "bariatric-patient-room",
      category: "inpatient",
      specId: "bariatric-patient-room",
      nameEn: "Bariatric patient room",
      matchType: "not-found",
      area: {
        status: "not-specified",
        areaSqm: 30,
        basisType: "none",
        bedCount: 1,
        message: "GAHAR-EgyCode has no room-level clause located for this room.",
      },
    },
  ],
  newRoomSpecs: [
    {
      id: "NEW-001",
      kind: "new-room",
      category: "inpatient",
      nameEn: "Isolation anteroom",
      nameAr: "ردهة العزل",
      matchType: "new",
      codeSpecification: "Hand-wash basin; PPE storage.",
      codeClause: "1.1.2.2",
      codePage: "3",
      areaBasisType: "none",
      sortOrder: 0,
    },
  ],
  generalRules: [
    {
      id: "gahar-rule-1",
      topic: "Doors",
      appliesTo: "Rooms used by patients",
      requirement: "≥1.20 m",
      codeClause: "1.2.10.4",
      codePage: "11-85",
      sortOrder: 0,
    },
  ],
  finishes: [
    {
      id: "gahar-finish-1-patient-rooms",
      spaceType: "Patient rooms",
      floorCriteria: "disinfectable",
      wallCriteria: "impact resistant",
      ceilingCriteria: "",
      codeClause: "4.4.2-4.4.4",
      codePage: "110-112",
      sortOrder: 0,
    },
  ],
};

describe("EgyCodeSummaryCard", () => {
  it("summarizes Egyptian code coverage, new rooms, rules and finishes", () => {
    render(
      <EgyCodeSummaryCard
        summary={summary}
        disclaimer="GAHAR-EgyCode sits beside iHFG."
      />,
    );

    expect(
      screen.getByRole("heading", { name: "GAHAR-EgyCode room reference" }),
    ).toBeInTheDocument();
    expect(screen.getByText("GAHAR-EgyCode sits beside iHFG.")).toBeInTheDocument();
    expect(screen.getByText("2/2")).toBeInTheDocument();
    expect(screen.getByText("1 / 0 / 1")).toBeInTheDocument();
    expect(
      screen.getByText(/below the GAHAR-EgyCode minimum area/),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Patient room 1").length).toBeGreaterThan(0);
    expect(screen.getByText(/Code-proposed new rooms \(1\)/))
      .toBeInTheDocument();
    expect(screen.getByText("Isolation anteroom")).toBeInTheDocument();
    expect(screen.getByText("Doors")).toBeInTheDocument();
    expect(screen.getByText("Patient rooms")).toBeInTheDocument();
  });

  it("shows an empty prompt when no rooms are placed", () => {
    render(
      <EgyCodeSummaryCard
        summary={{
          ...summary,
          roomCount: 0,
          mappedRoomCount: 0,
          directCount: 0,
          notFoundCount: 0,
          belowMinimumCount: 0,
          rooms: [],
        }}
        disclaimer="GAHAR-EgyCode sits beside iHFG."
      />,
    );

    expect(
      screen.getByText(/Add a hospital room to see the GAHAR-EgyCode/),
    ).toBeInTheDocument();
  });
});
