import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getViewer: vi.fn(),
  saveOwnedPlan: vi.fn(),
}));

vi.mock("@/lib/auth/viewer", () => ({
  getViewer: mocks.getViewer,
}));
vi.mock("@/lib/planner-plan-service", () => ({
  saveOwnedPlan: mocks.saveOwnedPlan,
}));

import {
  completePlannerPlanAction,
  savePlannerPlanAction,
} from "./actions";
import type { AuthViewer } from "@/lib/auth/roles";

function makeViewer(overrides: Partial<AuthViewer> = {}): AuthViewer {
  return {
    id: "user-1",
    email: "planner@example.com",
    name: "Planner",
    role: "planner",
    status: "active",
    verticals: ["healthcare"],
    hasPassword: true,
    ...overrides,
  };
}

const baseInput = {
  planId: null,
  expectedRevision: null,
  vertical: "healthcare" as const,
  building: { name: "Plan" },
  ownerName: null,
  ownerEmail: null,
} as never;

const savedResult = { ok: true, plan: { id: "plan-1" } } as never;

beforeEach(() => {
  mocks.getViewer.mockReset();
  mocks.saveOwnedPlan.mockReset();
  mocks.saveOwnedPlan.mockResolvedValue(savedResult);
});

describe("planner Server Action guards", () => {
  it("rejects missing input and unknown verticals before checking auth", async () => {
    expect(await savePlannerPlanAction(null as never)).toEqual({
      ok: false,
      reason: "error",
      message: "The plan data is missing.",
    });
    expect(
      await savePlannerPlanAction({
        ...(baseInput as object),
        vertical: "clinics",
      } as never),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "Unknown planner type.",
    });
    expect(mocks.getViewer).not.toHaveBeenCalled();
    expect(mocks.saveOwnedPlan).not.toHaveBeenCalled();
  });

  it("rejects guests, pending and suspended accounts and reviewers", async () => {
    mocks.getViewer.mockResolvedValue(null);
    expect(await savePlannerPlanAction(baseInput)).toMatchObject({
      ok: false,
      reason: "error",
      message: expect.stringContaining("Sign in"),
    });

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "pending" }));
    expect(await completePlannerPlanAction(baseInput)).toMatchObject({
      ok: false,
      reason: "error",
      message: expect.stringContaining("awaiting approval"),
    });

    mocks.getViewer.mockResolvedValue(makeViewer({ status: "suspended" }));
    expect(await savePlannerPlanAction(baseInput)).toEqual({
      ok: false,
      reason: "error",
      message: "This account is suspended and cannot save plans.",
    });

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "reviewer" }));
    expect(await savePlannerPlanAction(baseInput)).toEqual({
      ok: false,
      reason: "error",
      message: "Your account is not approved to save plans in this planner.",
    });

    mocks.getViewer.mockResolvedValue(makeViewer({ role: "admin" }));
    expect(await savePlannerPlanAction(baseInput)).toEqual({
      ok: false,
      reason: "error",
      message: "Your account is not approved to save plans in this planner.",
    });

    expect(mocks.saveOwnedPlan).not.toHaveBeenCalled();
  });

  it("enforces per-action permissions and denies overrides separately", async () => {
    mocks.getViewer.mockResolvedValue(
      makeViewer({
        overrides: [
          { permission: "planner.healthcare.action.save", effect: "deny" },
        ],
      }),
    );
    expect(await savePlannerPlanAction(baseInput)).toEqual({
      ok: false,
      reason: "error",
      message: "Your account is not approved to save plans in this planner.",
    });
    expect(mocks.saveOwnedPlan).not.toHaveBeenCalled();

    // Completing is a separate capability and remains available.
    await completePlannerPlanAction(baseInput);
    expect(mocks.saveOwnedPlan).toHaveBeenCalledWith(baseInput, {
      complete: true,
      ownerUserId: "user-1",
    });

    mocks.saveOwnedPlan.mockClear();
    mocks.getViewer.mockResolvedValue(
      makeViewer({
        overrides: [
          { permission: "planner.healthcare.action.complete", effect: "deny" },
        ],
      }),
    );
    expect(await completePlannerPlanAction(baseInput)).toEqual({
      ok: false,
      reason: "error",
      message:
        "Your account does not have permission to complete plans in this planner.",
    });
    // Saving still works.
    await savePlannerPlanAction(baseInput);
    expect(mocks.saveOwnedPlan).toHaveBeenCalledWith(baseInput, {
      ownerUserId: "user-1",
    });
  });

  it("allows an admin to save only after an explicit planner grant in a granted vertical", async () => {
    mocks.getViewer.mockResolvedValue(
      makeViewer({
        role: "admin",
        verticals: ["healthcare"],
        overrides: [
          { permission: "planner.healthcare.action.save", effect: "allow" },
        ],
      }),
    );
    await savePlannerPlanAction(baseInput);
    expect(mocks.saveOwnedPlan).toHaveBeenCalledWith(baseInput, {
      ownerUserId: "user-1",
    });

    mocks.saveOwnedPlan.mockClear();
    expect(
      await savePlannerPlanAction({
        ...(baseInput as object),
        vertical: "hospitality",
      } as never),
    ).toMatchObject({ ok: false });
    expect(mocks.saveOwnedPlan).not.toHaveBeenCalled();
  });

  it("enforces approved verticals for planners and allows super admins everywhere", async () => {
    mocks.getViewer.mockResolvedValue(makeViewer({ verticals: ["healthcare"] }));

    expect(
      await savePlannerPlanAction({
        ...(baseInput as object),
        vertical: "hospitality",
      } as never),
    ).toEqual({
      ok: false,
      reason: "error",
      message: "Your account is not approved to save plans in this planner.",
    });
    expect(mocks.saveOwnedPlan).not.toHaveBeenCalled();

    await expect(savePlannerPlanAction(baseInput)).resolves.toBe(savedResult);
    expect(mocks.saveOwnedPlan).toHaveBeenCalledWith(baseInput, {
      ownerUserId: "user-1",
    });

    mocks.saveOwnedPlan.mockClear();
    await completePlannerPlanAction(baseInput);
    expect(mocks.saveOwnedPlan).toHaveBeenCalledWith(baseInput, {
      complete: true,
      ownerUserId: "user-1",
    });

    mocks.saveOwnedPlan.mockClear();
    mocks.getViewer.mockResolvedValue(
      makeViewer({ role: "super_admin", verticals: [] }),
    );
    const hotelInput = {
      ...(baseInput as object),
      vertical: "hospitality",
    } as never;
    await savePlannerPlanAction(hotelInput);
    expect(mocks.saveOwnedPlan).toHaveBeenCalledWith(hotelInput, {
      ownerUserId: "user-1",
    });
  });
});
