import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  plan: {
    findUnique: vi.fn(),
    updateMany: vi.fn(),
    create: vi.fn(),
    delete: vi.fn(),
  },
  cookieStore: {
    get: vi.fn(),
    set: vi.fn(),
  },
  cookies: vi.fn(),
  getPlannerCatalog: vi.fn(),
}));

vi.mock("@/lib/db", () => ({
  prisma: { plannerPlan: mocks.plan },
}));
vi.mock("@/lib/data", () => ({
  getPlannerCatalog: mocks.getPlannerCatalog,
}));
vi.mock("next/headers", () => ({
  cookies: mocks.cookies,
}));

import {
  deleteAdminPlan,
  saveAdminPlan,
  saveOwnedPlan,
  updateAdminPlanMeta,
} from "@/lib/planner-plan-service";
import { hashPlanToken } from "@/lib/planner-plans";

import {
  makeBuildingPlan,
  makeRoom,
} from "../../tests/factories/planner";
import { makeStaffingCatalog } from "../../tests/fixtures/catalog";

function makeRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "plan-1",
    vertical: "healthcare",
    name: "Saved plan",
    status: "draft",
    ownerName: null,
    ownerEmail: null,
    data: makeBuildingPlan(),
    summary: null,
    revision: 1,
    lastEditedBy: "planner",
    editTokenHash: null,
    adminNotes: null,
    completedAt: null,
    createdAt: new Date("2026-01-02T03:04:05.000Z"),
    updatedAt: new Date("2026-01-03T04:05:06.000Z"),
    ...overrides,
  };
}

function rowFromCreate(data: Record<string, unknown>) {
  return makeRow({
    ...data,
    id: "created-plan",
    revision: 1,
    createdAt: new Date("2026-03-01T00:00:00.000Z"),
    updatedAt: new Date("2026-03-01T00:00:00.000Z"),
  });
}

const catalog = makeStaffingCatalog();
const validBuilding = makeBuildingPlan({
  name: "  Clinic plan  ",
  rooms: [makeRoom({ id: "room-1" })],
});

beforeEach(() => {
  mocks.plan.findUnique.mockReset();
  mocks.plan.updateMany.mockReset();
  mocks.plan.create.mockReset();
  mocks.plan.delete.mockReset();
  mocks.cookieStore.get.mockReset();
  mocks.cookieStore.set.mockReset();
  mocks.cookies.mockReset();
  mocks.cookies.mockResolvedValue(mocks.cookieStore);
  mocks.getPlannerCatalog.mockReset();
  mocks.getPlannerCatalog.mockResolvedValue(catalog);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("saveOwnedPlan validation", () => {
  it("rejects unknown verticals, invalid plans and summary failures", async () => {
    expect(
      await saveOwnedPlan({ vertical: "clinics" as never, building: validBuilding }),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "Unknown planner type.",
    });

    expect(
      await saveOwnedPlan({ vertical: "healthcare", building: { broken: true } }),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "The plan data is not a valid building plan.",
    });

    mocks.getPlannerCatalog.mockRejectedValueOnce(new Error("catalog down"));
    expect(
      await saveOwnedPlan({ vertical: "healthcare", building: validBuilding }),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "The plan could not be calculated. Please try again.",
    });
    expect(console.error).toHaveBeenCalled();
  });
});

