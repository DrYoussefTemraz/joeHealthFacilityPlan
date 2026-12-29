import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupportRequest: vi.fn(),
}));

vi.mock("@/lib/data", () => ({
  createSupportRequest: mocks.createSupportRequest,
}));

import {
  initialSupportRequestFormState,
  type SupportRequestFormState,
} from "@/lib/support-request";

import { submitSupportRequest } from "./actions";

const pngBytes = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x01];
const jpegBytes = [0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10];
const webpBytes = [
  0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50,
];

function makeFile(
  bytes: number[],
  name: string,
  type: string,
): File {
  return new File([new Uint8Array(bytes)], name, { type });
}

function formData(
  values: Record<string, string>,
  files: File[] = [],
): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  for (const file of files) {
    data.append("attachments", file);
  }
  return data;
}

function submit(
  values: Record<string, string>,
  files: File[] = [],
): Promise<SupportRequestFormState> {
  return submitSupportRequest(
    initialSupportRequestFormState,
    formData(values, files),
  );
}

const validValues = {
  name: "  Dr Ada  ",
  email: "  ada@example.com ",
  facility: "  ",
  plannerArea: "healthcare",
  requestType: "add-service",
  subject: "  Add a new theatre service  ",
  message: "  Please add an operating theatre service to the hospital planner.  ",
};

