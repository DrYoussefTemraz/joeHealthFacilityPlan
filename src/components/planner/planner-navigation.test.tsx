import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { PlannerMotif } from "@/components/planner/planner-motifs";
import { PlannerStepFooter } from "@/components/planner/planner-step-footer";
import { PlannerStepNav } from "@/components/planner/planner-step-nav";
import { PlannerSwitcher } from "@/components/planner/planner-switcher";
import {
  describeStepStatus,
  formatRemainingSteps,
  getPlannerSteps,
  type PlannerStepId,
  type PlannerStepStatus,
} from "@/components/planner/planner-steps";
import {
  PLANNER_VERTICAL_ORDER,
  plannerVerticals,
} from "@/lib/planner-verticals";
import {
  getPlannerRouteHref,
  getPlannerStepRouteId,
} from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

function makeStatuses(
  overrides: Partial<Record<PlannerStepId, PlannerStepStatus>> = {},
): Record<PlannerStepId, PlannerStepStatus> {
  return {
    site: { complete: true, remainingCount: 0 },
    floors: { complete: true, remainingCount: 0 },
    rooms: { complete: false, remainingCount: 2 },
    staffing: { complete: false, remainingCount: 0 },
    fitout: { complete: false, remainingCount: 0 },
    review: { complete: false, remainingCount: 0 },
    ...overrides,
  };
}

describe("PlannerStepNav", () => {
  it("renders vertical-scoped steps, statuses and selection handlers", async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(
      <PlannerStepNav
        vertical="healthcare"
        activeStep="rooms"
        statuses={makeStatuses()}
        onSelect={onSelect}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Planning steps" });
    const stepButtons = within(nav).getAllByRole("button");
    expect(stepButtons).toHaveLength(6);
    expect(stepButtons.map((button) => button.getAttribute("data-route-id"))).toEqual(
      [
        "site",
        "floors",
        "rooms",
        "staffing",
        "fitout",
        "review",
      ].map((step) => getPlannerStepRouteId("healthcare", step as PlannerStepId)),
    );
    expect(stepButtons[0]).toHaveTextContent("Site & limits");
    expect(stepButtons[0]).toHaveTextContent("Complete");
    expect(stepButtons[2]).toHaveTextContent("Rooms & beds");
    expect(stepButtons[2]).toHaveTextContent("2 steps to complete");
    expect(stepButtons[2]).toHaveAttribute("aria-current", "step");
    expect(stepButtons[1]).not.toHaveAttribute("aria-current");
    expect(stepButtons[3]).toHaveTextContent("To do");

    await user.click(stepButtons[0]);
    expect(onSelect).toHaveBeenCalledWith("site");

    const select = screen.getByLabelText("Choose a planning step");
    expect(select).toHaveValue("rooms");
    expect(
      within(select).getAllByRole("option").map((option) => option.getAttribute("data-route-id")),
    ).toEqual(
      ["site", "floors", "rooms", "staffing", "fitout", "review"].map((step) =>
        getPlannerStepRouteId("healthcare", step as PlannerStepId),
      ),
    );
    await user.selectOptions(select, "staffing");
    expect(onSelect).toHaveBeenLastCalledWith("staffing");
  });

  it("uses university wording and route ids", () => {
    render(
      <PlannerStepNav
        vertical="universities"
        activeStep="site"
        statuses={makeStatuses()}
        onSelect={vi.fn()}
      />,
    );
    const stepButtons = screen
      .getByRole("navigation", { name: "Planning steps" })
      .querySelectorAll("ol button");
    expect(stepButtons).toHaveLength(6);
    expect(stepButtons[0]?.getAttribute("data-route-id")).toBe(
      "planner.universities.step.site",
    );
    expect(stepButtons[2]).toHaveTextContent("Rooms & seats");
    expect(stepButtons[2]?.getAttribute("data-route-id")).toBe(
      "planner.universities.step.rooms",
    );
  });
});

