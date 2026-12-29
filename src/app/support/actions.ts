"use server";

import { createSupportRequest } from "@/lib/data";
import {
  detectImageMimeType,
  SUPPORT_ATTACHMENT_LIMITS,
  supportPlannerAreaOptions,
  supportRequestTypeOptions,
  type SupportRequestField,
  type SupportRequestFormState,
} from "@/lib/support-request";
import type { SupportAttachmentInput } from "@/lib/types";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LIMITS = {
  name: 120,
  email: 254,
  facility: 160,
  subject: 160,
  message: 4_000,
} as const;

const MIN_MESSAGE_LENGTH = 10;

const SUCCESS_MESSAGE =
  "Thanks — your support request has been received. The admin team will review it and reply by email.";

const HONEYPOT_SUCCESS_MESSAGE =
  "Thanks — your support request has been received.";

function readText(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value.trim() : "";
}

function megabytes(bytes: number): string {
  return (bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "");
}

function sanitizeFileName(raw: string, index: number): string {
  const base = raw.split(/[\\/]/).pop() ?? "";
  const cleaned = base
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/[^A-Za-z0-9._ ()-]+/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^\.+/, "")
    .trim()
    .slice(0, 120);

  if (!cleaned || !/[A-Za-z0-9]/.test(cleaned)) {
    return `screenshot-${index + 1}`;
  }

  return cleaned;
}

async function parseAttachments(formData: FormData): Promise<{
  attachments: SupportAttachmentInput[];
  error?: string;
}> {
  const values = formData.getAll("attachments");
  const files = values
    .filter((value): value is File => value instanceof File)
    .filter((file) => file.name !== "" || file.size > 0);

  if (files.length > SUPPORT_ATTACHMENT_LIMITS.maxFiles) {
    return {
      attachments: [],
      error: `Attach at most ${SUPPORT_ATTACHMENT_LIMITS.maxFiles} screenshots.`,
    };
  }

  let totalBytes = 0;
  const attachments: SupportAttachmentInput[] = [];

  for (const [index, file] of files.entries()) {
    if (file.size === 0) {
      return {
        attachments: [],
        error: "One of the screenshots is empty. Remove it and try again.",
      };
    }

    if (file.size > SUPPORT_ATTACHMENT_LIMITS.maxFileBytes) {
      return {
        attachments: [],
        error: `Each screenshot must be ${megabytes(SUPPORT_ATTACHMENT_LIMITS.maxFileBytes)} MB or smaller.`,
      };
    }

    if (totalBytes + file.size > SUPPORT_ATTACHMENT_LIMITS.maxTotalBytes) {
      return {
        attachments: [],
        error: `Screenshots can total at most ${megabytes(SUPPORT_ATTACHMENT_LIMITS.maxTotalBytes)} MB.`,
      };
    }

    let bytes: Uint8Array;

    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      return {
        attachments: [],
        error: "One of the screenshots could not be read. Try attaching it again.",
      };
    }

    const mimeType = detectImageMimeType(bytes);

    if (!mimeType) {
      return {
        attachments: [],
        error:
          "Screenshots must be PNG, JPEG or WebP images. SVG and HTML files are not accepted.",
      };
    }

    totalBytes += bytes.byteLength;
    attachments.push({
      fileName: sanitizeFileName(file.name, index),
      mimeType,
      sizeBytes: bytes.byteLength,
      data: bytes,
    });
  }

  return { attachments };
}

export async function submitSupportRequest(
  _previousState: SupportRequestFormState,
  formData: FormData,
): Promise<SupportRequestFormState> {
  // Honeypot: real users never fill this hidden field. Return success without
  // writing so bots do not learn that the submission was rejected.
  if (readText(formData, "website")) {
    return {
      status: "success",
      message: HONEYPOT_SUCCESS_MESSAGE,
    };
  }

  const name = readText(formData, "name");
  const email = readText(formData, "email");
  const facility = readText(formData, "facility");
  const rawPlannerArea = readText(formData, "plannerArea");
  const rawRequestType = readText(formData, "requestType");
  const subject = readText(formData, "subject");
  const message = readText(formData, "message");

  const plannerArea = supportPlannerAreaOptions.find(
    (option) => option.value === rawPlannerArea,
  )?.value;
  const requestType = supportRequestTypeOptions.find(
    (option) => option.value === rawRequestType,
  )?.value;

  const fieldErrors: Partial<Record<SupportRequestField, string>> = {};

  if (!name) {
    fieldErrors.name = "Enter your full name.";
  } else if (name.length > LIMITS.name) {
    fieldErrors.name = `Keep your name under ${LIMITS.name} characters.`;
  }

  if (!email) {
    fieldErrors.email = "Enter your email address.";
  } else if (email.length > LIMITS.email) {
    fieldErrors.email = `Keep your email under ${LIMITS.email} characters.`;
  } else if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = "Enter a valid email address.";
  }

  if (facility.length > LIMITS.facility) {
    fieldErrors.facility = `Keep the facility name under ${LIMITS.facility} characters.`;
  }

  if (!plannerArea) {
    fieldErrors.plannerArea = "Choose which planner area this is about.";
  }

  if (!requestType) {
    fieldErrors.requestType = "Choose the type of request.";
  }

  if (!subject) {
    fieldErrors.subject = "Add a short subject.";
  } else if (subject.length > LIMITS.subject) {
    fieldErrors.subject = `Keep the subject under ${LIMITS.subject} characters.`;
  }

  if (!message) {
    fieldErrors.message = "Tell us what you need help with.";
  } else if (message.length < MIN_MESSAGE_LENGTH) {
    fieldErrors.message = `Add at least ${MIN_MESSAGE_LENGTH} characters of detail.`;
  } else if (message.length > LIMITS.message) {
    fieldErrors.message = `Keep the details under ${LIMITS.message} characters.`;
  }

  const { attachments, error: attachmentError } =
    await parseAttachments(formData);

  if (attachmentError) {
    fieldErrors.attachments = attachmentError;
  }

  if (
    !plannerArea ||
    !requestType ||
    Object.keys(fieldErrors).length > 0
  ) {
    return {
      status: "error",
      message: "Please check the highlighted fields and try again.",
      fieldErrors,
    };
  }

  try {
    await createSupportRequest({
      name,
      email,
      facility: facility || null,
      plannerArea,
      requestType,
      subject,
      message,
      attachments,
    });
  } catch (error) {
    console.error("Failed to save support request:", error);
    return {
      status: "error",
      message:
        "Something went wrong while saving your support request. Please try again.",
    };
  }

  return {
    status: "success",
    message: SUCCESS_MESSAGE,
  };
}