beforeEach(() => {
  mocks.createSupportRequest.mockReset();
  mocks.createSupportRequest.mockResolvedValue({ id: "request-1" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("submitSupportRequest", () => {
  it("saves a valid trimmed request without attachments", async () => {
    const result = await submit(validValues);

    expect(mocks.createSupportRequest).toHaveBeenCalledWith({
      name: "Dr Ada",
      email: "ada@example.com",
      facility: null,
      plannerArea: "healthcare",
      requestType: "add-service",
      subject: "Add a new theatre service",
      message:
        "Please add an operating theatre service to the hospital planner.",
      attachments: [],
    });
    expect(result).toEqual({
      status: "success",
      message:
        "Thanks — your support request has been received. The admin team will review it and reply by email.",
    } satisfies SupportRequestFormState);
  });

  it("keeps an optional facility and ignores honeypot submissions", async () => {
    await submit({ ...validValues, facility: "  Cairo Clinic " });
    expect(mocks.createSupportRequest).toHaveBeenCalledWith(
      expect.objectContaining({ facility: "Cairo Clinic" }),
    );

    mocks.createSupportRequest.mockClear();
    const honeypot = await submit({
      ...validValues,
      website: "https://spam.example",
    });
    expect(honeypot).toEqual({
      status: "success",
      message: "Thanks — your support request has been received.",
    });
    expect(mocks.createSupportRequest).not.toHaveBeenCalled();
  });

  it("reports every empty required field and invalid options", async () => {
    const result = await submit({});

    expect(mocks.createSupportRequest).not.toHaveBeenCalled();
    expect(result).toEqual({
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        name: "Enter your full name.",
        email: "Enter your email address.",
        plannerArea: "Choose which planner area this is about.",
        requestType: "Choose the type of request.",
        subject: "Add a short subject.",
        message: "Tell us what you need help with.",
      },
    });

    const invalidOptions = await submit({
      ...validValues,
      plannerArea: "retail",
      requestType: "not-a-type",
    });
    expect(invalidOptions.fieldErrors).toEqual({
      plannerArea: "Choose which planner area this is about.",
      requestType: "Choose the type of request.",
    });
  });

  it("validates email format, message length and field limits", async () => {
    const result = await submit({
      name: "x".repeat(121),
      email: "not-an-email",
      facility: "f".repeat(161),
      plannerArea: "hospitality",
      requestType: "other",
      subject: "s".repeat(161),
      message: "short",
    });

    expect(result.fieldErrors).toEqual({
      name: "Keep your name under 120 characters.",
      email: "Enter a valid email address.",
      facility: "Keep the facility name under 160 characters.",
      subject: "Keep the subject under 160 characters.",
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
      "Keep the details under 4000 characters.",
    );
  });

  it("accepts up to two valid PNG/JPEG/WebP screenshots and detects type from magic bytes", async () => {
    const files = [
      makeFile(pngBytes, "C:\\fakepath\\planner shot.png", "image/png"),
      makeFile(jpegBytes, "second.jpg", "image/jpeg"),
    ];

    const result = await submit(validValues, files);

    expect(result.status).toBe("success");
    const payload = mocks.createSupportRequest.mock.calls[0][0];
    expect(payload.attachments).toHaveLength(2);
    expect(payload.attachments[0]).toMatchObject({
      fileName: "planner shot.png",
      mimeType: "image/png",
      sizeBytes: pngBytes.length,
    });
    expect(payload.attachments[1]).toMatchObject({
      fileName: "second.jpg",
      mimeType: "image/jpeg",
      sizeBytes: jpegBytes.length,
    });
    expect(Array.from(payload.attachments[0].data)).toEqual(pngBytes);

    const webp = await submit(validValues, [
      makeFile(webpBytes, "shot.webp", "image/webp"),
    ]);
    expect(webp.status).toBe("success");
    expect(mocks.createSupportRequest.mock.calls[1][0].attachments[0]).toMatchObject({
      fileName: "shot.webp",
      mimeType: "image/webp",
    });
  });

  it("rejects disguised SVG/HTML and non-image content even when labelled PNG", async () => {
    const svg = makeFile(
      Array.from(new TextEncoder().encode("<svg xmlns='http://www.w3.org/2000/svg'/>")),
      "diagram.svg",
      "image/png",
    );
    const svgResult = await submit(validValues, [svg]);
    expect(svgResult.status).toBe("error");
    expect(svgResult.fieldErrors?.attachments).toBe(
      "Screenshots must be PNG, JPEG or WebP images. SVG and HTML files are not accepted.",
    );

    const html = makeFile(
      Array.from(new TextEncoder().encode("<html><script>alert(1)</script></html>")),
      "notes.png",
      "image/png",
    );
    const htmlResult = await submit(validValues, [html]);
    expect(htmlResult.fieldErrors?.attachments).toBe(
      "Screenshots must be PNG, JPEG or WebP images. SVG and HTML files are not accepted.",
    );
    expect(mocks.createSupportRequest).not.toHaveBeenCalled();
  });

  it("rejects too many files, empty files, oversized files and unreadable names", async () => {
    const tooMany = await submit(validValues, [
      makeFile(pngBytes, "one.png", "image/png"),
      makeFile(pngBytes, "two.png", "image/png"),
      makeFile(pngBytes, "three.png", "image/png"),
    ]);
    expect(tooMany.fieldErrors?.attachments).toBe("Attach at most 2 screenshots.");

    const empty = await submit(validValues, [
      makeFile([], "empty.png", "image/png"),
    ]);
    expect(empty.fieldErrors?.attachments).toBe(
      "One of the screenshots is empty. Remove it and try again.",
    );

    const oversizedBytes = new Uint8Array(1_572_865);
    oversizedBytes.set(pngBytes);
    const oversized = await submit(validValues, [
      new File([oversizedBytes], "big.png", { type: "image/png" }),
    ]);
    expect(oversized.fieldErrors?.attachments).toBe(
      "Each screenshot must be 1.5 MB or smaller.",
    );

    const strippedName = await submit(validValues, [
      makeFile(pngBytes, "///.png", "image/png"),
    ]);
    expect(strippedName.status).toBe("success");
    expect(
      mocks.createSupportRequest.mock.calls.at(-1)?.[0].attachments[0].fileName,
    ).toBe("png");

    const fallbackName = await submit(validValues, [
      makeFile(pngBytes, "???", "image/png"),
    ]);
    expect(fallbackName.status).toBe("success");
    expect(
      mocks.createSupportRequest.mock.calls.at(-1)?.[0].attachments[0].fileName,
    ).toBe("screenshot-1");
  });

  it("returns a friendly error when saving fails", async () => {
    mocks.createSupportRequest.mockRejectedValueOnce(new Error("database down"));

    const result = await submit(validValues);

    expect(console.error).toHaveBeenCalledWith(
      "Failed to save support request:",
      expect.any(Error),
    );
    expect(result).toEqual({
      status: "error",
      message:
        "Something went wrong while saving your support request. Please try again.",
    });
  });
});
