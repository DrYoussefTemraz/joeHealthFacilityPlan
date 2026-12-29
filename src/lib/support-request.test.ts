import { describe, expect, it } from "vitest";

import {
  detectImageMimeType,
  supportPlannerAreaOptions,
  supportRequestPlannerAreaLabels,
  supportRequestStatusLabels,
  supportRequestStatusOptions,
  supportRequestTypeLabels,
  supportRequestTypeOptions,
} from "@/lib/support-request";

function bytes(...values: number[]): Uint8Array {
  return new Uint8Array(values);
}

describe("support attachment type detection", () => {
  it("accepts PNG, JPEG and WebP signatures", () => {
    expect(
      detectImageMimeType(
        bytes(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00),
      ),
    ).toBe("image/png");

    expect(detectImageMimeType(bytes(0xff, 0xd8, 0xff, 0xe0, 0x00))).toBe(
      "image/jpeg",
    );

    expect(
      detectImageMimeType(
        bytes(
          0x52,
          0x49,
          0x46,
          0x46,
          0x10,
          0x00,
          0x00,
          0x00,
          0x57,
          0x45,
          0x42,
          0x50,
        ),
      ),
    ).toBe("image/webp");
  });

  it("rejects SVG, HTML, plain text, empty and truncated files", () => {
    const encoder = new TextEncoder();

    expect(detectImageMimeType(encoder.encode("<svg xmlns='x'></svg>"))).toBeNull();
    expect(detectImageMimeType(encoder.encode("<html><body>hi</body></html>"))).toBeNull();
    expect(detectImageMimeType(encoder.encode("not an image"))).toBeNull();
    expect(detectImageMimeType(new Uint8Array())).toBeNull();
    expect(detectImageMimeType(bytes(0x89, 0x50, 0x4e, 0x47))).toBeNull();
    expect(
      detectImageMimeType(
        bytes(0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x41),
      ),
    ).toBeNull();
  });
});

describe("support request option labels", () => {
  it("exposes every option in the label maps", () => {
    for (const option of supportPlannerAreaOptions) {
      expect(supportRequestPlannerAreaLabels[option.value]).toBe(option.label);
    }
    for (const option of supportRequestTypeOptions) {
      expect(supportRequestTypeLabels[option.value]).toBe(option.label);
    }
    for (const option of supportRequestStatusOptions) {
      expect(supportRequestStatusLabels[option.value]).toBe(option.label);
    }
  });
});
