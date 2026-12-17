import type { ReactNode } from "react";

/** Shared types for the hand-rolled admin dashboard. */

export type AdminGroup =
  | "Portfolio"
  | "Planner catalog"
  | "Services"
  | "Staffing"
  | "Inbox";

export type AdminOption = {
  value: string;
  label: string;
};

export type AdminFieldType =
  | "text"
  | "textarea"
  | "integer"
  | "decimal"
  | "money"
  | "boolean"
  | "select"
  | "multiselect"
  | "list"
  | "date"
  | "setup";

export interface AdminField {
  /** FormData key and the property name in the entity values record. */
  name: string;
  label: string;
  type: AdminFieldType;
  required?: boolean;
  /** Display only. Never submitted and never validated. */
  readOnly?: boolean;
  /** Editable on create, fixed after that (ids, vertical). */
  readOnlyOnEdit?: boolean;
  /** Hidden when the selected planner is hospitality. */
  healthcareOnly?: boolean;
  help?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  maxLength?: number;
  options?: AdminOption[];
  /** Section heading in the form. */
  group?: string;
  /** Suffix hint, for example "USD" or "m²". */
  unit?: string;
  rows?: number;
  /** Render side by side with the next field on wide screens. */
  half?: boolean;
}

export type SetupRow = {
  assetId: string;
  quantity: number;
};

/** Values held by the controlled form. */
export type AdminFormValue = string | boolean | string[] | SetupRow[];
export type AdminFormValues = Record<string, AdminFormValue>;

/** Parsed values passed to entity create/update functions. */
export type AdminValues = Record<string, unknown>;

export type AdminListParams = {
  page: number;
  pageSize: number;
  q: string;
  filters: Record<string, string>;
};

export type AdminRow = Record<string, unknown>;

export type AdminColumn = {
  key: string;
  label: string;
  align?: "left" | "right";
  cell: (row: AdminRow) => ReactNode;
};

export type AdminFilter = {
  name: string;
  label: string;
  options: AdminOption[];
};

export type AdminEntity = {
  key: string;
  label: string;
  singular: string;
  group: AdminGroup;
  /** Primary key field name. */
  idField: string;
  columns: AdminColumn[];
  loadFields: () => Promise<AdminField[]>;
  loadFilters?: () => Promise<AdminFilter[]>;
  defaults?: AdminFormValues;
  searchPlaceholder?: string;
  pageSize?: number;
  allowCreate?: boolean;
  allowEdit?: boolean;
  allowRemove?: boolean;
  /** Shown above the list and form for this entity. */
  note?: string;
  /** Shown on catalog screens that `npm run db:seed` replaces. */
  resettable?: boolean;
  list: (params: AdminListParams) => Promise<{
    rows: AdminRow[];
    total: number;
  }>;
  get: (id: string) => Promise<AdminFormValues | null>;
  create?: (values: AdminValues) => Promise<string>;
  update?: (id: string, values: AdminValues) => Promise<string>;
  /** Delete the row and return the cache tags to refresh. */
  remove?: (id: string) => Promise<string[]>;
  /** Cross-field checks that need more than one value. */
  validate?: (values: AdminValues) => Record<string, string>;
  /** Cache tags to refresh after create/update/delete. */
  cacheTags: (values: AdminValues) => string[];
};

export type AdminFormState = {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Record<string, string>;
};

export const initialAdminFormState: AdminFormState = {
  status: "idle",
  message: "",
};

/** Setup asset passed to the room setup editor. */
export type SetupAsset = {
  id: string;
  name: string;
  vertical: string;
  category: string;
  categoryLabel: string;
  roomCategories: string[];
  appliesToAllRooms: boolean;
};