describe("permission-filtered planner navigation", () => {
  it("filters PlannerStepNav steps to the allowed list", () => {
    render(
      <PlannerStepNav
        vertical="healthcare"
        activeStep="rooms"
        statuses={makeStatuses()}
        allowedSteps={["rooms", "review"]}
        onSelect={vi.fn()}
      />,
    );

    const nav = screen.getByRole("navigation", { name: "Planning steps" });
    const stepButtons = Array.from(nav.querySelectorAll("ol button"));
    expect(
      stepButtons.map((button) => button.getAttribute("data-route-id")),
    ).toEqual([
      "planner.healthcare.step.rooms",
      "planner.healthcare.step.review",
    ]);
    const select = screen.getByLabelText("Choose a planning step");
    expect(
      within(select)
        .getAllByRole("option")
        .map((option) => option.getAttribute("data-route-id")),
    ).toEqual([
      "planner.healthcare.step.rooms",
      "planner.healthcare.step.review",
    ]);
  });

  it("shows only allowed vertical tabs in the planner switcher", () => {
    const { rerender } = render(
      <PlannerSwitcher current="healthcare" allowed={["healthcare"]} />,
    );
    let links = within(
      screen.getByRole("navigation", { name: "Planner type" }),
    ).getAllByRole("link");
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveTextContent("Hospitals");
    expect(links[0]).toHaveAttribute("aria-current", "page");

    rerender(
      <PlannerSwitcher
        current="healthcare"
        allowed={["hospitality", "universities"]}
      />,
    );
    links = within(
      screen.getByRole("navigation", { name: "Planner type" }),
    ).getAllByRole("link");
    expect(links.map((link) => link.getAttribute("data-planner-tab"))).toEqual([
      "hospitality",
      "universities",
    ]);
    expect(
      links.some((link) => link.getAttribute("aria-current") === "page"),
    ).toBe(false);

    rerender(<PlannerSwitcher current="healthcare" allowed={[]} />);
    expect(
      screen.queryByRole("navigation", { name: "Planner type" }),
    ).not.toBeInTheDocument();
  });
});

