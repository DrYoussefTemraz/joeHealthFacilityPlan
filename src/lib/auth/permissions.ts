import { ADMIN_ENTITY_KEYS, type AdminEntityKey } from "@/lib/admin/keys";
import { PLANNER_VERTICAL_ORDER } from "@/lib/planner-verticals";
import {
  PLANNER_ACTION_ROUTE_IDS,
  PLANNER_STEP_ROUTE_IDS,
  PLANNER_SUMMARY_TAB_IDS,
  type PlannerActionRouteId,
  type PlannerStepRouteId,
  type PlannerSummaryTabId,
} from "@/lib/routes/registry";
import type { PlannerVertical } from "@/lib/types";

/**
 * Client-safe capability catalogue and effective-permission resolution.
 *
 * Capability ids are vertical-agnostic. Planner capabilities expand to
 * concrete permissions per granted vertical (`planner.step.site` becomes
 * `planner.healthcare.step.site`); admin, account and API capabilities are
 * already concrete permission keys.
 */

export type ManagedRole = "guest" | "planner" | "reviewer" | "admin";
export type SessionRole = Exclude<ManagedRole, "guest"> | "super_admin";
export type PermissionEffect = "allow" | "deny";

export type PermissionOverride = {
  permission: string;
  effect: PermissionEffect;
};

export type CapabilityArea = "planner" | "comments" | "admin" | "general";

export type CapabilityDefinition = {
  id: string;
  label: string;
  description?: string;
  area: CapabilityArea;
  /** Planner capabilities expand to `planner.<vertical>.<suffix>`. */
  verticalScoped: boolean;
  /** Only super admins can hold this; role templates and overrides ignore it. */
  superAdminOnly?: boolean;
  /** Granted to every active account regardless of overrides. */
  alwaysGranted?: boolean;
};

export type CapabilityOption = {
  id: string;
  label: string;
  description?: string;
  verticalScoped: boolean;
  superAdminOnly?: boolean;
  alwaysGranted?: boolean;
};

export type CapabilitySection = {
  id: string;
  label: string;
  description?: string;
  area: CapabilityArea;
  options: CapabilityOption[];
};

export const PLANNER_STEP_LABELS: Record<PlannerStepRouteId, string> = {
  site: "Site & limits",
  floors: "Floors & layout",
  rooms: "Rooms & beds",
  staffing: "Staffing & HR",
  fitout: "Fit-out",
  review: "Review & outputs",
};

export const PLANNER_SUMMARY_LABELS: Record<PlannerSummaryTabId, string> = {
  capacity: "Capacity",
  costs: "Costs",
  services: "Services",
  hr: "Staffing",
  design: "Design requirements",
  ipc: "Infection control",
  specialties: "Specialties & labs",
  accessibility: "Accessibility",
  glossary: "Glossary",
};

const PLANNER_ACTION_LABELS: Record<PlannerActionRouteId, string> = {
  save: "Save plan to the account",
  complete: "Mark plan complete",
  "export-pdf": "Export plan PDF",
  reset: "Reset plan",
  "load-example": "Load example building",
};

export const ADMIN_ENTITY_LABELS: Record<AdminEntityKey, string> = {
  facilities: "Facilities",
  zones: "Zones",
  projects: "Capital projects",
  assets: "Assets",
  "bed-classes": "Bed classes",
  rooms: "Room templates",
  services: "Services",
  "service-specialties": "Service specialties",
  "service-departments": "Service departments",
  "service-categories": "Service categories",
  "staffing-departments": "Staffing departments",
  "staff-roles": "HR roles",
  "staffing-lines": "Department staffing",
  "university-fields": "University fields",
  "university-programs": "University programs",
  "review-requests": "Review requests",
  "support-requests": "Support requests",
  "faq-items": "FAQ",
};

const PLANNER_STEP_EDITS: Record<
  PlannerStepRouteId,
  Array<{ id: string; label: string; description: string }>
