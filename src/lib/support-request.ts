import type {
  SupportAttachmentMimeType,
  SupportPlannerArea,
  SupportRequestStatus,
  SupportRequestType,
} from "./types";

export const supportPlannerAreaOptions = [
  { value: "healthcare", label: "Hospital planner" },
  { value: "hospitality", label: "Hotel planner" },
  { value: "universities", label: "University planner" },
  { value: "account", label: "Account & access" },
  { value: "not-sure", label: "Not sure / other" },
] as const satisfies ReadonlyArray<{
  value: SupportPlannerArea;
  label: string;
}>;

export const supportRequestTypeOptions = [
  { value: "add-service", label: "Add a service" },
  {
    value: "edit-data",
    label: "Edit existing data (room, asset, service, staffing)",
  },
  {
    value: "explain-step",
    label: "Explain a planning step / how to use the planner",
  },
  { value: "account-access", label: "Account, sign-in or permissions" },
  { value: "error", label: "Error or unexpected result" },
  { value: "other", label: "Something else" },
] as const satisfies ReadonlyArray<{
  value: SupportRequestType;
  label: string;
}>;

export const supportRequestStatusOptions = [
  { value: "new", label: "New" },
  { value: "in-review", label: "In review" },
  { value: "approved", label: "Approved" },
  { value: "closed", label: "Closed" },
] as const satisfies ReadonlyArray<{
  value: SupportRequestStatus;
  label: string;
}>;

export const supportRequestPlannerAreaLabels: Record<string, string> =
  Object.fromEntries(
    supportPlannerAreaOptions.map((option) => [option.value, option.label]),
  );

export const supportRequestTypeLabels: Record<string, string> =
  Object.fromEntries(
    supportRequestTypeOptions.map((option) => [option.value, option.label]),
  );

export const supportRequestStatusLabels: Record<string, string> =
  Object.fromEntries(
    supportRequestStatusOptions.map((option) => [option.value, option.label]),
  );

export const SUPPORT_ATTACHMENT_ACCEPTED_MIME_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
] as const satisfies readonly SupportAttachmentMimeType[];

export const SUPPORT_ATTACHMENT_LIMITS = {
  maxFiles: 2,
  maxFileBytes: 1_572_864,
  maxTotalBytes: 3_145_728,
} as const;

export type SupportRequestField =
  | "name"
  | "email"
  | "facility"
  | "plannerArea"
  | "requestType"
  | "subject"
  | "message"
  | "attachments";

export const supportRequestFieldOrder: SupportRequestField[] = [
  "name",
  "email",
  "facility",
  "plannerArea",
  "requestType",
  "subject",
  "message",
  "attachments",
];

export interface SupportRequestFormState {
  status: "idle" | "success" | "error";
  message: string;
  fieldErrors?: Partial<Record<SupportRequestField, string>>;
}

export const initialSupportRequestFormState: SupportRequestFormState = {
  status: "idle",
  message: "",
};

function startsWithBytes(bytes: Uint8Array, signature: number[]): boolean {
  if (bytes.length < signature.length) {
    return false;
  }
  return signature.every((value, index) => bytes[index] === value);
}

/**
 * Detect an allowed image type from its magic bytes. Never trust the browser's
 * declared `File.type` alone: uploads such as SVG or HTML disguised as a PNG
 * must be rejected.
 */
export function detectImageMimeType(
  bytes: Uint8Array,
): SupportAttachmentMimeType | null {
  if (
    startsWithBytes(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  ) {
    return "image/png";
  }

  if (startsWithBytes(bytes, [0xff, 0xd8, 0xff])) {
    return "image/jpeg";
  }

  if (
    bytes.length >= 12 &&
    startsWithBytes(bytes, [0x52, 0x49, 0x46, 0x46]) &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }

  return null;
}
