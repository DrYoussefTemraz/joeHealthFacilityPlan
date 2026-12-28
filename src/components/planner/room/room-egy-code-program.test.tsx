import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { RoomEgyCodeProgram } from "@/components/planner/room/room-egy-code-program";
import type { RoomEgyCodeView } from "@/components/planner/room/types";

const view: RoomEgyCodeView = {
  spec: {
    id: "med-surg-patient-room",
    roomTemplateId: "med-surg-patient-room",
    kind: "app-room",
    category: "inpatient",
    nameEn: "Med surg patient room",
    nameAr: "غرفة مريض فردية",
    matchType: "direct",
    codeMinAreaSqm: 10,
    areaBasis: "per room, excl. bathroom",
    areaBasisType: "room",
    codeMinSideM: 3,
    patientBeds: 1,
    sanitaryRequirements: "Private bathroom ≥3.5 m²; grab bars at WC.",
    codeUtilities: "Medical gases at bed head.",
    codeEquipmentFurniture: "Bed, wardrobe, chair.",
    codeOtherRequirements: "Door ≥1.20 m clear.",
    codeClause: "1.1.2.1",
    codePage: "2-4",
    sortOrder: 0,
  },
  area: {
    status: "below-minimum",
    areaSqm: 9,
    minimumAreaSqm: 10,
    statedMinimumAreaSqm: 10,
    basisType: "room",
    basisText: "per room, excl. bathroom",
    bedCount: 1,
    message: "Below the 10 m² GAHAR-EgyCode minimum.",
  },
};

describe("RoomEgyCodeProgram", () => {
  it("shows the Egyptian room specification in the rooms step", () => {
    render(
      <RoomEgyCodeProgram
        roomName="Patient room 1"
        egyCode={view}
        disclaimer="GAHAR sits beside iHFG."
      />,
    );

    expect(
      screen.getByRole("heading", {
        name: "GAHAR-EgyCode room specification",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("GAHAR sits beside iHFG.")).toBeInTheDocument();
    expect(screen.getByText("Direct match")).toBeInTheDocument();
    expect(screen.getByText("Med surg patient room")).toBeInTheDocument();
    expect(screen.getByText("غرفة مريض فردية")).toBeInTheDocument();
    expect(screen.getByText("GAHAR-EgyCode area check")).toBeInTheDocument();
    expect(screen.getByText(/Below the 10 m² GAHAR-EgyCode minimum/))
      .toBeInTheDocument();
    expect(screen.getByText("Private bathroom ≥3.5 m²; grab bars at WC."))
      .toBeInTheDocument();
    expect(screen.getByText("Clause 1.1.2.1 · page 2-4")).toBeInTheDocument();
    expect(screen.getByText(/GAHAR-EgyCode room specification/)).toBeInTheDocument();
  });

  it("explains when no Egyptian room row is mapped", () => {
    render(
      <RoomEgyCodeProgram
        roomName="Patient room 1"
        egyCode={{
          area: {
            status: "not-specified",
            areaSqm: 12,
            basisType: "none",
            bedCount: 1,
            message: "No GAHAR-EgyCode room specification is mapped.",
          },
        }}
        disclaimer="GAHAR sits beside iHFG."
      />,
    );

    expect(
      screen.getByText(/No GAHAR-EgyCode room specification row is mapped/),
    ).toBeInTheDocument();
  });
});