> = {
  site: [
    {
      id: "planner.step.site.edit",
      label: "Site & limits — edit",
      description:
        "Change land area, Foot Print, allowed floors, future extension and parking.",
    },
  ],
  floors: [
    {
      id: "planner.step.floors.edit",
      label: "Floors & layout — edit",
      description:
        "Add or remove floors, rename them, change floor types, layout areas and non-room areas.",
    },
  ],
  rooms: [
    {
      id: "planner.step.rooms.add",
      label: "Rooms & beds — add rooms",
      description: "Place new rooms on a floor from the room picker.",
    },
    {
      id: "planner.step.rooms.remove",
      label: "Rooms & beds — remove rooms",
      description: "Remove an existing room and its contents from the plan.",
    },
    {
      id: "planner.step.rooms.edit",
      label: "Rooms & beds — edit room settings",
      description:
        "Change room name, area, bed count, bed class, department and oxygen tank volume.",
    },
  ],
  staffing: [
    {
      id: "planner.step.staffing.edit",
      label: "Staffing & HR — edit",
      description:
        "Include departments, reassign room departments, change staff counts and reset overrides.",
    },
  ],
  fitout: [
    {
      id: "planner.step.fitout.edit",
      label: "Fit-out — edit",
      description:
        "Add or adjust furniture, equipment, machines, devices and services.",
    },
  ],
  review: [],
};