describe("planner theme identities", () => {
  it("gives every planner a distinct switcher label, eyebrow and PDF accent", () => {
    const labels = PLANNER_VERTICAL_ORDER.map(
      (vertical) => plannerVerticals[vertical].theme.switcherLabel,
    );
    const accents = PLANNER_VERTICAL_ORDER.map(
      (vertical) => plannerVerticals[vertical].theme.pdfAccent,
    );

    expect(new Set(labels).size).toBe(PLANNER_VERTICAL_ORDER.length);
    expect(new Set(accents).size).toBe(PLANNER_VERTICAL_ORDER.length);
    for (const accent of accents) {
      expect(accent).toMatch(/^#[0-9a-f]{6}$/i);
    }
    expect(
      PLANNER_VERTICAL_ORDER.map(
        (vertical) => plannerVerticals[vertical].eyebrow,
      ),
    ).toEqual(["Hospital planning", "Hospitality planning", "Campus planning"]);
  });

  it("renders a themed switcher with per-vertical tabs and active state", () => {
    render(<PlannerSwitcher current="hospitality" />);

    const nav = screen.getByRole("navigation", { name: "Planner type" });
    const links = within(nav).getAllByRole("link");
    expect(links.map((link) => link.textContent)).toEqual([
      "Hospitals",
      "Hotels",
      "Universities",
    ]);
    expect(links.map((link) => link.getAttribute("href"))).toEqual(
      PLANNER_VERTICAL_ORDER.map(getPlannerRouteHref),
    );
    expect(
      links.map((link) => link.getAttribute("data-planner-tab")),
    ).toEqual(PLANNER_VERTICAL_ORDER);
    expect(links[1]).toHaveAttribute("aria-current", "page");
    expect(links[0]).not.toHaveAttribute("aria-current");
    expect(links[2]).not.toHaveAttribute("aria-current");
  });

  it("renders one decorative motif per planner", () => {
    for (const vertical of PLANNER_VERTICAL_ORDER) {
      const { container, unmount } = render(
        <PlannerMotif vertical={vertical} className="h-auto w-full" />,
      );
      const motif = container.querySelector("svg");
      expect(motif).toHaveAttribute("data-planner-motif", vertical);
      expect(motif).toHaveAttribute("aria-hidden", "true");
      unmount();
    }
  });
});

describe("planner step helpers", () => {
  it("provides per-vertical labels, route ids and descriptions", () => {
    for (const vertical of [
      "healthcare",
      "hospitality",
      "universities",
    ] satisfies PlannerVertical[]) {
      const steps = getPlannerSteps(vertical);
      expect(steps).toHaveLength(6);
      for (const step of steps) {
        expect(step.routeId).toBe(getPlannerStepRouteId(vertical, step.id));
      }
    }
    const universities = getPlannerSteps("universities");
    expect(universities.find((step) => step.id === "rooms")).toMatchObject({
      label: "Rooms & seats",
    });
    expect(universities.find((step) => step.id === "review")?.description).toMatch(
      /student seats, programme coverage/,
    );
    const hotels = getPlannerSteps("hospitality");
    expect(hotels.find((step) => step.id === "rooms")).toMatchObject({
      label: "Rooms & beds",
      routeId: "planner.hospitality.step.rooms",
    });
  });

  it("formats remaining steps and describes completion", () => {
    expect(formatRemainingSteps(0)).toBe("0 steps to complete");
    expect(formatRemainingSteps(1)).toBe("1 step to complete");
    expect(formatRemainingSteps(3)).toBe("3 steps to complete");
    expect(
      describeStepStatus({ complete: true, remainingCount: 0 }),
    ).toBe("Complete");
    expect(
      describeStepStatus({ complete: false, remainingCount: 0 }),
    ).toBe("To do");
    expect(
      describeStepStatus({ complete: false, remainingCount: 1 }),
    ).toBe("1 step to complete");
  });
});

describe("PlannerStepFooter", () => {
  const steps = getPlannerSteps("healthcare");

  it("renders back, next and remaining progress actions", async () => {
    const user = userEvent.setup();
    const onGoToStep = vi.fn();
    const onOpenSummary = vi.fn();
    render(
      <PlannerStepFooter
        activeIndex={2}
        totalSteps={6}
        activeStep={steps[2]}
        previousStep={steps[1]}
        nextStep={steps[3]}
        totalRemainingCount={2}
        onGoToStep={onGoToStep}
        onOpenSummary={onOpenSummary}
      />,
    );

    const progress = screen.getByText(/Step 3 of 6/);
    expect(progress).toHaveTextContent(
      "Step 3 of 6 · Rooms · 2 steps to complete",
    );

    await user.click(screen.getByRole("button", { name: "← Back" }));
    expect(onGoToStep).toHaveBeenLastCalledWith("floors");

    await user.click(
      screen.getByRole("button", { name: "Next: Staffing & HR →" }),
    );
    expect(onGoToStep).toHaveBeenLastCalledWith("staffing");
    expect(onOpenSummary).not.toHaveBeenCalled();
  });

  it("disables back on the first step and opens the summary from the last step", async () => {
    const user = userEvent.setup();
    const onGoToStep = vi.fn();
    const onOpenSummary = vi.fn();
    render(
      <PlannerStepFooter
        activeIndex={5}
        totalSteps={6}
        activeStep={steps[5]}
        previousStep={null}
        nextStep={null}
        totalRemainingCount={0}
        onGoToStep={onGoToStep}
        onOpenSummary={onOpenSummary}
      />,
    );

    expect(screen.getByRole("button", { name: "← Back" })).toBeDisabled();
    expect(screen.getByText("Step 6 of 6 · Review")).toBeInTheDocument();
    expect(screen.queryByText(/step to complete/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Open summary" }));
    expect(onOpenSummary).toHaveBeenCalledTimes(1);
    expect(onGoToStep).not.toHaveBeenCalled();

    render(
      <PlannerStepFooter
        activeIndex={0}
        totalSteps={6}
        activeStep={steps[0]}
        previousStep={steps[1]}
        nextStep={null}
        totalRemainingCount={1}
        onGoToStep={onGoToStep}
        onOpenSummary={onOpenSummary}
      />,
    );
    expect(screen.getByText(/1 step to complete/)).toBeInTheDocument();
  });
});
