import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import AdminError from "@/app/admin/error";
import AdminNotFound from "@/app/admin/not-found";
import AppError from "@/app/error";
import ContactError from "@/app/contact/error";
import FacilitiesError from "@/app/facilities/error";
import NotFound from "@/app/not-found";
import PlannerError from "@/app/planner/error";
import SupportError from "@/app/support/error";
import {
  ErrorState,
  readErrorDigest,
} from "@/components/error-state";
import {
  AdminFormSkeleton,
  AdminListSkeleton,
  AdminPlanDetailSkeleton,
  ContactSkeleton,
  FacilityDetailSkeleton,
  ListingSkeleton,
  PageSkeleton,
  PlannerSkeleton,
  SupportSkeleton,
} from "@/components/loading/route-skeletons";
import { Skeleton, SkeletonGroup } from "@/components/loading/skeleton";
import { NotFoundState } from "@/components/not-found-state";
import { RouteError, useRouteErrorLog } from "@/components/route-error";

describe("ErrorState and digest helpers", () => {
  it("narrows arbitrary thrown values to a string digest", () => {
    expect(readErrorDigest({ digest: "abc123" })).toBe("abc123");
    expect(readErrorDigest({ digest: 123 })).toBeNull();
    expect(readErrorDigest({})).toBeNull();
    expect(readErrorDigest("boom")).toBeNull();
    expect(readErrorDigest(null)).toBeNull();
    expect(readErrorDigest(undefined)).toBeNull();
  });

  it("renders error copy, digest, retry and configurable links", async () => {
    const user = userEvent.setup();
    const onRetry = vi.fn();
    render(
      <ErrorState
        eyebrow="500 · Admin"
        title="Something broke"
        description="Try again shortly."
        digest="ref-123"
        onRetry={onRetry}
        homeHref="/admin"
        homeLabel="Admin home"
        secondaryLinks={[
          { href: "/admin/plans", label: "Saved plans" },
          { href: "/", label: "Site home" },
        ]}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("500 · Admin")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Something broke" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Try again shortly.")).toBeInTheDocument();
    expect(screen.getByText("Reference: ref-123")).toBeInTheDocument();

    expect(screen.getByRole("link", { name: "Admin home" })).toHaveAttribute(
      "href",
      "/admin",
    );
    expect(screen.getByRole("link", { name: "Saved plans" })).toHaveAttribute(
      "href",
      "/admin/plans",
    );
    expect(screen.getByRole("link", { name: "Site home" })).toHaveAttribute(
      "href",
      "/",
    );

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("uses default home link and omits missing eyebrow, digest and links", () => {
    render(
      <ErrorState
        title="Oops"
        description="No detail."
        digest={null}
        onRetry={vi.fn()}
      />,
    );
    expect(screen.queryByText(/Reference:/)).not.toBeInTheDocument();
    expect(screen.queryByText("500 · Admin")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getAllByRole("link")).toHaveLength(1);
  });
});

describe("RouteError", () => {
  it("logs the error and forwards retry, digest and custom classes", async () => {
    const user = userEvent.setup();
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const error = { digest: "route-digest" };
    const retry = vi.fn();

    const { container } = render(
      <RouteError
        error={error}
        retry={retry}
        title="Route failed"
        description="Route description"
        eyebrow="500"
        homeHref="/fallback"
        homeLabel="Fallback"
        secondaryLinks={[{ href: "/help", label: "Help" }]}
        className="custom-frame"
      />,
    );

    expect(consoleError).toHaveBeenCalledWith(error);
    expect(container.firstElementChild).toHaveClass("custom-frame");
    expect(screen.getByText("Reference: route-digest")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Fallback" })).toHaveAttribute(
      "href",
      "/fallback",
    );
    expect(screen.getByRole("link", { name: "Help" })).toHaveAttribute(
      "href",
      "/help",
    );
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("renders an unframed card when className is empty and uses the default frame", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    const { container, unmount } = render(
      <RouteError
        error={new Error("no digest")}
        retry={vi.fn()}
        title="Card"
        description="Inline card"
        className=""
      />,
    );
    expect(container.firstElementChild?.tagName).toBe("DIV");
    expect(container.firstElementChild).not.toHaveClass("mx-auto");
    expect(
      container.firstElementChild?.querySelector('[role="alert"]'),
    ).toBeInTheDocument();
    expect(screen.queryByText(/Reference:/)).not.toBeInTheDocument();
    unmount();

    const second = render(
      <RouteError
        error="plain"
        retry={vi.fn()}
        title="Framed"
        description="Framed error"
      />,
    );
    expect(second.container.firstElementChild?.className).toContain(
      "mx-auto flex w-full max-w-6xl justify-center",
    );
    expect(consoleError).toHaveBeenCalled();
  });

  it("exposes the logging hook directly", () => {
    const consoleError = vi
      .spyOn(console, "error")
      .mockImplementation(() => {});
    function Harness({ error }: { error: unknown }) {
      useRouteErrorLog(error);
      return <div>logged</div>;
    }
    const error = new Error("hook");
    render(<Harness error={error} />);
    expect(consoleError).toHaveBeenCalledWith(error);
  });
});

describe("NotFoundState and route 404 pages", () => {
  it("renders default and custom 404 layouts", () => {
    const { unmount } = render(
      <NotFoundState
        title="Missing"
        description="Nothing here"
        homeHref="/start"
        homeLabel="Start"
        links={[{ href: "/other", label: "Other" }]}
      />,
    );
    expect(screen.getByText("404")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Missing" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Start" })).toHaveAttribute(
      "href",
      "/start",
    );
    expect(screen.getByRole("link", { name: "Other" })).toHaveAttribute(
      "href",
      "/other",
    );
    unmount();

    render(
      <NotFoundState
        eyebrow="Custom"
        title="Gone"
        description="Old route"
        homeHref="/"
        homeLabel="Home"
      />,
    );
    expect(screen.getByText("Custom")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Home" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("renders the public and admin not-found pages with scoped links", () => {
    const publicPage = render(<NotFound />);
    expect(
      screen.getByRole("heading", { name: "This page is not on the plan" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Browse facilities/ }),
    ).toHaveAttribute("href", "/facilities");
    expect(
      screen.getByRole("link", { name: /Open the planner/ }),
    ).toHaveAttribute("href", "/planner/hospitals");
    publicPage.unmount();

    render(<AdminNotFound />);
    expect(screen.getByText("404 · Admin")).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Record not found" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to admin overview/ }),
    ).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Saved plans" })).toHaveAttribute(
      "href",
      "/admin/plans",
    );
    expect(screen.getByRole("link", { name: "Back to site" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("renders each route error wrapper with its scoped recovery links", async () => {
    const user = userEvent.setup();
    vi.spyOn(console, "error").mockImplementation(() => {});
    const retry = vi.fn();

    const app = render(<AppError error={{ digest: "d1" }} retry={retry} />);
    expect(
      screen.getByRole("heading", { name: "Something went wrong" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
    app.unmount();

    const admin = render(<AdminError error={new Error("x")} retry={retry} />);
    expect(
      screen.getByRole("heading", { name: "Admin page could not load" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Back to admin overview/ }),
    ).toHaveAttribute("href", "/admin");
    expect(screen.getByRole("link", { name: "Saved plans" })).toHaveAttribute(
      "href",
      "/admin/plans",
    );
    admin.unmount();

    const planner = render(
      <PlannerError error={new Error("x")} retry={retry} />,
    );
    expect(
      screen.getByRole("heading", { name: "Planner could not load" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Hospital planner" }),
    ).toHaveAttribute("href", "/planner/hospitals");
    expect(
      screen.getByRole("link", { name: "Hotel planner" }),
    ).toHaveAttribute("href", "/planner/hotels");
    expect(
      screen.getByRole("link", { name: "University planner" }),
    ).toHaveAttribute("href", "/planner/universities");
    planner.unmount();

    const facilities = render(
      <FacilitiesError error={new Error("x")} retry={retry} />,
    );
    expect(
      screen.getByRole("heading", { name: "Facility plans could not load" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Browse facilities" }),
    ).toHaveAttribute("href", "/facilities");
    facilities.unmount();

    const contact = render(
      <ContactError error={new Error("x")} retry={retry} />,
    );
    expect(
      screen.getByRole("heading", { name: "Contact page could not load" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
    contact.unmount();

    render(<SupportError error={new Error("x")} retry={retry} />);
    expect(
      screen.getByRole("heading", { name: "Support page could not load" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Back to home" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});

describe("loading primitives and route skeletons", () => {
  it("marks decorative blocks hidden and announces skeleton groups", () => {
    render(
      <SkeletonGroup label="Loading widget…" className="custom-group">
        <Skeleton className="custom-block" />
      </SkeletonGroup>,
    );
    const status = screen.getByRole("status");
    expect(status).toHaveClass("custom-group");
    expect(status).toHaveAttribute("aria-live", "polite");
    expect(screen.getByText("Loading widget…")).toHaveClass("sr-only");
    expect(status.querySelector(".custom-block")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
  });

  it.each([
    ["Loading page…", PageSkeleton],
    ["Loading facilities…", ListingSkeleton],
    ["Loading facility plan…", FacilityDetailSkeleton],
    ["Loading contact page…", ContactSkeleton],
    ["Loading support page…", SupportSkeleton],
    ["Loading the building planner…", PlannerSkeleton],
    ["Loading admin records…", AdminListSkeleton],
    ["Loading admin form…", AdminFormSkeleton],
    ["Loading saved plan…", AdminPlanDetailSkeleton],
  ])("renders the %s skeleton", (label, Component) => {
    render(<Component />);
    const status = screen.getByRole("status");
    expect(status).toBeInTheDocument();
    if (label === "Loading facility plan…") {
      expect(status).toHaveClass("mt-8");
    }
    expect(status).toHaveTextContent(label);
    expect(status.querySelectorAll('[aria-hidden="true"]').length).toBeGreaterThan(
      0,
    );
  });
});
