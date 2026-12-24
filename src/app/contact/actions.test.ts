import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createReviewRequest: vi.fn(),
}));

vi.mock("@/lib/data", () => ({
  createReviewRequest: mocks.createReviewRequest,
}));

import {
  initialReviewRequestFormState,
  type ReviewRequestFormState,
} from "@/lib/review-request";

import { submitReviewRequest } from "./actions";

function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

function submit(values: Record<string, string>) {
  return submitReviewRequest(initialReviewRequestFormState, formData(values));
}

const validValues = {
  name: "  Dr Ada  ",
  email: "  ada@example.com ",
  facility: "  ",
  topic: "expansion",
  message: "  We need a new outpatient wing.  ",
};

beforeEach(() => {
  mocks.createReviewRequest.mockReset();
  mocks.createReviewRequest.mockResolvedValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("submitReviewRequest", () => {
  it("saves a valid trimmed request and returns success", async () => {
    const result = await submit(validValues);

    expect(mocks.createReviewRequest).toHaveBeenCalledWith({
      name: "Dr Ada",
      email: "ada@example.com",
      facility: null,
      topic: "expansion",
      message: "We need a new outpatient wing.",
    });
    expect(result).toEqual({
      status: "success",
      message:
        "Thanks — your request has been received. The planning office will be in touch.",
    } satisfies ReviewRequestFormState);
  });

  it("keeps an optional facility name and ignores honeypot submissions", async () => {
    await submit({ ...validValues, facility: "  Cairo Clinic " });
    expect(mocks.createReviewRequest).toHaveBeenCalledWith(
      expect.objectContaining({ facility: "Cairo Clinic" }),
    );

    mocks.createReviewRequest.mockClear();
    const honeypot = await submit({
      ...validValues,
      website: "https://spam.example",
    });
    expect(honeypot).toEqual({
      status: "success",
      message: "Thanks — your request has been received.",
    });
    expect(mocks.createReviewRequest).not.toHaveBeenCalled();
  });

  it("reports every empty required field and an invalid topic", async () => {
    const result = await submit({ topic: "not-a-topic", website: "" });

    expect(mocks.createReviewRequest).not.toHaveBeenCalled();
    expect(result.status).toBe("error");
    expect(result.message).toBe(
      "Please check the highlighted fields and try again.",
    );
    expect(result.fieldErrors).toEqual({
      name: "Enter your full name.",
      email: "Enter your email address.",
      topic: "Choose what this request is about.",
      message: "Tell us what you need help with.",
    });
  });

  it("validates email format, message length and field limits", async () => {
    const result = await submit({
      name: "x".repeat(121),
      email: "not-an-email",
      facility: "f".repeat(161),
      topic: "other",
      message: "short",
    });
    expect(result.fieldErrors).toEqual({
      name: "Keep your name under 120 characters.",
      email: "Enter a valid email address.",
      facility: "Keep the facility name under 160 characters.",
      message: "Add at least 10 characters of detail.",
    });

    const longEmail = await submit({
      ...validValues,
      email: `${"a".repeat(250)}@example.com`,
    });
    expect(longEmail.fieldErrors?.email).toBe(
      "Keep your email under 254 characters.",
    );

    const longMessage = await submit({
      ...validValues,
      message: "m".repeat(4001),
    });
    expect(longMessage.fieldErrors?.message).toBe(
      "Keep your message under 4000 characters.",
    );
  });

  it("returns a friendly error when saving fails", async () => {
    mocks.createReviewRequest.mockRejectedValueOnce(new Error("database down"));

    const result = await submit(validValues);

    expect(console.error).toHaveBeenCalledWith(
      "Failed to save review request:",
      expect.any(Error),
    );
    expect(result).toEqual({
      status: "error",
      message:
        "Something went wrong while saving your request. Please try again.",
    });
  });
});
