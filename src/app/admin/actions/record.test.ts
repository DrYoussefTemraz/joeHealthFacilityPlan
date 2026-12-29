import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  updateTag: vi.fn(),
  redirect: vi.fn(),
  isAdminDashboardEnabled: vi.fn(),
  canAccessAdminPermission: vi.fn(),
  getAdminEntity: vi.fn(),
}));

vi.mock("next/cache", () => ({ updateTag: mocks.updateTag }));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/admin/guard", () => ({
  isAdminDashboardEnabled: mocks.isAdminDashboardEnabled,
  canAccessAdminPermission: mocks.canAccessAdminPermission,
}));
vi.mock("@/lib/admin/registry", () => ({
  getAdminEntity: mocks.getAdminEntity,
}));

import { AdminInputError } from "@/lib/admin/errors";
import type { AdminEntity, AdminField } from "@/lib/admin/types";

import { deleteRecordAction, saveRecordAction } from "./record";

const fields: AdminField[] = [
  { name: "id", label: "ID", type: "text", required: true },
  { name: "name", label: "Name", type: "text", required: true },
  {
    name: "beds",
    label: "Beds",
    type: "integer",
    healthcareOnly: true,
  },
  {
    name: "vertical",
    label: "Vertical",
    type: "select",
    required: true,
    options: [
      { value: "healthcare", label: "Healthcare" },
      { value: "hospitality", label: "Hospitality" },
    ],
  },
];

function makeEntity(overrides: Partial<AdminEntity> = {}): AdminEntity {
  return {
    key: "rooms",
    label: "Rooms",
    singular: "room",
    group: "Planner catalog",
    idField: "id",
    columns: [],
    loadFields: vi.fn().mockResolvedValue(fields),
    list: vi.fn().mockResolvedValue({ rows: [], total: 0 }),
    get: vi.fn().mockResolvedValue(null),
    create: vi.fn().mockResolvedValue("room-1"),
    update: vi.fn().mockResolvedValue("room-1"),
    remove: vi.fn().mockResolvedValue(["rooms", "planner-catalog-healthcare"]),
    cacheTags: vi.fn((values) => [`rooms:${String(values.id)}`, `plan:${String(values.vertical)}`]),
    allowCreate: true,
    allowEdit: true,
    allowRemove: true,
    ...overrides,
  };
}

function formData(values: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) {
    data.set(key, value);
  }
  return data;
}

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError("prisma failure", {
    code,
    clientVersion: "test",
  });
}

function state() {
  return { status: "idle" as const, message: "" };
}

