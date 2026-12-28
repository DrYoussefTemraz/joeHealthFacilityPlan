"use server";

import { redirect } from "next/navigation";

import { getSuperAdminRouteViewer } from "@/lib/auth/guards";
import {
  resetRolePermissionsRecord,
  saveRolePermissionsRecord,
} from "@/lib/auth/permission-store";

function text(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function capabilities(formData: FormData): string[] {
  return formData
    .getAll("capability")
    .filter((value): value is string => typeof value === "string");
}

export async function saveRoleTemplateFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminRouteViewer("admin.roles");
  if (!viewer) {
    redirect(
      `/admin/roles?error=${encodeURIComponent("Super-admin access is required.")}`,
    );
  }

  const role = text(formData, "role");
  const result = await saveRolePermissionsRecord({
    role,
    capabilities: capabilities(formData),
    actorId: viewer.id,
  });

  if (!result.ok) {
    redirect(
      `/admin/roles?role=${encodeURIComponent(role)}&error=${encodeURIComponent(result.message)}`,
    );
  }

  redirect(
    `/admin/roles?role=${encodeURIComponent(role)}&saved=template`,
  );
}

export async function resetRoleTemplateFormAction(
  formData: FormData,
): Promise<void> {
  const viewer = await getSuperAdminRouteViewer("admin.roles");
  if (!viewer) {
    redirect(
      `/admin/roles?error=${encodeURIComponent("Super-admin access is required.")}`,
    );
  }

  const role = text(formData, "role");
  const result = await resetRolePermissionsRecord(role);

  if (!result.ok) {
    redirect(
      `/admin/roles?role=${encodeURIComponent(role)}&error=${encodeURIComponent(result.message)}`,
    );
  }

  redirect(`/admin/roles?role=${encodeURIComponent(role)}&saved=reset`);
}