function buildCapabilityDefinitions(): CapabilityDefinition[] {
  const definitions: CapabilityDefinition[] = [
    {
      id: "planner.access",
      label: "Open the planner",
      description: "See the planner vertical and open its workspace.",
      area: "planner",
      verticalScoped: true,
    },
  ];

  for (const step of PLANNER_STEP_ROUTE_IDS) {
    definitions.push({
      id: `planner.step.${step}`,
      label: `${PLANNER_STEP_LABELS[step]} — view`,
      description: `See the ${PLANNER_STEP_LABELS[step]} step and its values.`,
      area: "planner",
      verticalScoped: true,
    });
    for (const edit of PLANNER_STEP_EDITS[step]) {
      definitions.push({
        id: edit.id,
        label: edit.label,
        description: edit.description,
        area: "planner",
        verticalScoped: true,
      });
    }
  }

  for (const tab of PLANNER_SUMMARY_TAB_IDS) {
    definitions.push({
      id: `planner.summary.${tab}`,
      label: `Summary tab — ${PLANNER_SUMMARY_LABELS[tab]}`,
      description: `See the ${PLANNER_SUMMARY_LABELS[tab]} summary tab.`,
      area: "planner",
      verticalScoped: true,
    });
  }

  for (const action of PLANNER_ACTION_ROUTE_IDS) {
    definitions.push({
      id: `planner.action.${action}`,
      label: PLANNER_ACTION_LABELS[action],
      description: `Allow the "${PLANNER_ACTION_LABELS[action]}" planner action.`,
      area: "planner",
      verticalScoped: true,
    });
  }

  definitions.push(
    {
      id: "planner.action-plan.edit",
      label: "Action plan — edit",
      description:
        "Add, move, connect and reset shapes in the plan of action.",
      area: "planner",
      verticalScoped: true,
    },
    {
      id: "planner.action-plan.export",
      label: "Action plan — export",
      description: "Print or download the plan of action handout.",
      area: "planner",
      verticalScoped: true,
    },
    {
      id: "planner.comments.add",
      label: "Add comments",
      description: "Reserved for plan sharing in the next phase.",
      area: "comments",
      verticalScoped: true,
    },
    {
      id: "planner.comments.delete",
      label: "Delete comments",
      description: "Reserved for plan sharing in the next phase.",
      area: "comments",
      verticalScoped: true,
    },
    {
      id: "planner.comments.resolve",
      label: "Resolve comments",
      description: "Reserved for plan sharing in the next phase.",
      area: "comments",
      verticalScoped: true,
    },
  );

  definitions.push(
    {
      id: "admin.overview.read",
      label: "Open the admin dashboard",
      description: "See the dashboard overview and its record counts.",
      area: "admin",
      verticalScoped: false,
    },
    {
      id: "admin.plans.read",
      label: "Saved plans — view",
      description: "List and inspect saved planner plans.",
      area: "admin",
      verticalScoped: false,
    },
    {
      id: "admin.plans.update",
      label: "Saved plans — edit",
      description: "Edit saved plan content, owner, status and notes.",
      area: "admin",
      verticalScoped: false,
    },
    {
      id: "admin.plans.delete",
      label: "Saved plans — delete",
      description: "Delete saved planner plans (with the delete password).",
      area: "admin",
      verticalScoped: false,
    },
  );

  for (const key of ADMIN_ENTITY_KEYS) {
    const label = ADMIN_ENTITY_LABELS[key];
    definitions.push(
      {
        id: `admin.entity.${key}.read`,
        label: `${label} — view`,
        description: `Open the ${label} list.`,
        area: "admin",
        verticalScoped: false,
      },
      {
        id: `admin.entity.${key}.create`,
        label: `${label} — create`,
        description: `Create new ${label} records.`,
        area: "admin",
        verticalScoped: false,
      },
      {
        id: `admin.entity.${key}.update`,
        label: `${label} — edit`,
        description: `Edit existing ${label} records.`,
        area: "admin",
        verticalScoped: false,
      },
      {
        id: `admin.entity.${key}.delete`,
        label: `${label} — delete`,
        description: `Delete ${label} records (with the delete password).`,
        area: "admin",
        verticalScoped: false,
      },
    );
  }

  definitions.push(
    {
      id: "admin.users.read",
      label: "Users & invitations — view",
      description: "Super-admin only user management.",
      area: "admin",
      verticalScoped: false,
      superAdminOnly: true,
    },
    {
      id: "admin.users.update",
      label: "Users & invitations — edit users",
      description: "Super-admin only role, status, permissions and reset handling.",
      area: "admin",
      verticalScoped: false,
      superAdminOnly: true,
    },
    {
      id: "admin.users.invite",
      label: "Users & invitations — invite",
      description: "Super-admin only invitation creation and revocation.",
      area: "admin",
      verticalScoped: false,
      superAdminOnly: true,
    },
    {
      id: "admin.roles.read",
      label: "Role templates — view",
      description: "Super-admin only role-wide permission templates.",
      area: "admin",
      verticalScoped: false,
      superAdminOnly: true,
    },
    {
      id: "admin.roles.update",
      label: "Role templates — edit",
      description: "Super-admin only role default permission changes.",
      area: "admin",
      verticalScoped: false,
      superAdminOnly: true,
    },
    {
      id: "account.read",
      label: "Open account page",
      description: "Always available to active accounts.",
      area: "general",
      verticalScoped: false,
      alwaysGranted: true,
    },
    {
      id: "api.plans.pdf",
      label: "Download saved plan PDFs",
      description: "Use the PDF export endpoint for permitted plans.",
      area: "general",
      verticalScoped: false,
    },
  );

  return definitions;
}

export const CAPABILITY_DEFINITIONS: CapabilityDefinition[] =
  buildCapabilityDefinitions();

const CAPABILITY_BY_ID = new Map(
  CAPABILITY_DEFINITIONS.map((definition) => [definition.id, definition]),
);

const ADMIN_CAPABILITY_IDS = CAPABILITY_DEFINITIONS.filter(
  (definition) =>
    definition.area === "admin" && !definition.superAdminOnly,
).map((definition) => definition.id);

const PLANNER_CAPABILITY_IDS = CAPABILITY_DEFINITIONS.filter(
  (definition) => definition.area === "planner",
).map((definition) => definition.id);