beforeEach(() => {
  mocks.updateTag.mockReset();
  mocks.redirect.mockReset();
  mocks.redirect.mockImplementation((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  });
  mocks.isAdminDashboardEnabled.mockReset();
  mocks.isAdminDashboardEnabled.mockResolvedValue(true);
  mocks.canAccessAdminPermission.mockReset();
  mocks.canAccessAdminPermission.mockResolvedValue(true);
  mocks.getAdminEntity.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("saveRecordAction", () => {
  const validForm = {
    __entity: "rooms",
    id: "room-1",
    name: "Ward 1",
    beds: "4",
    vertical: "healthcare",
  };

  it("returns an error when the entity is unknown or permission is denied", async () => {
    mocks.getAdminEntity.mockReturnValueOnce(null);
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "Unknown record type.",
    });
    expect(mocks.getAdminEntity).toHaveBeenCalledWith("rooms");

    mocks.getAdminEntity.mockReturnValueOnce(makeEntity());
    mocks.canAccessAdminPermission.mockResolvedValueOnce(false);
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "Admin access is required.",
    });
    expect(mocks.canAccessAdminPermission).toHaveBeenCalledWith(
      "admin.entity.rooms.create",
    );
  });

  it("enforces create and edit permissions", async () => {
    const entity = makeEntity({ allowCreate: false, allowEdit: false });
    mocks.getAdminEntity.mockReturnValue(entity);

    expect(
      await saveRecordAction(state(), formData(validForm)),
    ).toEqual({
      status: "error",
      message: "This record cannot be created here.",
    });
    expect(
      await saveRecordAction(state(), formData({ ...validForm, __id: "room-1" })),
    ).toEqual({
      status: "error",
      message: "This record cannot be edited.",
    });
    expect(entity.create).not.toHaveBeenCalled();
  });

  it("filters vertical fields, merges validation errors and stops before writing", async () => {
    const entity = makeEntity({
      validate: vi.fn((values): Record<string, string> =>
        values.vertical === "healthcare"
          ? { beds: "Cross-field failure." }
          : {},
      ),
    });
    mocks.getAdminEntity.mockReturnValue(entity);

    const result = await saveRecordAction(
      state(),
      formData({
        __entity: "rooms",
        id: "",
        name: "",
        beds: "not-a-number",
        vertical: "healthcare",
      }),
    );

    expect(result).toEqual({
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fieldErrors: {
        id: "ID is required.",
        name: "Name is required.",
        beds: "Cross-field failure.",
      },
    });
    expect(entity.validate).toHaveBeenCalledWith(
      expect.objectContaining({ vertical: "healthcare" }),
    );
    expect(entity.create).not.toHaveBeenCalled();

    // Hospitality hides the healthcare-only `beds` field before parsing.
    await expect(
      saveRecordAction(
        state(),
        formData({
          __entity: "rooms",
          id: "room-2",
          name: "Guest room",
          beds: "not-a-number",
          vertical: "hospitality",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/rooms?saved=created");
    expect(entity.validate).toHaveBeenLastCalledWith({
      id: "room-2",
      name: "Guest room",
      vertical: "hospitality",
    });
    expect(entity.create).toHaveBeenLastCalledWith({
      id: "room-2",
      name: "Guest room",
      vertical: "hospitality",
    });
  });

  it("creates a record, refreshes tags and redirects with created status", async () => {
    const entity = makeEntity();
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      saveRecordAction(state(), formData({ ...validForm, id: "  room-1  " })),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/rooms?saved=created");

    expect(entity.create).toHaveBeenCalledWith({
      id: "room-1",
      name: "Ward 1",
      beds: 4,
      vertical: "healthcare",
    });
    expect(entity.cacheTags).toHaveBeenCalledWith({
      id: "room-1",
      name: "Ward 1",
      beds: 4,
      vertical: "healthcare",
    });
    expect(mocks.updateTag).toHaveBeenCalledWith("rooms:room-1");
    expect(mocks.updateTag).toHaveBeenCalledWith("plan:healthcare");
  });

  it("updates a record and merges current and new cache tags", async () => {
    const entity = makeEntity({
      get: vi.fn().mockResolvedValue({ id: "room-1", vertical: "hospitality" }),
      cacheTags: vi
        .fn()
        .mockReturnValueOnce(["old-tag"])
        .mockReturnValueOnce(["new-tag"]),
    });
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      saveRecordAction(
        state(),
        formData({ ...validForm, __id: "room-1", vertical: "hospitality" }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/rooms?saved=updated");

    expect(entity.update).toHaveBeenCalledWith(
      "room-1",
      expect.objectContaining({ id: "room-1", vertical: "hospitality" }),
    );
    expect(mocks.updateTag).toHaveBeenCalledWith("old-tag");
    expect(mocks.updateTag).toHaveBeenCalledWith("new-tag");
  });

  it("still clears the client cache when an uncached entity has no tags", async () => {
    const entity = makeEntity({ key: "support-requests", cacheTags: vi.fn(() => []) });
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      saveRecordAction(state(), formData({ ...validForm, __entity: "support-requests" })),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/support-requests?saved=created");

    expect(mocks.updateTag).toHaveBeenCalledTimes(1);
    expect(mocks.updateTag).toHaveBeenCalledWith("admin-support-requests");
  });

  it("does not call cacheTags for a missing current record on edit", async () => {
    const entity = makeEntity({ get: vi.fn().mockResolvedValue(null) });
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      saveRecordAction(
        state(),
        formData({ ...validForm, __id: "missing" }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/rooms?saved=updated");
    expect(entity.cacheTags).toHaveBeenCalledTimes(1);
  });

  it("maps AdminInputError and Prisma errors to form errors", async () => {
    const entity = makeEntity();
    mocks.getAdminEntity.mockReturnValue(entity);

    vi.mocked(entity.create!).mockRejectedValueOnce(
      new AdminInputError("Rooms need at least one bed.", "beds"),
    );
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "Rooms need at least one bed.",
      fieldErrors: { beds: "Rooms need at least one bed." },
    });

    vi.mocked(entity.create!).mockRejectedValueOnce(new AdminInputError("Plan is locked."));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "Plan is locked.",
      fieldErrors: undefined,
    });

    vi.mocked(entity.create!).mockRejectedValueOnce(prismaError("P2002"));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "A record with that identifier already exists.",
      fieldErrors: { id: "Choose a different identifier." },
    });

    vi.mocked(entity.create!).mockRejectedValueOnce(prismaError("P2003"));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message:
        "A linked record does not exist. Check the selected relation and try again.",
    });

    vi.mocked(entity.create!).mockRejectedValueOnce(prismaError("P2025"));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "This room no longer exists. It may have been deleted.",
    });

    vi.mocked(entity.create!).mockRejectedValueOnce(prismaError("P2000"));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "One of the values is too long for the database.",
    });
  });

  it("handles unknown Prisma errors and unexpected failures", async () => {
    const entity = makeEntity();
    mocks.getAdminEntity.mockReturnValue(entity);
    vi.mocked(entity.create!).mockRejectedValueOnce(prismaError("P9999"));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "Something went wrong while saving. Please try again.",
    });
    expect(console.error).toHaveBeenCalledTimes(1);
    expect(mocks.updateTag).not.toHaveBeenCalled();

    vi.mocked(entity.create!).mockRejectedValueOnce(new Error("network"));
    expect(await saveRecordAction(state(), formData(validForm))).toEqual({
      status: "error",
      message: "Something went wrong while saving. Please try again.",
    });
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });
});

