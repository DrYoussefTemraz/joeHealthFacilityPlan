"use server";

import { signOut } from "@/auth";
import {
  acceptInvitationWithPassword,
  registerPendingPlanner,
  type AuthActionResult,
} from "@/lib/auth/invitations";
import {
  changeAccountPassword,
  requestPasswordReset,
  resetPasswordWithToken,
} from "@/lib/auth/password-reset";
import { getViewer } from "@/lib/auth/viewer";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export async function registerAction(
  _previousState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const password = readText(formData, "password");
  const confirmPassword = readText(formData, "confirmPassword");

  if (password !== confirmPassword) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { confirmPassword: "Passwords do not match." },
    };
  }

  return registerPendingPlanner({
    name: readText(formData, "name"),
    email: readText(formData, "email"),
    password,
  });
}

export async function acceptInviteAction(
  _previousState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const password = readText(formData, "password");
  const confirmPassword = readText(formData, "confirmPassword");

  if (password !== confirmPassword) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { confirmPassword: "Passwords do not match." },
    };
  }

  return acceptInvitationWithPassword({
    token: readText(formData, "token"),
    name: readText(formData, "name"),
    password,
  });
}

export async function resetPasswordAction(
  _previousState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const password = readText(formData, "password");
  const confirmPassword = readText(formData, "confirmPassword");

  if (password !== confirmPassword) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { confirmPassword: "Passwords do not match." },
    };
  }

  return resetPasswordWithToken({
    token: readText(formData, "token"),
    password,
  });
}

export async function requestPasswordResetAction(
  _previousState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  return requestPasswordReset(readText(formData, "email"));
}

export async function changePasswordAction(
  _previousState: AuthActionResult | null,
  formData: FormData,
): Promise<AuthActionResult> {
  const viewer = await getViewer();
  if (!viewer) {
    return { ok: false, message: "Sign in to change your password." };
  }
  if (viewer.status !== "active") {
    return {
      ok: false,
      message: "Only active accounts can change their password.",
    };
  }

  const password = readText(formData, "password");
  const confirmPassword = readText(formData, "confirmPassword");

  if (password !== confirmPassword) {
    return {
      ok: false,
      message: "Please check the highlighted fields and try again.",
      fieldErrors: { confirmPassword: "Passwords do not match." },
    };
  }

  const result = await changeAccountPassword({
    userId: viewer.id,
    currentPassword: readText(formData, "currentPassword"),
    newPassword: password,
  });

  if (!result.ok) {
    return result;
  }

  // The password update bumped sessionVersion, so every session is now stale.
  // Clear this browser's cookie too and return to sign-in with confirmation.
  await signOut({ redirectTo: "/login?password=changed" });
  return result;
}

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: "/" });
}
