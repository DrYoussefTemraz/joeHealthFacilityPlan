import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
  viewerCan: vi.fn(),
  getSupportAttachmentById: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  getViewer: mocks.getViewer,
}));
vi.mock("@/lib/auth/roles", () => ({
  viewerCan: mocks.viewerCan,
}));
vi.mock("@/lib/data", () => ({
  getSupportAttachmentById: mocks.getSupportAttachmentById,
}));

import { GET } from "./route";

const pngBytes = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01,
]);

function requestAttachment(id = "attachment-1") {
  return GET(new Request(`http://localhost/api/support-attachments/${id}`), {
    params: Promise.resolve({ id }),
  });
}

beforeEach(() => {
  mocks.getViewer.mockReset();
  mocks.viewerCan.mockReset();
  mocks.getSupportAttachmentById.mockReset();
});

describe("GET /api/support-attachments/[id]", () => {
  it("denies guests, inactive accounts and viewers without admin permission", async () => {
    mocks.getViewer.mockResolvedValueOnce(null);
    expect((await requestAttachment()).status).toBe(404);

    mocks.getViewer.mockResolvedValueOnce({ status: "pending" });
    expect((await requestAttachment()).status).toBe(404);

    mocks.getViewer.mockResolvedValueOnce({ status: "active" });
    mocks.viewerCan.mockReturnValueOnce(false);
    const denied = await requestAttachment();
    expect(denied.status).toBe(404);
    expect(denied.headers.get("cache-control")).toBe(
      "private, no-store, max-age=0",
    );
    expect(denied.headers.get("x-content-type-options")).toBe("nosniff");
    expect(mocks.getSupportAttachmentById).not.toHaveBeenCalled();
  });

  it("returns 404 for a missing attachment without leaking details", async () => {
    mocks.getViewer.mockResolvedValue({ status: "active" });
    mocks.viewerCan.mockReturnValue(true);
    mocks.getSupportAttachmentById.mockResolvedValue(null);

    const response = await requestAttachment("missing");
    expect(response.status).toBe(404);
    expect(response.headers.get("cache-control")).toBe(
      "private, no-store, max-age=0",
    );
  });

  it("serves the bytes with private no-store and safe image headers for admins", async () => {
    mocks.getViewer.mockResolvedValue({ status: "active" });
    mocks.viewerCan.mockReturnValue(true);
    mocks.getSupportAttachmentById.mockResolvedValue({
      fileName: 'planner "shot"\n.png',
      mimeType: "image/png",
      sizeBytes: pngBytes.byteLength,
      data: pngBytes,
    });

    const response = await requestAttachment();

    expect(mocks.viewerCan).toHaveBeenCalledWith(
      { status: "active" },
      "admin.entity.support-requests.read",
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect(response.headers.get("content-length")).toBe(
      String(pngBytes.byteLength),
    );
    expect(response.headers.get("content-disposition")).toBe(
      'inline; filename="planner _shot_.png"',
    );
    expect(response.headers.get("cache-control")).toBe(
      "private, no-store, max-age=0",
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe(
      "default-src 'none'; sandbox",
    );
    expect(response.headers.get("cross-origin-resource-policy")).toBe(
      "same-origin",
    );
    expect(new Uint8Array(await response.arrayBuffer())).toEqual(pngBytes);
  });
});