export const DEFAULT_ROLE_CAPABILITIES: Record<ManagedRole, string[]> = {
  guest: [],
  planner: [...PLANNER_CAPABILITY_IDS, "api.plans.pdf", "account.read"],
  reviewer: ["account.read"],
  admin: [...ADMIN_CAPABILITY_IDS, "api.plans.pdf", "account.read"],
};

export const MANAGED_ROLES: ManagedRole[] = [
  "guest",
  "planner",
  "reviewer",
  "admin",
];

export function roleTemplateLabel(role: ManagedRole): string {
  switch (role) {
    case "guest":
      return "Guest (anonymous visitor)";
    case "planner":
      return "Planner";
    case "reviewer":
      return "Reviewer / client";
    case "admin":
      return "Admin";
  }
}

export function isManagedRole(value: unknown): value is ManagedRole {
  return (
    typeof value === "string" &&
    (MANAGED_ROLES as readonly string[]).includes(value)
  );
}

export function getCapabilityDefinition(
  capabilityId: string,
): CapabilityDefinition | null {
  return CAPABILITY_BY_ID.get(capabilityId) ?? null;
}

export function isPlannerCapability(capabilityId: string): boolean {
  return CAPABILITY_BY_ID.get(capabilityId)?.verticalScoped ?? false;
}

export function isPlannerPermission(permission: string): boolean {
  return (
    permission.startsWith("planner.") &&
    plannerVerticalForPermission(permission) !== null
  );
}

export function plannerVerticalForPermission(
  permission: string,
): PlannerVertical | null {
  const match = /^planner\.([^.]+)\./.exec(permission);
  if (!match) {
    return null;
  }
  const vertical = match[1] as PlannerVertical;
  return (PLANNER_VERTICAL_ORDER as string[]).includes(vertical)
    ? vertical
    : null;
}

export function sanitizeVerticals(
  verticals: readonly string[] | null | undefined,
): PlannerVertical[] {
  if (!verticals) {
    return [];
  }
  const grantable = new Set<string>(PLANNER_VERTICAL_ORDER);
  return [
    ...new Set(
      verticals.filter((vertical): vertical is PlannerVertical =>
        grantable.has(vertical),
      ),
    ),
  ];
}

/** Concrete permission key for a capability, expanded for a planner vertical. */
export function permissionForCapability(
  capabilityId: string,
  vertical?: PlannerVertical,
): string {
  const definition = CAPABILITY_BY_ID.get(capabilityId);
  if (!definition) {
    return capabilityId;
  }
  if (!definition.verticalScoped) {
    return capabilityId;
  }
  if (!vertical) {
    throw new Error(
      `Planner capability "${capabilityId}" requires a planner vertical`,
    );
  }
  return `planner.${vertical}.${capabilityId.slice("planner.".length)}`;
}

export function expandCapabilities(
  capabilities: readonly string[],
  verticals: readonly PlannerVertical[],
): string[] {
  const permissions = new Set<string>();
  const granted = sanitizeVerticals(verticals);

  for (const capabilityId of capabilities) {
    const definition = CAPABILITY_BY_ID.get(capabilityId);
    if (!definition || definition.superAdminOnly) {
      continue;
    }
    if (definition.verticalScoped) {
      for (const vertical of granted) {
        permissions.add(permissionForCapability(capabilityId, vertical));
      }
    } else {
      permissions.add(capabilityId);
    }
  }

  return [...permissions];
}

export function permissionMatches(
  granted: string,
  required: string,
): boolean {
  if (granted === "*" || granted === required) {
    return true;
  }
  if (granted.endsWith(".*")) {
    const prefix = granted.slice(0, -2);
    return required.startsWith(`${prefix}.`);
  }
  return false;
}

