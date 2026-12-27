import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  registerPendingPlanner: vi.fn(),
  acceptInvitationWithPassword: vi.fn(),
  changeAccountPassword: vi.fn(),
  requestPasswordReset: vi.fn(),
  resetPasswordWithToken: vi.fn(),
  getViewer: vi.fn(),
}));

vi.mock("@/auth", () => ({ signOut: mocks.signOut }));
vi.mock("@/lib/auth/invitations", () => ({
  registerPendingPlanner: mocks.registerPendingPlanner,
  acceptInvitationWithPassword: mocks.acceptInvitationWithPassword,
}));
vi.mock("@/lib/auth/password-reset", () => ({
  changeAccountPassword: mocks.changeAccountPassword,
  requestPasswordReset: mocks.requestPasswordReset,
  resetPasswordWithToken: mocks.resetPasswordWithToken,
}));
vi.mock("@/lib/auth/viewer", () => ({ getViewer: mocks.getViewer }));

import {
  changePasswordAction,
  requestPasswordResetAction,
  signOutAction,
} from "@/app/auth/actions";
import type { AuthViewer } from "@/lib/auth/roles";

function formData(entries: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) {
    data.set(key, value);
  }
  return data;
}

const activeViewer: AuthViewer = {
  id: "user-1",
  email: "person@example.com",
  name: "Person",
  role: "planner",
  status: "active",
  verticals: ["healthcare"],
  hasPassword: true,
};

beforeEach(() => {
  for (const fn of Object.values(mocks)) {
    fn.mockReset();
  }
  mocks.signOut.mockResolvedValue(undefined);
});

describe("requestPasswordResetAction", () => {
  it("passes the submitted email to the reset-request service", async () => {
    mocks.requestPasswordReset.mockResolvedValue({
      ok: true,
      message: "Recorded.",
    });
    const result = await requestPasswordResetAction(
      null,
      formData({ email: "person@example.com" }),
    );
    expect(mocks.requestPasswordReset).toHaveBeenCalledWith(
      "person@example.com",
    );
    expect(result).toEqual({ ok: true, message: "Recorded." });
  });
});

describe("changePasswordAction", () => {
  it("requires an active signed-in viewer", async () => {
    mocks.getViewer.mockResolvedValue(null);
    expect(
      await changePasswordAction(
        null,
        formData({
          currentPassword: "correct-horse-1",
          password: "new-correct-horse-2",
          confirmPassword: "new-correct-horse-2",
        }),
      ),
    ).toEqual({ ok: false, message: "Sign in to change your password." });
    expect(mocks.changeAccountPassword).not.toHaveBeenCalled();

    mocks.getViewer.mockResolvedValue({
      ...activeViewer,
      status: "suspended",
    });
    expect(
      await changePasswordAction(
        null,
        formData({
          currentPassword: "correct-horse-1",
          password: "new-correct-horse-2",
          confirmPassword: "new-correct-horse-2",
        }),
      ),
    ).toEqual({
      ok: false,
      message: "Only active accounts can change their password.",
    });
  });

  it("validates confirmation before calling the password service", async () => {
    mocks.getViewer.mockResolvedValue(activeViewer);
    expect(
      await changePasswordAction(
        null,
        formData({
          currentPassword: "correct-horse-1",
          password: "new-correct-horse-2",
          confirmPassword: "different-horse-2",
        }),
      ),
    ).toEqual({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { confirmPassword: "Passwords do not match." },
    });
    expect(mocks.changeAccountPassword).not.toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("returns service errors without signing out", async () => {
    mocks.getViewer.mockResolvedValue(activeViewer);
    mocks.changeAccountPassword.mockResolvedValue({
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { currentPassword: "Your current password is incorrect." },
    });

    const result = await changePasswordAction(
      null,
      formData({
        currentPassword: "wrong-horse-1",
        password: "new-correct-horse-2",
        confirmPassword: "new-correct-horse-2",
      }),
    );
    expect(result).toMatchObject({ ok: false });
    expect(mocks.signOut).not.toHaveBeenCalled();
  });

  it("signs out the current cookie after a successful change", async () => {
    mocks.getViewer.mockResolvedValue(activeViewer);
    mocks.changeAccountPassword.mockResolvedValue({
      ok: true,
      message: "Password updated. Sign in again with your new password.",
    });

    const result = await changePasswordAction(
      null,
      formData({
        currentPassword: "correct-horse-1",
        password: "new-correct-horse-2",
        confirmPassword: "new-correct-horse-2",
      }),
    );

    expect(mocks.changeAccountPassword).toHaveBeenCalledWith({
      userId: "user-1",
      currentPassword: "correct-horse-1",
      newPassword: "new-correct-horse-2",
    });
    expect(mocks.signOut).toHaveBeenCalledWith({
      redirectTo: "/login?password=changed",
    });
    expect(result).toMatchObject({ ok: true });
  });
});

describe("signOutAction", () => {
  it("signs out and returns home", async () => {
    await signOutAction();
    expect(mocks.signOut).toHaveBeenCalledWith({ redirectTo: "/" });
  });
});
