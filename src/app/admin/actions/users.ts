"use server";

import { redirect } from "next/navigation";

import {
  createInvitationRecord,
  revokeInvitationRecord,
  revokeUserSessionsRecord,
  updateUserAccessRecord,
} from "@/lib/auth/invitations";
import { getSuperAdminViewer } from "@/lib/auth/guards";
import { parseOverrideFormEntries } from "@/lib/auth/permission-store";
import {
  createPasswordResetLinkForRequest,
  createPasswordResetLinkForUser,
  dismissPasswordResetRequest,
} from "@/lib/auth/password-reset";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function verticals(formData: FormData): string[] {
  return formData
    .getAll("verticals")
    .filter((value): value is string => typeof value === "string");
}

export async function createInvitationFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const email = text(formData, "email");
  const result = await createInvitationRecord({
    email,
    role: text(formData, "role"),
    verticals: verticals(formData),
    invitedById: viewer.id,
  });

  if (!result.ok || !result.token) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect(
    `/admin/users?inviteToken=${encodeURIComponent(result.token)}&inviteEmail=${encodeURIComponent(email)}`,
  );
}

export async function updateUserAccessFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const userId = text(formData, "userId");
  if (!userId) {
    redirect(`/admin/users?error=${encodeURIComponent("The user reference is missing.")}`);
  }

  const result = await updateUserAccessRecord({
    userId,
    actorId: viewer.id,
    role: text(formData, "role"),
    status: text(formData, "status"),
    verticals: verticals(formData),
    overrides: parseOverrideFormEntries(formData.entries()),
  });

  if (!result.ok) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect("/admin/users?saved=user");
}

export async function createPasswordResetFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const userId = text(formData, "userId");
  const email = text(formData, "email");
  if (!userId) {
    redirect(`/admin/users?error=${encodeURIComponent("The user reference is missing.")}`);
  }

  const result = await createPasswordResetLinkForUser(userId);
  if (!result.ok || !result.token) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect(
    `/admin/users?resetToken=${encodeURIComponent(result.token)}&resetEmail=${encodeURIComponent(email)}`,
  );
}

export async function createPasswordResetRequestLinkFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const requestId = text(formData, "requestId");
  const email = text(formData, "email");
  if (!requestId) {
    redirect(`/admin/users?error=${encodeURIComponent("The reset request reference is missing.")}`);
  }

  const result = await createPasswordResetLinkForRequest(
    requestId,
    viewer.id,
  );
  if (!result.ok || !result.token) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect(
    `/admin/users?resetToken=${encodeURIComponent(result.token)}&resetEmail=${encodeURIComponent(email)}`,
  );
}

export async function dismissPasswordResetRequestFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const requestId = text(formData, "requestId");
  if (!requestId) {
    redirect(`/admin/users?error=${encodeURIComponent("The reset request reference is missing.")}`);
  }

  const result = await dismissPasswordResetRequest(requestId, viewer.id);
  if (!result.ok) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect("/admin/users?saved=reset-request-dismissed");
}

export async function revokeUserSessionsFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const userId = text(formData, "userId");
  if (!userId) {
    redirect(`/admin/users?error=${encodeURIComponent("The user reference is missing.")}`);
  }

  const result = await revokeUserSessionsRecord(userId);
  if (!result.ok) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect("/admin/users?saved=sessions");
}

export async function revokeInvitationFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminViewer();
  if (!viewer) {
    redirect(`/admin/users?error=${encodeURIComponent("Super-admin access is required.")}`);
  }

  const id = text(formData, "invitationId");
  if (!id) {
    redirect(`/admin/users?error=${encodeURIComponent("The invitation reference is missing.")}`);
  }

  const result = await revokeInvitationRecord(id);
  if (!result.ok) {
    redirect(`/admin/users?error=${encodeURIComponent(result.message)}`);
  }

  redirect("/admin/users?saved=revoked");
}