export function hasPermission(
  permissions: readonly string[] | ReadonlySet<string> | undefined | null,
  required: string,
): boolean {
  if (!permissions) {
    return false;
  }
  for (const granted of permissions) {
    if (permissionMatches(granted, required)) {
      return true;
    }
  }
  return false;
}

const ASSIGNABLE_PERMISSIONS = new Set<string>(
  CAPABILITY_DEFINITIONS.filter((definition) => !definition.superAdminOnly)
    .flatMap((definition) =>
      definition.verticalScoped
        ? PLANNER_VERTICAL_ORDER.map((vertical) =>
            permissionForCapability(definition.id, vertical),
          )
        : [definition.id],
    )
    .filter((permission) => permission !== "account.read"),
);

/** True for a concrete permission key that can be granted or denied to a user. */
export function isAssignablePermission(permission: string): boolean {
  if (permission.endsWith(".*")) {
    const prefix = `${permission.slice(0, -2)}.`;
    for (const candidate of ASSIGNABLE_PERMISSIONS) {
      if (candidate.startsWith(prefix)) {
        return true;
      }
    }
    return false;
  }
  return ASSIGNABLE_PERMISSIONS.has(permission);
}

export function normalizeOverrides(
  overrides: readonly PermissionOverride[] | undefined | null,
): PermissionOverride[] {
  if (!overrides) {
    return [];
  }
  const seen = new Map<string, PermissionEffect>();
  for (const override of overrides) {
    if (
      typeof override.permission !== "string" ||
      !isAssignablePermission(override.permission)
    ) {
      continue;
    }
    if (override.effect !== "allow" && override.effect !== "deny") {
      continue;
    }
    // Deny wins when the same key is submitted twice.
    const previous = seen.get(override.permission);
    seen.set(
      override.permission,
      previous === "deny" ? "deny" : override.effect,
    );
  }
  return [...seen.entries()].map(([permission, effect]) => ({
    permission,
    effect,
  }));
}

export type ViewerAccessInput = {
  role: string;
  status: string;
  verticals: readonly string[] | null | undefined;
  /** Role template capabilities loaded from the database. */
  roleCapabilities?: Partial<Record<string, readonly string[]>> | null;
  /** Per-user allow/deny overrides loaded from the database. */
  overrides?: readonly PermissionOverride[] | null;
};

/**
 * Resolves a viewer into concrete permission keys understood by
 * `src/lib/routes/access.ts`.
 *
 * Hard gates:
 * - pending/suspended accounts only get `account.read`.
 * - active super admins always get wildcard `*`.
 * - planner permissions only exist inside granted verticals.
 * - `account.read` and super-admin-only user management cannot be granted or
 *   denied through overrides.
 */
export function resolveViewerPermissions(input: ViewerAccessInput): string[] {
  if (input.status !== "active") {
    return ["account.read"];
  }

  if (input.role === "super_admin") {
    return ["*"];
  }

  const verticals = sanitizeVerticals(input.verticals);
  const role = (MANAGED_ROLES as readonly string[]).includes(input.role)
    ? (input.role as ManagedRole)
    : "planner";
  const capabilities =
    input.roleCapabilities?.[role] ?? DEFAULT_ROLE_CAPABILITIES[role];
  const permissions = new Set(expandCapabilities(capabilities, verticals));
  permissions.add("account.read");

  const overrides = normalizeOverrides(input.overrides);

  for (const override of overrides) {
    if (override.effect !== "allow") {
      continue;
    }
    if (isPlannerPermission(override.permission)) {
      const vertical = plannerVerticalForPermission(override.permission);
      if (!vertical || !verticals.includes(vertical)) {
        continue;
      }
    }
    permissions.add(override.permission);
  }

  for (const override of overrides) {
    if (override.effect !== "deny" || override.permission === "account.read") {
      continue;
    }
    for (const permission of [...permissions]) {
      if (
        permission === override.permission ||
        (override.permission.endsWith(".*") &&
          permissionMatches(override.permission, permission))
      ) {
        permissions.delete(permission);
      }
    }
  }

  return [...permissions];
}

