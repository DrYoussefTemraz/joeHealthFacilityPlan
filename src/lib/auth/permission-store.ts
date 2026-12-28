import "server-only";

import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";

import {
  CAPABILITY_DEFINITIONS,
  DEFAULT_ROLE_CAPABILITIES,
  MANAGED_ROLES,
  getCapabilityDefinition,
  isManagedRole,
  normalizeOverrides,
  type ManagedRole,
  type PermissionOverride,
} from "./permissions";

/** Capability definitions that can be toggled in a role template. */
const TEMPLATE_CAPABILITIES = CAPABILITY_DEFINITIONS.filter(
  (definition) => !definition.superAdminOnly,
);

const TEMPLATE_CAPABILITY_IDS = new Set(
  TEMPLATE_CAPABILITIES.map((definition) => definition.id),
);

export type RoleTemplateEntry = {
  capability: string;
  allowed: boolean;
  defaultAllowed: boolean;
  label: string;
  description?: string;
};

export type RoleTemplate = {
  role: ManagedRole;
  entries: RoleTemplateEntry[];
  enabledCount: number;
  totalCount: number;
};

function defaultAllowed(role: ManagedRole, capability: string): boolean {
  return DEFAULT_ROLE_CAPABILITIES[role].includes(capability);
}

/**
 * Loads allowed capability ids for every managed role. Roles without stored
 * rows fall back to the code defaults so a fresh database works before seed.
 */
export async function loadRoleCapabilityMap(): Promise<
  Record<string, string[]>
> {
  const rows = await prisma.rolePermission.findMany({
    select: { role: true, capability: true, allowed: true },
  });
  const grouped = new Map<string, Array<{ capability: string; allowed: boolean }>>();
  for (const row of rows) {
    const list = grouped.get(row.role) ?? [];
    list.push({ capability: row.capability, allowed: row.allowed });
    grouped.set(row.role, list);
  }

  const map: Record<string, string[]> = {};
  for (const role of MANAGED_ROLES) {
    const roleRows = grouped.get(role);
    if (!roleRows || roleRows.length === 0) {
      map[role] = [...DEFAULT_ROLE_CAPABILITIES[role]];
      continue;
    }
    map[role] = roleRows
      .filter(
        (row) =>
          row.allowed &&
          TEMPLATE_CAPABILITY_IDS.has(row.capability) &&
          !getCapabilityDefinition(row.capability)?.superAdminOnly,
      )
      .map((row) => row.capability);
  }
  return map;
}

/** Template entries for one role, merged with defaults when no rows exist. */
export async function getRoleTemplate(role: ManagedRole): Promise<RoleTemplate> {
  const rows = await prisma.rolePermission.findMany({
    where: { role },
    select: { capability: true, allowed: true },
  });
  const stored = new Map(
    rows
      .filter((row) => TEMPLATE_CAPABILITY_IDS.has(row.capability))
      .map((row) => [row.capability, row.allowed]),
  );
  const entries = TEMPLATE_CAPABILITIES.map((definition) => ({
    capability: definition.id,
    allowed: stored.has(definition.id)
      ? Boolean(stored.get(definition.id))
      : defaultAllowed(role, definition.id),
    defaultAllowed: defaultAllowed(role, definition.id),
    label: definition.label,
    description: definition.description,
  }));
  return {
    role,
    entries,
    enabledCount: entries.filter((entry) => entry.allowed).length,
    totalCount: entries.length,
  };
}

export async function getAllRoleTemplates(): Promise<RoleTemplate[]> {
  return Promise.all(MANAGED_ROLES.map((role) => getRoleTemplate(role)));
}

/** Replaces the role template capabilities with the submitted permitted set. */
export async function saveRolePermissionsRecord(input: {
  role: string;
  capabilities: readonly string[];
  actorId: string;
}): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  if (!isManagedRole(input.role)) {
    return { ok: false, message: "Choose a valid role template." };
  }
  const role = input.role;
  const enabled = new Set(
    input.capabilities.filter(
      (capability) =>
        TEMPLATE_CAPABILITY_IDS.has(capability) &&
        !getCapabilityDefinition(capability)?.superAdminOnly,
    ),
  );
  const now = new Date();

  try {
    await prisma.$transaction(
      TEMPLATE_CAPABILITIES.map((definition) =>
        prisma.rolePermission.upsert({
          where: {
            role_capability: { role, capability: definition.id },
          },
          create: {
            role,
            capability: definition.id,
            allowed: enabled.has(definition.id),
            updatedById: input.actorId,
          },
          update: {
            allowed: enabled.has(definition.id),
            updatedById: input.actorId,
            updatedAt: now,
          },
        }),
      ),
    );
    return {
      ok: true,
      message: `Role template for ${role} saved. Changes apply on each user's next request.`,
    };
  } catch (error) {
    console.error("Failed to save role permissions:", error);
    return {
      ok: false,
      message: "Something went wrong while saving the role template.",
    };
  }
}

/** Restores code defaults for a role by deleting its stored overrides. */
export async function resetRolePermissionsRecord(
  role: string,
): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  if (!isManagedRole(role)) {
    return { ok: false, message: "Choose a valid role template." };
  }
  try {
    await prisma.rolePermission.deleteMany({ where: { role } });
    return {
      ok: true,
      message: `Role template for ${role} reset to the built-in defaults.`,
    };
  } catch (error) {
    console.error("Failed to reset role permissions:", error);
    return { ok: false, message: "The role template could not be reset." };
  }
}

export async function loadUserPermissionOverrides(
  userId: string,
): Promise<PermissionOverride[]> {
  const rows = await prisma.userPermission.findMany({
    where: { userId },
    select: { permission: true, effect: true },
  });
  return normalizeOverrides(
    rows.map((row) => ({
      permission: row.permission,
      effect: row.effect === "deny" ? "deny" : "allow",
    })),
  );
}

type PermissionWriter = Pick<Prisma.TransactionClient, "userPermission">;

/**
 * Replaces a user's allow/deny overrides. Invalid, non-assignable keys and
 * `account.read` are filtered out, and duplicate keys collapse with deny
 * winning.
 */
export async function replaceUserPermissionOverrides(
  client: PermissionWriter,
  input: {
    userId: string;
    overrides: readonly PermissionOverride[];
    actorId: string | null;
  },
): Promise<PermissionOverride[]> {
  const normalized = normalizeOverrides(input.overrides).filter(
    (override) => override.permission !== "account.read",
  );
  await client.userPermission.deleteMany({ where: { userId: input.userId } });
  if (normalized.length === 0) {
    return [];
  }
  const now = new Date();
  await client.userPermission.createMany({
    data: normalized.map((override) => ({
      userId: input.userId,
      permission: override.permission,
      effect: override.effect,
      grantedById: input.actorId,
      updatedAt: now,
    })),
    skipDuplicates: true,
  });
  return normalized;
}

/**
 * Parses permission overrides from a super-admin form. Inputs use
 * `permission:<key>` fields whose values are `allow` or `deny`; empty/absent
 * fields mean "use the role template default".
 */
export function parseOverrideFormEntries(
  entries: Iterable<[string, FormDataEntryValue]>,
): PermissionOverride[] {
  const overrides: PermissionOverride[] = [];
  for (const [key, value] of entries) {
    if (!key.startsWith("permission:") || typeof value !== "string") {
      continue;
    }
    const permission = key.slice("permission:".length);
    if (value === "allow" || value === "deny") {
      overrides.push({ permission, effect: value });
    }
  }
  return normalizeOverrides(overrides);
}
