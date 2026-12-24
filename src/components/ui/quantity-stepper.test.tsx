import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { QuantityStepper } from "@/components/ui/quantity-stepper";

describe("QuantityStepper", () => {
  it("shows the value and fires every action", async () => {
    const user = userEvent.setup();
    const onDecrease = vi.fn();
    const onIncrease = vi.fn();
    const onRemove = vi.fn();

    render(
      <QuantityStepper
        value={3}
        onDecrease={onDecrease}
        onIncrease={onIncrease}
        onRemove={onRemove}
        decreaseLabel="Decrease monitor"
        increaseLabel="Increase monitor"
        removeLabel="Remove monitor"
      />,
    );

    expect(screen.getByText("3")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Decrease monitor" }),
    );
    await user.click(
      screen.getByRole("button", { name: "Increase monitor" }),
    );
    await user.click(screen.getByRole("button", { name: "Remove monitor" }));

    expect(onDecrease).toHaveBeenCalledTimes(1);
    expect(onIncrease).toHaveBeenCalledTimes(1);
    expect(onRemove).toHaveBeenCalledTimes(1);
  });
});