/** Convenience resolution with code-default role templates and no overrides. */
export function defaultViewerPermissions(input: {
  role: string;
  status: string;
  verticals?: readonly string[] | null;
}): string[] {
  return resolveViewerPermissions({
    role: input.role,
    status: input.status,
    verticals: input.verticals ?? [],
  });
}

export function getCapabilitySections(): CapabilitySection[] {
  const sections: CapabilitySection[] = [];
  const option = (definition: CapabilityDefinition): CapabilityOption => ({
    id: definition.id,
    label: definition.label,
    description: definition.description,
    verticalScoped: definition.verticalScoped,
    superAdminOnly: definition.superAdminOnly,
    alwaysGranted: definition.alwaysGranted,
  });
  const byId = (id: string) => CAPABILITY_BY_ID.get(id);

  sections.push({
    id: "planner-access",
    label: "Planner access",
    description:
      "Planner capabilities apply only inside the planner verticals granted to the user.",
    area: "planner",
    options: ["planner.access"]
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  sections.push({
    id: "planner-steps",
    label: "Planner steps — view and edit",
    area: "planner",
    options: PLANNER_STEP_ROUTE_IDS.flatMap((step) => {
      const ids = [
        `planner.step.${step}`,
        ...PLANNER_STEP_EDITS[step].map((edit) => edit.id),
      ];
      return ids
        .map(byId)
        .filter(
          (definition): definition is CapabilityDefinition =>
            Boolean(definition),
        )
        .map(option);
    }),
  });

  sections.push({
    id: "planner-summary",
    label: "Summary tabs",
    area: "planner",
    options: PLANNER_SUMMARY_TAB_IDS.map((tab) => `planner.summary.${tab}`)
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  sections.push({
    id: "planner-actions",
    label: "Planner actions and action plan",
    area: "planner",
    options: [
      ...PLANNER_ACTION_ROUTE_IDS.map((action) => `planner.action.${action}`),
      "planner.action-plan.edit",
      "planner.action-plan.export",
    ]
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  sections.push({
    id: "planner-comments",
    label: "Comments (next phase)",
    description: "Reserved for shared-plan review comments.",
    area: "comments",
    options: [
      "planner.comments.add",
      "planner.comments.delete",
      "planner.comments.resolve",
    ]
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  sections.push({
    id: "admin-overview",
    label: "Admin dashboard and saved plans",
    area: "admin",
    options: [
      "admin.overview.read",
      "admin.plans.read",
      "admin.plans.update",
      "admin.plans.delete",
    ]
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  for (const key of ADMIN_ENTITY_KEYS) {
    sections.push({
      id: `admin-entity-${key}`,
      label: ADMIN_ENTITY_LABELS[key],
      area: "admin",
      options: [
        `admin.entity.${key}.read`,
        `admin.entity.${key}.create`,
        `admin.entity.${key}.update`,
        `admin.entity.${key}.delete`,
      ]
        .map(byId)
        .filter(
          (definition): definition is CapabilityDefinition =>
            Boolean(definition),
        )
        .map(option),
    });
  }

  sections.push({
    id: "admin-users",
    label: "Users, invitations and role templates (super admin only)",
    area: "admin",
    options: [
      "admin.users.read",
      "admin.users.update",
      "admin.users.invite",
      "admin.roles.read",
      "admin.roles.update",
    ]
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  sections.push({
    id: "general",
    label: "Account and exports",
    area: "general",
    options: ["account.read", "api.plans.pdf"]
      .map(byId)
      .filter((definition): definition is CapabilityDefinition => Boolean(definition))
      .map(option),
  });

  return sections;
}

export type PlannerCapabilities = {
  access: boolean;
  steps: Record<PlannerStepRouteId, boolean>;
  edit: {
    site: boolean;
    floors: boolean;
    rooms: boolean;
    roomsAdd: boolean;
    roomsRemove: boolean;
    staffing: boolean;
    fitout: boolean;
  };
  summary: Record<PlannerSummaryTabId, boolean>;
  actions: Record<PlannerActionRouteId, boolean>;
  actionPlanEdit: boolean;
  actionPlanExport: boolean;
};

/** Serialisable capability map handed from the server shell to the planner UI. */
export function getPlannerCapabilities(
  permissions: readonly string[],
  vertical: PlannerVertical,
): PlannerCapabilities {
  const allows = (capabilityId: string) =>
    hasPermission(permissions, permissionForCapability(capabilityId, vertical));

  const steps = {} as Record<PlannerStepRouteId, boolean>;
  for (const step of PLANNER_STEP_ROUTE_IDS) {
    steps[step] = allows(`planner.step.${step}`);
  }

  const summary = {} as Record<PlannerSummaryTabId, boolean>;
  for (const tab of PLANNER_SUMMARY_TAB_IDS) {
    summary[tab] = allows(`planner.summary.${tab}`);
  }

  const actions = {} as Record<PlannerActionRouteId, boolean>;
  for (const action of PLANNER_ACTION_ROUTE_IDS) {
    actions[action] = allows(`planner.action.${action}`);
  }

  return {
    access: allows("planner.access"),
    steps,
    edit: {
      site: allows("planner.step.site.edit"),
      floors: allows("planner.step.floors.edit"),
      rooms: allows("planner.step.rooms.edit"),
      roomsAdd: allows("planner.step.rooms.add"),
      roomsRemove: allows("planner.step.rooms.remove"),
      staffing: allows("planner.step.staffing.edit"),
      fitout: allows("planner.step.fitout.edit"),
    },
    summary,
    actions,
    actionPlanEdit: allows("planner.action-plan.edit"),
    actionPlanExport: allows("planner.action-plan.export"),
  };
}

/** Full-edit capabilities for tests and fallbacks. */
export function allPlannerCapabilities(): PlannerCapabilities {
  const steps = {} as Record<PlannerStepRouteId, boolean>;
  for (const step of PLANNER_STEP_ROUTE_IDS) {
    steps[step] = true;
  }
  const summary = {} as Record<PlannerSummaryTabId, boolean>;
  for (const tab of PLANNER_SUMMARY_TAB_IDS) {
    summary[tab] = true;
  }
  const actions = {} as Record<PlannerActionRouteId, boolean>;
  for (const action of PLANNER_ACTION_ROUTE_IDS) {
    actions[action] = true;
  }
  return {
    access: true,
    steps,
    edit: {
      site: true,
      floors: true,
      rooms: true,
      roomsAdd: true,
      roomsRemove: true,
      staffing: true,
      fitout: true,
    },
    summary,
    actions,
    actionPlanEdit: true,
    actionPlanExport: true,
  };
}

/** View-only capabilities used when a legacy caller has no capability map. */
export function readOnlyPlannerCapabilities(): PlannerCapabilities {
  const steps = {} as Record<PlannerStepRouteId, boolean>;
  for (const step of PLANNER_STEP_ROUTE_IDS) {
    steps[step] = true;
  }
  const summary = {} as Record<PlannerSummaryTabId, boolean>;
  for (const tab of PLANNER_SUMMARY_TAB_IDS) {
    summary[tab] = true;
  }
  const actions = {} as Record<PlannerActionRouteId, boolean>;
  for (const action of PLANNER_ACTION_ROUTE_IDS) {
    actions[action] = false;
  }
  return {
    access: true,
    steps,
    edit: {
      site: false,
      floors: false,
      rooms: false,
      roomsAdd: false,
      roomsRemove: false,
      staffing: false,
      fitout: false,
    },
    summary,
    actions,
    actionPlanEdit: false,
    actionPlanExport: false,
  };
}
