import { render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { CompactNav, DesktopNav } from "@/components/site-nav";

const mocks = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => mocks.pathname,
}));

describe("site navigation planner theming", () => {
  beforeEach(() => {
    mocks.pathname = "/";
  });

  it("scopes the active planner tab to its vertical theme", () => {
    mocks.pathname = "/planner/hotels/rooms";

    render(
      <>
        <DesktopNav />
        <CompactNav />
      </>,
    );

    for (const nav of screen.getAllByRole("navigation", { name: "Main" })) {
      const active = within(nav)
        .getAllByRole("link")
        .find((link) => link.getAttribute("aria-current") === "page");
      expect(active).toHaveTextContent("Hotel planner");
      expect(active).toHaveAttribute("data-planner-vertical", "hospitality");

      const hospital = within(nav).getByRole("link", {
        name: "Hospital planner",
      });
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
});
