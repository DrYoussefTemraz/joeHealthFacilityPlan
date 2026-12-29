import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CompactNav, DesktopNav, PlannerNav } from "@/components/site-nav";

const mocks = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
}));

function openCompactMenu() {
  fireEvent.click(
    screen.getByRole("button", { name: "Open navigation menu" }),
  );
}

describe("site navigation", () => {
  beforeEach(() => {
    mocks.pathname = "/";
  });

  it("scopes the active planner link to its vertical theme", () => {
    mocks.pathname = "/planner/hotels/rooms";

    render(
      <>
        <PlannerNav />
        <CompactNav />
      </>,
    );
    openCompactMenu();

    const plannerNavs = screen.getAllByRole("navigation", {
      name: "Planner sections",
    });
    expect(plannerNavs).toHaveLength(2);

    for (const nav of plannerNavs) {
      const active = within(nav)
        .getAllByRole("link")
        .find((link) => link.getAttribute("aria-current") === "page");
      expect(active).toHaveTextContent("Hotels");
      expect(active).toHaveAttribute("data-planner-vertical", "hospitality");

      const hospital = within(nav).getByRole("link", { name: "Hospitals" });
      expect(hospital).not.toHaveAttribute("data-planner-vertical");
    }
  });

  it("leaves non-planner active tabs on the neutral site theme", () => {
    mocks.pathname = "/facilities";

    render(<DesktopNav />);

    const nav = screen.getByRole("navigation", { name: "Main" });
    const active = within(nav)
      .getAllByRole("link")
      .find((link) => link.getAttribute("aria-current") === "page");
    expect(active).toHaveTextContent("Facilities");
    expect(active).not.toHaveAttribute("data-planner-vertical");
  });

  it("keeps planner links out of the primary navigation", () => {
    render(<DesktopNav permissions={["planner.healthcare.access"]} />);

    const nav = screen.getByRole("navigation", { name: "Main" });
    const labels = within(nav)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(labels).toContain("Facilities");
    expect(labels).toContain("Roadmap");
    expect(labels).toContain("Contact");
    expect(labels.some((label) => label?.includes("planner"))).toBe(false);
  });

  it("shows guests only public sections without planner navigation", () => {
    render(
      <>
        <DesktopNav permissions={[]} />
        <PlannerNav permissions={[]} />
        <CompactNav permissions={[]} />
      </>,
    );
    openCompactMenu();

    expect(
      screen.queryByRole("navigation", { name: "Planner sections" }),
    ).not.toBeInTheDocument();

    for (const nav of screen.getAllByRole("navigation", { name: "Main" })) {
      const labels = within(nav)
        .getAllByRole("link")
        .map((link) => link.textContent);
      expect(labels).toContain("Facilities");
      expect(labels).toContain("Contact");
      expect(labels.some((label) => label?.includes("planner"))).toBe(false);
    }
  });

  it("shows only planner verticals the viewer may open", () => {
    render(
      <>
        <DesktopNav permissions={["planner.healthcare.access", "account.read"]} />
        <PlannerNav permissions={["planner.healthcare.access"]} />
        <CompactNav permissions={["planner.hospitality.access"]} />
      </>,
    );
    openCompactMenu();

    const desktop = screen.getAllByRole("navigation", { name: "Main" })[0];
    const primaryLabels = within(desktop)
      .getAllByRole("link")
      .map((link) => link.textContent);
    expect(primaryLabels).not.toContain("Hospitals");

    const [standalone, compact] = screen.getAllByRole("navigation", {
      name: "Planner sections",
    });

    expect(
      within(standalone).getByRole("link", { name: "Hospitals" }),
    ).toBeInTheDocument();
    expect(
      within(standalone).queryByRole("link", { name: "Hotels" }),
    ).not.toBeInTheDocument();
    expect(
      within(standalone).queryByRole("link", { name: "Universities" }),
    ).not.toBeInTheDocument();

    expect(
      within(compact).getByRole("link", { name: "Hotels" }),
    ).toBeInTheDocument();
    expect(
      within(compact).queryByRole("link", { name: "Hospitals" }),
    ).not.toBeInTheDocument();
  });

  it("renders no planner bar for viewers without planner access", () => {
    render(
      <PlannerNav
        permissions={["admin.overview.read", "planner.healthcare.step.site"]}
      />,
    );

    expect(
      screen.queryByRole("navigation", { name: "Planner sections" }),
    ).not.toBeInTheDocument();
  });
});

describe("compact navigation menu", () => {
  beforeEach(() => {
    mocks.pathname = "/";
  });

  it("toggles a labelled disclosure panel and closes after navigation", () => {
    render(<CompactNav />);

    const trigger = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Main" }),
    ).not.toBeInTheDocument();

    fireEvent.click(trigger);

    const closeTrigger = screen.getByRole("button", {
      name: "Close navigation menu",
    });
    expect(closeTrigger).toHaveAttribute("aria-expanded", "true");
    const nav = screen.getByRole("navigation", { name: "Main" });
    const panelId = closeTrigger.getAttribute("aria-controls");
    expect(panelId).toBeTruthy();
    expect(document.getElementById(panelId as string)).toContainElement(nav);

    fireEvent.click(within(nav).getByRole("link", { name: "Facilities" }));

    expect(
      screen.getByRole("button", { name: "Open navigation menu" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Main" }),
    ).not.toBeInTheDocument();
  });

  it("groups permitted planners inside the compact menu", () => {
    render(<CompactNav permissions={["planner.universities.access"]} />);

    openCompactMenu();

    const main = screen.getByRole("navigation", { name: "Main" });
    expect(
      within(main).queryByRole("link", { name: "Universities" }),
    ).not.toBeInTheDocument();

    const planners = screen.getByRole("navigation", {
      name: "Planner sections",
    });
    expect(
      within(planners).getByRole("link", { name: "Universities" }),
    ).toBeInTheDocument();
    expect(
      within(planners).queryByRole("link", { name: "Hospitals" }),
    ).not.toBeInTheDocument();
  });

  it("closes on Escape and returns focus to the trigger", () => {
    render(<CompactNav />);

    const trigger = screen.getByRole("button", {
      name: "Open navigation menu",
    });
    fireEvent.click(trigger);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(
      screen.getByRole("button", { name: "Open navigation menu" }),
    ).toHaveFocus();
    expect(
      screen.queryByRole("navigation", { name: "Main" }),
    ).not.toBeInTheDocument();
  });

  it("closes when pointer interaction happens outside the menu", () => {
    render(
      <div>
        <CompactNav />
        <button type="button">Elsewhere</button>
      </div>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Open navigation menu" }),
    );
    expect(
      screen.getByRole("navigation", { name: "Main" }),
    ).toBeInTheDocument();

    fireEvent.pointerDown(screen.getByRole("button", { name: "Elsewhere" }));

    expect(
      screen.getByRole("button", { name: "Open navigation menu" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Main" }),
    ).not.toBeInTheDocument();
  });

  it("closes when the route changes", () => {
    const { rerender } = render(<CompactNav />);
    fireEvent.click(
      screen.getByRole("button", { name: "Open navigation menu" }),
    );
    expect(
      screen.getByRole("navigation", { name: "Main" }),
    ).toBeInTheDocument();

    mocks.pathname = "/facilities";
    rerender(<CompactNav />);

    expect(
      screen.getByRole("button", { name: "Open navigation menu" }),
    ).toHaveAttribute("aria-expanded", "false");
    expect(
      screen.queryByRole("navigation", { name: "Main" }),
    ).not.toBeInTheDocument();
  });
});
