import { Prisma } from "@prisma/client";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  redirect: vi.fn(),
  isAdminDashboardEnabled: vi.fn(),
  canAccessAdminPermission: vi.fn(),
  saveAdminPlan: vi.fn(),
  updateAdminPlanMeta: vi.fn(),
  deleteAdminPlan: vi.fn(),
}));

vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("@/lib/admin/guard", () => ({
  isAdminDashboardEnabled: mocks.isAdminDashboardEnabled,
  canAccessAdminPermission: mocks.canAccessAdminPermission,
}));
vi.mock("@/lib/planner-plan-service", () => ({
  saveAdminPlan: mocks.saveAdminPlan,
  updateAdminPlanMeta: mocks.updateAdminPlanMeta,
  deleteAdminPlan: mocks.deleteAdminPlan,
}));

import {
  deleteAdminPlanAction,
  saveAdminPlanAction,
  updateAdminPlanMetaFormAction,
} from "./plans";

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

beforeEach(() => {
  mocks.redirect.mockReset();
  mocks.redirect.mockImplementation((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  });
  mocks.isAdminDashboardEnabled.mockReset();
  mocks.isAdminDashboardEnabled.mockResolvedValue(true);
  mocks.canAccessAdminPermission.mockReset();
  mocks.canAccessAdminPermission.mockResolvedValue(true);
  mocks.saveAdminPlan.mockReset();
  mocks.updateAdminPlanMeta.mockReset();
  mocks.deleteAdminPlan.mockReset();
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("saveAdminPlanAction", () => {
  it("rejects disabled dashboards, missing input and missing ids", async () => {
    mocks.canAccessAdminPermission.mockResolvedValueOnce(false);
    expect(
      await saveAdminPlanAction({ id: "plan-1" } as never),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "Admin access is required.",
    });

    expect(await saveAdminPlanAction(null as never)).toEqual({
      ok: false,
      reason: "error",
      message: "The plan reference is missing.",
    });
    expect(await saveAdminPlanAction({ id: "" } as never)).toEqual({
      ok: false,
      reason: "error",
      message: "The plan reference is missing.",
    });
    expect(mocks.saveAdminPlan).not.toHaveBeenCalled();
  });

  it("delegates valid saves to the plan service", async () => {
    const input = {
      id: "plan-1",
      building: { name: "Plan" },
      expectedRevision: 2,
    } as never;
    const result = { ok: true, plan: { id: "plan-1" } };
    mocks.saveAdminPlan.mockResolvedValueOnce(result);

    await expect(saveAdminPlanAction(input)).resolves.toBe(result);
    expect(mocks.saveAdminPlan).toHaveBeenCalledWith(input);
  });
});

describe("updateAdminPlanMetaFormAction", () => {
  const validForm = {
    __id: "plan-1",
    __revision: "3",
    ownerName: "  Dr Ada  ",
    ownerEmail: " ada@example.com ",
    status: "completed",
    adminNotes: " Reviewed ",
  };

  it("redirects to saved plans when the id is missing or admin is disabled", async () => {
    await expect(
      updateAdminPlanMetaFormAction(formData({ ...validForm, __id: "  " })),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/plans");

    mocks.canAccessAdminPermission.mockResolvedValueOnce(false);
    await expect(
      updateAdminPlanMetaFormAction(formData(validForm)),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans?error=${encodeURIComponent(
        "You do not have permission to edit saved plans.",
      )}`,
    );
    expect(mocks.updateAdminPlanMeta).not.toHaveBeenCalled();
  });

  it("updates metadata with trimmed values, parsed revision and redirects on success", async () => {
    mocks.updateAdminPlanMeta.mockResolvedValueOnce({ ok: true, plan: {} });

    await expect(
      updateAdminPlanMetaFormAction(formData(validForm)),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/plans/plan-1/edit?saved=meta");

    expect(mocks.updateAdminPlanMeta).toHaveBeenCalledWith({
      id: "plan-1",
      expectedRevision: 3,
      ownerName: "Dr Ada",
      ownerEmail: "ada@example.com",
      status: "completed",
      adminNotes: "Reviewed",
    });
  });

  it("omits non-numeric revisions and encodes failure messages", async () => {
    mocks.updateAdminPlanMeta.mockResolvedValueOnce({
      ok: false,
      reason: "conflict",
      message: "Plan changed elsewhere",
    } as never);

    await expect(
      updateAdminPlanMetaFormAction(
        formData({ ...validForm, __id: "plan 1", __revision: "abc" }),
      ),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans/plan%201/edit?error=${encodeURIComponent(
        "Plan changed elsewhere",
      )}`,
    );
    expect(mocks.updateAdminPlanMeta).toHaveBeenCalledWith(
      expect.objectContaining({ id: "plan 1", expectedRevision: undefined }),
    );
  });
});

describe("deleteAdminPlanAction", () => {
  it("redirects to saved plans when the id is missing or admin is disabled", async () => {
    await expect(deleteAdminPlanAction(formData({}))).rejects.toThrow(
      "NEXT_REDIRECT:/admin/plans",
    );

    mocks.canAccessAdminPermission.mockResolvedValueOnce(false);
    await expect(
      deleteAdminPlanAction(formData({ __id: "plan-1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans?error=${encodeURIComponent(
        "You do not have permission to delete saved plans.",
      )}`,
    );
    expect(mocks.deleteAdminPlan).not.toHaveBeenCalled();
  });

  it("requires the delete password and preserves the return URL query style", async () => {
    await expect(
      deleteAdminPlanAction(formData({ __id: "plan-1" })),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans?error=${encodeURIComponent(
        "Incorrect delete password. Nothing was deleted.",
      )}`,
    );

    await expect(
      deleteAdminPlanAction(
        formData({
          __id: "plan-1",
          __password: "wrong",
          __return: "/admin/plans/plan-1/edit?tab=meta",
        }),
      ),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans/plan-1/edit?tab=meta&error=${encodeURIComponent(
        "Incorrect delete password. Nothing was deleted.",
      )}`,
    );
    expect(mocks.deleteAdminPlan).not.toHaveBeenCalled();
  });

  it("deletes a plan with the correct password and redirects to deleted", async () => {
    mocks.deleteAdminPlan.mockResolvedValueOnce({ ok: true });

    await expect(
      deleteAdminPlanAction(
        formData({
          __id: "plan-1",
          __password: "Joesam",
          __entity: "plan",
        }),
      ),
    ).rejects.toThrow("NEXT_REDIRECT:/admin/plans?deleted=1");
    expect(mocks.deleteAdminPlan).toHaveBeenCalledWith("plan-1");
  });

  it("maps missing plans and unexpected delete failures", async () => {
    mocks.deleteAdminPlan.mockRejectedValueOnce(prismaError("P2025"));
    await expect(
      deleteAdminPlanAction(
        formData({ __id: "plan-1", __password: "Joesam" }),
      ),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans?error=${encodeURIComponent(
        "This plan no longer exists.",
      )}`,
    );

    mocks.deleteAdminPlan.mockRejectedValueOnce(new Error("timeout"));
    await expect(
      deleteAdminPlanAction(
        formData({
          __id: "plan-1",
          __password: "Joesam",
          __entity: "plan",
        }),
      ),
    ).rejects.toThrow(
      `NEXT_REDIRECT:/admin/plans?error=${encodeURIComponent(
        "Something went wrong while deleting this plan.",
      )}`,
    );
    expect(console.error).toHaveBeenCalledWith(
      "Failed to delete planner plan plan-1 (plan):",
      expect.any(Error),
    );
  });
});