describe("saveOwnedPlan create and update", () => {
  it("creates a draft plan and sets a new browser token when none exists", async () => {
    mocks.cookieStore.get.mockReturnValue(undefined);
    mocks.plan.create.mockImplementation(async ({ data }) => rowFromCreate(data));

    const result = await saveOwnedPlan({
      vertical: "healthcare",
      building: validBuilding,
      ownerName: "  Dr Ada  ",
      ownerEmail: " ada@example.com ",
    });

    expect(result.ok).toBe(true);
    expect(mocks.cookieStore.set).toHaveBeenCalledTimes(1);
    const cookieCall = mocks.cookieStore.set.mock.calls[0];
    const token = cookieCall[1] as string;
    expect(cookieCall[0]).toBe("jhp_planner_token");
    expect(mocks.plan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        vertical: "healthcare",
        name: "Clinic plan",
        status: "draft",
        ownerName: "Dr Ada",
        ownerEmail: "ada@example.com",
        revision: 1,
        lastEditedBy: "planner",
        editTokenHash: hashPlanToken(token),
        completedAt: null,
      }),
    });
    const createData = mocks.plan.create.mock.calls[0][0].data;
    expect(createData.data).toEqual({ ...validBuilding, name: "Clinic plan" });
    expect(createData.summary).toMatchObject({
      roomCount: 1,
      floorCount: 1,
    });
  });

  it("marks a newly created plan completed and reuses an existing browser token", async () => {
    const token = "existing-token-for-test-12345";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    mocks.plan.create.mockImplementation(async ({ data }) => rowFromCreate(data));

    const result = await saveOwnedPlan(
      {
        vertical: "hospitality",
        building: validBuilding,
        ownerName: null,
        ownerEmail: "",
      },
      { complete: true },
    );

    expect(result.ok).toBe(true);
    expect(mocks.cookieStore.set).not.toHaveBeenCalled();
    expect(mocks.plan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        vertical: "hospitality",
        status: "completed",
        ownerName: null,
        ownerEmail: null,
        editTokenHash: hashPlanToken(token),
        completedAt: expect.any(Date),
      }),
    });
  });

  it("updates an owned plan and reloads it after a successful write", async () => {
    const token = "owner-token-for-test-123456";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    const existing = makeRow({
      id: "plan-1",
      revision: 2,
      editTokenHash: hashPlanToken(token),
      ownerName: "Old owner",
    });
    const updated = makeRow({
      id: "plan-1",
      name: "Clinic plan",
      revision: 3,
      editTokenHash: hashPlanToken(token),
      ownerName: "New owner",
      completedAt: new Date("2026-03-02T00:00:00.000Z"),
      status: "completed",
    });
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(updated);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });

    const result = await saveOwnedPlan(
      {
        planId: "plan-1",
        expectedRevision: 2,
        vertical: "healthcare",
        building: validBuilding,
        ownerName: "  New owner ",
      },
      { complete: true },
    );

    expect(result).toMatchObject({
      ok: true,
      plan: {
        id: "plan-1",
        revision: 3,
        name: "Clinic plan",
        status: "completed",
        ownerName: "New owner",
      },
    });
    expect(mocks.plan.updateMany).toHaveBeenCalledWith({
      where: {
        id: "plan-1",
        editTokenHash: hashPlanToken(token),
        revision: 2,
      },
      data: expect.objectContaining({
        name: "Clinic plan",
        revision: { increment: 1 },
        lastEditedBy: "planner",
        status: "completed",
        completedAt: expect.any(Date),
        ownerName: "New owner",
      }),
    });
    expect(mocks.plan.updateMany.mock.calls[0][0].data).not.toHaveProperty(
      "ownerEmail",
    );
  });

  it("rejects updates without a token, with the wrong token, vertical or missing row", async () => {
    const base = {
      planId: "plan-1",
      expectedRevision: 1,
      vertical: "healthcare" as const,
      building: validBuilding,
    };

    mocks.cookieStore.get.mockReturnValue(undefined);
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "Save this plan from the browser that created it.",
    });

    const token = "owner-token-for-test-123456";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    mocks.plan.findUnique.mockResolvedValue(null);
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan is no longer available in this browser.",
    });

    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ editTokenHash: hashPlanToken("different-token-value") }),
    );
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan is no longer available in this browser.",
    });

    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ editTokenHash: hashPlanToken(token), vertical: "hospitality" }),
    );
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan is no longer available in this browser.",
    });
    expect(mocks.plan.updateMany).not.toHaveBeenCalled();
  });

  it("returns conflict details when expected revision is missing or stale", async () => {
    const token = "owner-token-for-test-123456";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    mocks.plan.findUnique.mockResolvedValue(
      makeRow({
        revision: 4,
        editTokenHash: hashPlanToken(token),
        data: makeBuildingPlan({ name: "Latest saved" }),
      }),
    );

    const result = await saveOwnedPlan({
      planId: "plan-1",
      expectedRevision: 3,
      vertical: "healthcare",
      building: validBuilding,
    });

    expect(result).toMatchObject({
      ok: false,
      reason: "conflict",
      message:
        "This plan was updated by an administrator or another tab. Load the latest version or save your work as a copy.",
      latest: { revision: 4, building: { name: "Latest saved" } },
    });
    expect(mocks.plan.updateMany).not.toHaveBeenCalled();

    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ editTokenHash: hashPlanToken(token), data: { broken: true } }),
    );
    expect(
      await saveOwnedPlan({
        planId: "plan-1",
        vertical: "healthcare",
        building: validBuilding,
      }),
    ).toEqual({
      ok: false,
      reason: "error",
      message:
        "The saved plan could not be read. Please contact the planning office.",
    });
  });

  it("handles concurrent write conflicts and failed reloads", async () => {
    const token = "owner-token-for-test-123456";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    const existing = makeRow({
      id: "plan-1",
      revision: 2,
      editTokenHash: hashPlanToken(token),
    });
    mocks.plan.findUnique.mockResolvedValueOnce(existing);
    mocks.plan.updateMany.mockResolvedValue({ count: 0 });
    mocks.plan.findUnique.mockResolvedValueOnce(
      makeRow({ revision: 3, editTokenHash: hashPlanToken(token) }),
    );

    const conflict = await saveOwnedPlan({
      planId: "plan-1",
      expectedRevision: 2,
      vertical: "healthcare",
      building: validBuilding,
    });
    expect(conflict).toMatchObject({
      ok: false,
      reason: "conflict",
      latest: { revision: 3 },
    });

    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null);
    const vanished = await saveOwnedPlan({
      planId: "plan-1",
      expectedRevision: 2,
      vertical: "healthcare",
      building: validBuilding,
    });
    expect(vanished).toEqual({
      ok: false,
      reason: "error",
      message: "This plan no longer exists.",
    });

    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });
    const notReloaded = await saveOwnedPlan({
      planId: "plan-1",
      expectedRevision: 2,
      vertical: "healthcare",
      building: validBuilding,
    });
    expect(notReloaded).toEqual({
      ok: false,
      reason: "error",
      message: "This plan could not be reloaded after saving.",
    });
  });

  it("forks an owned plan into a new token and preserves or overrides owner fields", async () => {
    const token = "owner-token-for-test-123456";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    const source = makeRow({
      id: "plan-1",
      editTokenHash: hashPlanToken(token),
      ownerName: "Original owner",
      ownerEmail: "owner@example.com",
    });
    mocks.plan.findUnique.mockResolvedValue(source);
    mocks.plan.create.mockImplementation(async ({ data }) => rowFromCreate(data));

    const result = await saveOwnedPlan({
      planId: "plan-1",
      vertical: "healthcare",
      building: validBuilding,
      fork: true,
    });

    expect(result.ok).toBe(true);
    expect(mocks.cookieStore.set).toHaveBeenCalledTimes(1);
    const newToken = mocks.cookieStore.set.mock.calls[0][1] as string;
    expect(newToken).not.toBe(token);
    expect(mocks.plan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ownerName: "Original owner",
        ownerEmail: "owner@example.com",
        editTokenHash: hashPlanToken(newToken),
        revision: 1,
        lastEditedBy: "planner",
      }),
    });

    mocks.plan.create.mockClear();
    mocks.cookieStore.set.mockClear();
    mocks.cookieStore.get.mockReturnValue({ value: token });
    mocks.plan.findUnique.mockResolvedValue(source);
    mocks.plan.create.mockImplementation(async ({ data }) => rowFromCreate(data));
    await saveOwnedPlan({
      planId: "plan-1",
      vertical: "healthcare",
      building: validBuilding,
      fork: true,
      ownerName: "  Override  ",
      ownerEmail: "  new@example.com ",
    });
    expect(mocks.plan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ownerName: "Override",
        ownerEmail: "new@example.com",
      }),
    });
  });

  it("rejects invalid fork sources", async () => {
    const base = {
      planId: "plan-1",
      vertical: "healthcare" as const,
      building: validBuilding,
      fork: true,
    };
    mocks.cookieStore.get.mockReturnValue(undefined);
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "Save this plan from the browser that created it.",
    });

    const token = "owner-token-for-test-123456";
    mocks.cookieStore.get.mockReturnValue({ value: token });
    mocks.plan.findUnique.mockResolvedValue(null);
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "The original plan is no longer available in this browser.",
    });

    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ editTokenHash: hashPlanToken("other-token-value-here") }),
    );
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "The original plan is no longer available in this browser.",
    });

    mocks.plan.findUnique.mockResolvedValue(
      makeRow({
        editTokenHash: hashPlanToken(token),
        vertical: "hospitality",
      }),
    );
    expect(await saveOwnedPlan(base)).toEqual({
      ok: false,
      reason: "error",
      message: "The original plan is no longer available in this browser.",
    });
    expect(mocks.plan.create).not.toHaveBeenCalled();
  });

  it("returns a generic error when a database write throws", async () => {
    mocks.cookieStore.get.mockReturnValue(undefined);
    mocks.plan.create.mockRejectedValue(new Error("connection lost"));

    expect(
      await saveOwnedPlan({ vertical: "healthcare", building: validBuilding }),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "The plan could not be saved. Please try again.",
    });
  });

  it("scopes signed-in owner saves to ownerUserId without browser cookies", async () => {
    mocks.plan.create.mockImplementation(async ({ data }) => rowFromCreate(data));

    const created = await saveOwnedPlan(
      {
        vertical: "healthcare",
        building: validBuilding,
        ownerName: "Signed in",
      },
      { ownerUserId: "user-1" },
    );
    expect(created.ok).toBe(true);
    expect(mocks.cookieStore.get).not.toHaveBeenCalled();
    expect(mocks.cookieStore.set).not.toHaveBeenCalled();
    expect(mocks.plan.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        ownerUserId: "user-1",
        editTokenHash: null,
        ownerName: "Signed in",
      }),
    });

    mocks.plan.create.mockClear();
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });
    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ ownerUserId: "user-1", revision: 2 }),
    );
    const updated = await saveOwnedPlan(
      {
        planId: "plan-1",
        expectedRevision: 2,
        vertical: "healthcare",
        building: validBuilding,
      },
      { ownerUserId: "user-1" },
    );
    expect(updated.ok).toBe(true);
    expect(mocks.plan.updateMany).toHaveBeenCalledWith({
      where: {
        id: "plan-1",
        ownerUserId: "user-1",
        revision: 2,
      },
      data: expect.objectContaining({
        name: "Clinic plan",
        revision: { increment: 1 },
      }),
    });

    mocks.plan.updateMany.mockClear();
    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ ownerUserId: "someone-else", revision: 2 }),
    );
    expect(
      await saveOwnedPlan(
        {
          planId: "plan-1",
          expectedRevision: 2,
          vertical: "healthcare",
          building: validBuilding,
        },
        { ownerUserId: "user-1" },
      ),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "This plan is not available in your account.",
    });
    expect(mocks.plan.updateMany).not.toHaveBeenCalled();
  });
});

