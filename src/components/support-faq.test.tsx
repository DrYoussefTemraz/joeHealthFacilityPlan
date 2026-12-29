import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { SupportFaq } from "@/components/support-faq";

const items = [
  {
    id: "faq-a",
    category: "Getting started",
    sortOrder: 10,
    question: "How do I start?",
    answer: "Open a planner and begin with Site & limits.",
  },
  {
    id: "faq-b",
    category: "Review & outputs",
    sortOrder: 10,
    question: "Are costs final?",
    answer: "No, they are preliminary estimates.",
  },
];

describe("SupportFaq", () => {
  it("renders grouped categories and questions as accessible details", () => {
    render(<SupportFaq items={items} />);

    expect(
      screen.getByRole("heading", {
        name: "Quick answers about planning in JoeHealthPlan",
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Getting started" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("heading", { name: "Review & outputs" }),
    ).toBeInTheDocument();
    expect(screen.getByText("How do I start?")).toBeInTheDocument();
    expect(
      screen.getByText("No, they are preliminary estimates."),
    ).toBeInTheDocument();
  });

  it("shows an empty state when no FAQ items are published", () => {
    render(<SupportFaq items={[]} />);
    expect(
      screen.getByText(/No FAQ items are published right now/),
    ).toBeInTheDocument();
  });
});
