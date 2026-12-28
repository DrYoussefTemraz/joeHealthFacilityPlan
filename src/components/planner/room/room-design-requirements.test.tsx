import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { RoomDesignRequirements } from "@/components/planner/room/room-design-requirements";
import type { RoomDesignRequirementView } from "@/components/planner/room/types";

const view: RoomDesignRequirementView = {
  requirements: [],
  groups: [],
  area: {
    status: "within-range",
    areaSqm: 12,
    minimumAreaSqm: 10,
    recommendedAreaSqm: 12,
    basis: "room",
    bedCount: 1,
    bedUnit: "bed",
    source: "ihfg",
    message: "Meets the 10 m² minimum and sits within the 12 m² recommended area.",
  },
  count: 0,
  criticalCount: 0,
  priority1Count: 0,
  priority2Count: 0,
  sectionCount: 0,
  lowestConfidence: null,
  oldestVerification: null,
  isMapped: false,
  egyCode: {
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
      reviewNote: "",
      sortOrder: 0,
    },
    area: {
      status: "meets-minimum",
      areaSqm: 12,
      minimumAreaSqm: 10,
      statedMinimumAreaSqm: 10,
      basisType: "room",
      basisText: "per room, excl. bathroom",
      bedCount: 1,
      message: "Meets the 10 m² GAHAR-EgyCode minimum.",
    },
  },
};

describe("RoomDesignRequirements", () => {
  it("shows the GAHAR-EgyCode tab beside iHFG and surfaces the code row", async () => {
    const user = userEvent.setup();
    render(
      <RoomDesignRequirements
        roomName="Patient room 1"
        view={view}
        disclaimer="iHFG disclaimer"
        egyCodeDisclaimer="GAHAR disclaimer"
      />,
    );
    await user.click(screen.getByText("Design requirements"));

    expect(screen.getByRole("tab", { name: "iHFG" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    await user.click(screen.getByRole("tab", { name: "GAHAR-EgyCode" }));

    expect(screen.getByRole("tab", { name: "GAHAR-EgyCode" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByText("GAHAR disclaimer")).toBeInTheDocument();
    expect(screen.getByText("Direct match")).toBeInTheDocument();
    expect(screen.getByText("Med surg patient room")).toBeInTheDocument();
    expect(
      screen.getByText(/Private bathroom ≥3.5 m²/),
    ).toBeInTheDocument();
    expect(screen.getByText("Clause 1.1.2.1 · page 2-4")).toBeInTheDocument();
    expect(screen.getByText(/Meets the 10 m² GAHAR-EgyCode minimum/))
      .toBeInTheDocument();
    expect(screen.getByText(/Egyptian design standards/)).toBeInTheDocument();
  });

  it("keeps the iHFG area status and requirements visible on the default tab", async () => {
    const user = userEvent.setup();
    render(
      <RoomDesignRequirements
        roomName="Patient room 1"
        view={view}
        disclaimer="iHFG disclaimer"
        egyCodeDisclaimer="GAHAR disclaimer"
      />,
    );
    await user.click(screen.getByText("Design requirements"));

    expect(screen.getByText("iHFG disclaimer")).toBeInTheDocument();
    expect(screen.getByText(/Meets the 10 m² minimum/)).toBeInTheDocument();
    expect(screen.getByText(/No design requirements are mapped/))
      .toBeInTheDocument();
  });
});