describe("saveAdminPlan", () => {
  const validInput = { id: "plan-1", building: validBuilding };

  it("validates the incoming building and existing record", async () => {
    expect(await saveAdminPlan({ id: "plan-1", building: {} })).toEqual({
      ok: false,
      reason: "error",
      message: "The plan data is not a valid building plan.",
    });

    mocks.plan.findUnique.mockResolvedValue(null);
    expect(await saveAdminPlan(validInput)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan no longer exists. It may have been deleted.",
    });

    mocks.plan.findUnique.mockResolvedValue(makeRow({ vertical: "clinics" }));
    expect(await saveAdminPlan(validInput)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan has an unknown planner type.",
    });
  });

  it("returns a conflict when the expected revision is stale", async () => {
    mocks.plan.findUnique.mockResolvedValue(
      makeRow({ revision: 5, data: makeBuildingPlan({ name: "Current" }) }),
    );
    const result = await saveAdminPlan({
      ...validInput,
      expectedRevision: 4,
    });
    expect(result).toMatchObject({
      ok: false,
      reason: "conflict",
      message:
        "This plan was updated since the admin editor loaded it. Reload the plan before saving.",
      latest: { revision: 5, building: { name: "Current" } },
    });
    expect(mocks.plan.updateMany).not.toHaveBeenCalled();
  });

  it("saves an admin edit using the plan's vertical catalog", async () => {
    const existing = makeRow({
      id: "plan-1",
      vertical: "hospitality",
      revision: 5,
    });
    const updated = makeRow({
      id: "plan-1",
      vertical: "hospitality",
      name: "Clinic plan",
      revision: 6,
      lastEditedBy: "admin",
    });
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(updated);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });

    const result = await saveAdminPlan({ ...validInput, expectedRevision: 5 });
    expect(result).toMatchObject({
      ok: true,
      plan: { id: "plan-1", revision: 6, lastEditedBy: "admin" },
    });
    expect(mocks.getPlannerCatalog).toHaveBeenCalledWith("hospitality");
    expect(mocks.plan.updateMany).toHaveBeenCalledWith({
      where: { id: "plan-1", revision: 5 },
      data: expect.objectContaining({
        name: "Clinic plan",
        revision: { increment: 1 },
        lastEditedBy: "admin",
      }),
    });
  });

  it("handles concurrent admin edits and reload failures", async () => {
    const existing = makeRow({ revision: 2 });
    mocks.plan.findUnique.mockResolvedValueOnce(existing);
    mocks.plan.updateMany.mockResolvedValue({ count: 0 });
    mocks.plan.findUnique.mockResolvedValueOnce(makeRow({ revision: 3 }));

    expect(await saveAdminPlan(validInput)).toMatchObject({
      ok: false,
      reason: "conflict",
      latest: { revision: 3 },
    });

    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null);
    expect(await saveAdminPlan(validInput)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan no longer exists.",
    });

    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });
    expect(await saveAdminPlan(validInput)).toEqual({
      ok: false,
      reason: "error",
      message: "This plan could not be reloaded after saving.",
    });
  });

  it("returns a generic error when saving throws", async () => {
    mocks.plan.findUnique.mockRejectedValue(new Error("db down"));
    expect(await saveAdminPlan(validInput)).toEqual({
      ok: false,
      reason: "error",
      message: "The plan could not be saved. Please try again.",
    });
  });
});

