import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { submitSupportRequest } from "@/app/support/actions";

vi.mock("@/app/support/actions", () => ({
  submitSupportRequest: vi.fn(),
}));

import { SupportForm } from "@/components/support-form";

function makeFile(
  bytes: number[],
  name: string,
  type: string,
): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

function chooseFile(label: string, file: File) {
  const input = screen.getByLabelText(label) as HTMLInputElement;
  fireEvent.change(input, { target: { files: [file] } });
  return input;
}

describe("SupportForm", () => {
  it("renders the request fields, privacy warning and two optional screenshot slots", () => {
    render(<SupportForm />);

    expect(screen.getByLabelText(/Full name/)).toBeInTheDocument();
    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Facility or organisation/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Planner area/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Request type/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Subject/)).toBeInTheDocument();
    expect(screen.getByLabelText(/Details/)).toBeInTheDocument();
    expect(screen.getByLabelText("Screenshot 1")).toHaveAttribute(
      "type",
      "file",
    );
    expect(screen.getByLabelText("Screenshot 2")).toHaveAttribute(
      "accept",
      "image/png,image/jpeg,image/webp",
    );
    expect(
      screen.getByText("Keep patient and confidential data out of requests"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Send support request" }),
    ).toBeInTheDocument();
  });

  it("shows a selected screenshot preview and lets the user remove it", () => {
    render(<SupportForm />);

    const input = chooseFile(
      "Screenshot 1",
      makeFile(pngBytes, "planner.png", "image/png"),
    );

    expect(screen.getByText(/planner\.png/)).toBeInTheDocument();
    const remove = screen.getByRole("button", {
      name: "Remove screenshot 1: planner.png",
    });
    fireEvent.click(remove);

    expect(screen.queryByText(/planner\.png/)).not.toBeInTheDocument();
    expect(input.value).toBe("");
  });

  it("rejects unsupported image types, empty files and oversized screenshots", () => {
    render(<SupportForm />);

    chooseFile("Screenshot 1", makeFile(pngBytes, "vector.svg", "image/svg+xml"));
    expect(
      screen.getByText("Attach PNG, JPEG or WebP images only."),
    ).toBeInTheDocument();

    chooseFile("Screenshot 1", makeFile([], "empty.png", "image/png"));
    expect(
      screen.getByText("This file is empty. Choose another screenshot."),
    ).toBeInTheDocument();

    const oversized = new Uint8Array(1_572_865);
    chooseFile(
      "Screenshot 1",
      new File([oversized], "large.png", { type: "image/png" }),
    );
    expect(
      screen.getByText("Each screenshot must be 1.5 MB or smaller."),
    ).toBeInTheDocument();
    expect(screen.queryByText(/large\.png/)).not.toBeInTheDocument();
  });

  it("allows a different valid file in each screenshot slot", () => {
    render(<SupportForm />);

    chooseFile("Screenshot 1", makeFile(pngBytes, "one.png", "image/png"));
    chooseFile("Screenshot 2", makeFile(pngBytes, "two.png", "image/png"));

    expect(screen.getByText(/one\.png/)).toBeInTheDocument();
    expect(screen.getByText(/two\.png/)).toBeInTheDocument();
  });

  it("keeps entered values and selected screenshots after a validation error", async () => {
    const action = vi.mocked(submitSupportRequest);
    action.mockResolvedValueOnce({
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        message: "Tell us what you need help with.",
      },
    });

    render(<SupportForm />);

    const name = screen.getByLabelText(/Full name/) as HTMLInputElement;
    const email = screen.getByLabelText(/^Email/) as HTMLInputElement;
    const plannerArea = screen.getByLabelText(/Planner area/) as HTMLSelectElement;
    const requestType = screen.getByLabelText(/Request type/) as HTMLSelectElement;
    const subject = screen.getByLabelText(/Subject/) as HTMLInputElement;
    const fileInput = chooseFile(
      "Screenshot 1",
      makeFile(pngBytes, "planner.png", "image/png"),
    );

    fireEvent.change(name, { target: { value: "Dr Ada" } });
    fireEvent.change(email, { target: { value: "ada@example.com" } });
    fireEvent.change(plannerArea, { target: { value: "healthcare" } });
    fireEvent.change(requestType, { target: { value: "add-service" } });
    fireEvent.change(subject, { target: { value: "Add a service" } });

    fireEvent.submit(name.closest("form") as HTMLFormElement);

    expect(
      await screen.findByText("Please check the highlighted fields and try again."),
    ).toBeInTheDocument();

    expect(name).toHaveValue("Dr Ada");
    expect(email).toHaveValue("ada@example.com");
    expect(plannerArea).toHaveValue("healthcare");
    expect(requestType).toHaveValue("add-service");
    expect(subject).toHaveValue("Add a service");
    expect(screen.getByText(/planner\.png/)).toBeInTheDocument();
    expect(fileInput.files?.[0]?.name).toBe("planner.png");

    expect(action).toHaveBeenCalledTimes(1);
    const submitted = action.mock.calls[0][1] as FormData;
    expect(submitted.get("name")).toBe("Dr Ada");
    expect(submitted.get("subject")).toBe("Add a service");
    const submittedFiles = (submitted.getAll("attachments") as File[]).filter(
      (file) => file.name !== "" || file.size > 0,
    );
    expect(submittedFiles.map((file) => file.name)).toEqual(["planner.png"]);
  });
});