describe("deleteRecordAction", () => {
  it("redirects to admin when the entity is unknown", async () => {
    mocks.getAdminEntity.mockReturnValueOnce(null);
    await expect(
      deleteRecordAction(formData({ __entity: "nope", __id: "1" })),
    ).rejects.toThrow("NEXT_REDIRECT:/admin");
  });

  it("redirects with an error when disabled, not removable or missing a remover", async () => {
    const entity = makeEntity();
    mocks.getAdminEntity.mockReturnValue(entity);

    mocks.canAccessAdminPermission.mockResolvedValueOnce(false);
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/rooms?error=${encodeURIComponent(
        "This record cannot be deleted here.",
      )}`,
    );

    entity.allowRemove = false;
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(/cannot%20be%20deleted%20here/);

    entity.allowRemove = true;
    entity.remove = undefined;
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(/cannot%20be%20deleted%20here/);
  });

  it("requires the delete password when the entity asks for it", async () => {
    const entity = makeEntity({ removeRequiresPassword: true });
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/rooms?error=${encodeURIComponent(
        "Incorrect delete password. Nothing was deleted.",
      )}`,
    );
    expect(entity.remove).not.toHaveBeenCalled();

    await expect(
      deleteRecordAction(
        formData({
          __entity: "rooms",
          __id: "1",
          __password: "Joesam",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/rooms?deleted=1");
    expect(entity.remove).toHaveBeenCalledWith("1");
  });

  it("removes a record, refreshes tags and redirects to the deleted state", async () => {
    const entity = makeEntity();
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "room-1" })),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/rooms?deleted=1");

    expect(entity.remove).toHaveBeenCalledWith("room-1");
    expect(mocks.updateTag).toHaveBeenCalledWith("rooms");
    expect(mocks.updateTag).toHaveBeenCalledWith("planner-catalog-healthcare");
  });

  it("clears the client cache when deleting an uncached entity with no tags", async () => {
    const entity = makeEntity({
      key: "support-requests",
      remove: vi.fn().mockResolvedValue([]),
    });
    mocks.getAdminEntity.mockReturnValue(entity);

    await expect(
      deleteRecordAction(
        formData({ __entity: "support-requests", __id: "request-1" }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/support-requests?deleted=1");

    expect(mocks.updateTag).toHaveBeenCalledTimes(1);
    expect(mocks.updateTag).toHaveBeenCalledWith("admin-support-requests");
  });

  it("maps Prisma delete failures and unexpected errors", async () => {
    const entity = makeEntity();
    mocks.getAdminEntity.mockReturnValue(entity);

    vi.mocked(entity.remove!).mockRejectedValueOnce(prismaError("P2003"));
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/rooms?error=${encodeURIComponent(
        "This record is still referenced by other data and cannot be deleted.",
      )}`,
    );

    vi.mocked(entity.remove!).mockRejectedValueOnce(prismaError("P2025"));
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/rooms?error=${encodeURIComponent(
        "This record no longer exists.",
      )}`,
    );

    vi.mocked(entity.remove!).mockRejectedValueOnce(prismaError("P9999"));
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/rooms?error=${encodeURIComponent(
        "Something went wrong while deleting this record.",
      )}`,
    );
    expect(console.error).toHaveBeenCalled();

    vi.mocked(entity.remove!).mockRejectedValueOnce(new Error("timeout"));
    await expect(
      deleteRecordAction(formData({ __entity: "rooms", __id: "1" })),
    ).rejects.toThrow(/Something%20went%20wrong%20while%20deleting%20this%20record/);
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });
});
