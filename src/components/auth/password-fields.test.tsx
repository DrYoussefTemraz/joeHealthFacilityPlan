import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";

import { NewPasswordFields } from "@/components/auth/new-password-fields";
import { PasswordField } from "@/components/auth/password-field";

describe("PasswordField", () => {
  it("toggles between hidden and visible text with an accessible eye button", async () => {
    const user = userEvent.setup();
    render(
      <PasswordField
        label="Current password"
        name="currentPassword"
        autoComplete="current-password"
      />,
    );

    const input = screen.getByLabelText("Current password");
    expect(input).toHaveAttribute("type", "password");

    await user.click(
      screen.getByRole("button", { name: "Show current password" }),
    );
    expect(input).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Hide current password" }),
    ).toHaveAttribute("aria-pressed", "true");

    await user.click(
      screen.getByRole("button", { name: "Hide current password" }),
    );
    expect(input).toHaveAttribute("type", "password");
  });

  it("wires error and hint descriptions to the input", () => {
    render(
      <PasswordField
        label="Password"
        name="password"
        error="Use a stronger password."
        hint="Shared policy hint."
      />,
    );

    const input = screen.getByLabelText("Password");
    expect(input).toHaveAttribute("aria-invalid", "true");
    const describedBy = input.getAttribute("aria-describedby") ?? "";
    expect(describedBy).toContain("-hint");
    expect(describedBy).toContain("-error");
    expect(screen.getByText("Use a stronger password.")).toBeInTheDocument();
    expect(screen.getByText("Shared policy hint.")).toBeInTheDocument();
  });
});

describe("NewPasswordFields", () => {
  it("guides live password requirements and confirm matching", async () => {
    const user = userEvent.setup();
    render(<NewPasswordFields />);

    const password = screen.getByLabelText("New password");
    const confirm = screen.getByLabelText("Confirm password");

    expect(screen.getByText("Add a strong password")).toBeInTheDocument();
    expect(
      screen
        .getByText("One letter")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("false");
    expect(screen.queryByText("Passwords match")).not.toBeInTheDocument();

    await user.type(password, "abc");
    expect(
      screen
        .getByText("One letter")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("true");
    expect(
      screen
        .getByText("12–200 characters")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("false");
    expect(
      screen
        .getByText("One number")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("false");
    expect(screen.getByText("Keep going")).toBeInTheDocument();

    await user.type(confirm, "abd");
    expect(screen.getByText("Passwords do not match yet")).toBeInTheDocument();

    await user.clear(confirm);
    await user.type(confirm, "abc");
    expect(screen.getByText("Passwords match")).toBeInTheDocument();
    expect(
      screen
        .getByText("12–200 characters")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("false");

    await user.clear(password);
    await user.type(password, "correct-horse-1");
    expect(screen.getByText("Strong password")).toBeInTheDocument();
    expect(
      screen
        .getByText("12–200 characters")
        .closest("li")
        ?.getAttribute("data-met"),
    ).toBe("true");
  });

  it("keeps separate eye toggles for password and confirmation", async () => {
    const user = userEvent.setup();
    render(<NewPasswordFields />);

    const password = screen.getByLabelText("New password");
    const confirm = screen.getByLabelText("Confirm password");

    await user.click(
      screen.getByRole("button", { name: "Show new password" }),
    );
    expect(password).toHaveAttribute("type", "text");
    expect(confirm).toHaveAttribute("type", "password");

    await user.click(
      screen.getByRole("button", { name: "Show confirm password" }),
    );
    expect(confirm).toHaveAttribute("type", "text");
  });

  it("shows server field errors alongside live guidance", () => {
    render(
      <NewPasswordFields
        errors={{
          password: "Include at least one letter and one number in your password.",
          confirmPassword: "Passwords do not match.",
        }}
      />,
    );

    expect(
      screen.getByText(
        "Include at least one letter and one number in your password.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument();
  });
});