describe("updateAdminPlanMeta", () => {
  it("reports missing plans and stale revisions without writing", async () => {
    mocks.plan.findUnique.mockResolvedValue(null);
    expect(await updateAdminPlanMeta({ id: "plan-1" })).toEqual({
      ok: false,
      reason: "error",
      message: "This plan no longer exists. It may have been deleted.",
    });

    mocks.plan.findUnique.mockResolvedValue(makeRow({ revision: 2 }));
    expect(
      await updateAdminPlanMeta({ id: "plan-1", expectedRevision: 1 }),
    ).toEqual({
      ok: false,
      reason: "conflict",
      message:
        "This plan changed since the page loaded. Reload it and try again.",
    });
    expect(mocks.plan.updateMany).not.toHaveBeenCalled();
  });

  it("updates owner fields, notes and status transitions", async () => {
    const existing = makeRow({ revision: 2 });
    const updated = makeRow({
      revision: 3,
      status: "completed",
      ownerName: "New Owner",
      ownerEmail: null,
      adminNotes: "n".repeat(4000),
      completedAt: new Date("2026-04-01T00:00:00.000Z"),
      lastEditedBy: "admin",
    });
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(updated);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });

    const result = await updateAdminPlanMeta({
      id: "plan-1",
      expectedRevision: 2,
      ownerName: "  New Owner  ",
      ownerEmail: "",
      adminNotes: "n".repeat(5000),
      status: "completed",
    });

    expect(result).toMatchObject({
      ok: true,
      plan: { id: "plan-1", revision: 3, lastEditedBy: "admin" },
    });
    const call = mocks.plan.updateMany.mock.calls[0][0];
    expect(call.where).toEqual({ id: "plan-1", revision: 2 });
    expect(call.data).toMatchObject({
      ownerName: "New Owner",
      ownerEmail: null,
      adminNotes: "n".repeat(4000),
      status: "completed",
      completedAt: expect.any(Date),
      revision: { increment: 1 },
      lastEditedBy: "admin",
    });
  });

  it("keeps completedAt when completing again, clears it when reopening and ignores invalid status", async () => {
    const completedAt = new Date("2026-01-10T00:00:00.000Z");
    const existing = makeRow({ status: "completed", completedAt, revision: 4 });
    mocks.plan.findUnique.mockResolvedValue(existing);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(makeRow({ status: "completed" }));

    await updateAdminPlanMeta({
      id: "plan-1",
      status: "completed",
      ownerName: undefined,
      ownerEmail: undefined,
      adminNotes: null,
    });
    let data = mocks.plan.updateMany.mock.calls[0][0].data;
    expect(data).toMatchObject({ completedAt, adminNotes: null });
    expect(data).not.toHaveProperty("ownerName");
    expect(data).not.toHaveProperty("ownerEmail");

    mocks.plan.updateMany.mockClear();
    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(makeRow({ status: "draft" }));
    await updateAdminPlanMeta({ id: "plan-1", status: "draft" });
    data = mocks.plan.updateMany.mock.calls[0][0].data;
    expect(data).toMatchObject({ status: "draft", completedAt: null });

    mocks.plan.updateMany.mockClear();
    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(existing);
    await updateAdminPlanMeta({ id: "plan-1", status: "archived" });
    data = mocks.plan.updateMany.mock.calls[0][0].data;
    expect(data).toMatchObject({ status: "completed", completedAt });
  });

  it("handles concurrent updates, missing reload and thrown failures", async () => {
    const existing = makeRow({ revision: 2 });
    mocks.plan.findUnique.mockResolvedValueOnce(existing);
    mocks.plan.updateMany.mockResolvedValue({ count: 0 });
    expect(await updateAdminPlanMeta({ id: "plan-1" })).toEqual({
      ok: false,
      reason: "conflict",
      message: "This plan changed while saving. Reload it and try again.",
    });

    mocks.plan.findUnique.mockReset();
    mocks.plan.findUnique
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(null);
    mocks.plan.updateMany.mockResolvedValue({ count: 1 });
    expect(await updateAdminPlanMeta({ id: "plan-1" })).toEqual({
      ok: false,
      reason: "error",
      message: "This plan could not be reloaded after saving.",
    });

    mocks.plan.findUnique.mockRejectedValue(new Error("down"));
    expect(await updateAdminPlanMeta({ id: "plan-1" })).toEqual({
      ok: false,
      reason: "error",
      message: "The plan details could not be saved. Please try again.",
    });
  });
});

describe("deleteAdminPlan", () => {
  it("deletes by id", async () => {
    mocks.plan.delete.mockResolvedValue({ id: "plan-1" });
    await deleteAdminPlan("plan-1");
    expect(mocks.plan.delete).toHaveBeenCalledWith({ where: { id: "plan-1" } });
  });
});
