"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type FormEvent,
} from "react";

import { submitSupportRequest } from "@/app/support/actions";
import {
  initialSupportRequestFormState,
  SUPPORT_ATTACHMENT_ACCEPTED_MIME_TYPES,
  SUPPORT_ATTACHMENT_LIMITS,
  supportPlannerAreaOptions,
  supportRequestFieldOrder,
  supportRequestTypeOptions,
  type SupportRequestField,
} from "@/lib/support-request";

const fieldClassName =
  "w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25";

const labelClassName = "block text-sm font-medium";

const MAX_ATTACHMENTS = SUPPORT_ATTACHMENT_LIMITS.maxFiles;

function describedBy(...ids: Array<string | undefined>) {
  const value = ids.filter(Boolean).join(" ");
  return value || undefined;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-xs text-crit" role="alert">
      {message}
    </p>
  );
}

export function SupportForm() {
  const [formKey, setFormKey] = useState(0);

  return (
    <SupportRequestForm
      key={formKey}
      onReset={() => setFormKey((key) => key + 1)}
    />
  );
}

function SupportRequestForm({ onReset }: { onReset: () => void }) {
  const [state, formAction, actionPending] = useActionState(
    submitSupportRequest,
    initialSupportRequestFormState,
  );
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;
  const [files, setFiles] = useState<Array<File | null>>(
    Array.from({ length: MAX_ATTACHMENTS }, () => null),
  );
  const [fileErrors, setFileErrors] = useState<Array<string | undefined>>(
    Array.from({ length: MAX_ATTACHMENTS }, () => undefined),
  );
  const fileInputs = useRef<Array<HTMLInputElement | null>>([]);

  const errors = state.fieldErrors;
  const errorEntries = Object.entries(errors ?? {}) as [
    SupportRequestField,
    string,
  ][];

  useEffect(() => {
    if (state.status === "success") {
      document.getElementById("support-request-success")?.focus();
      return;
    }

    if (state.status !== "error") {
      return;
    }

    const firstInvalidField = supportRequestFieldOrder.find(
      (field) => errors?.[field],
    );
    const target = firstInvalidField
      ? document.getElementById(firstInvalidField)
      : document.getElementById("support-form-error");

    target?.focus();
  }, [errors, state]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    // Dispatch the action ourselves instead of using <form action={...}> so
    // React does not reset uncontrolled fields and selected files on a
    // validation error. Users keep everything they typed while fixing the
    // highlighted fields.
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    // Keep the submitted files in sync with the preview state so a removed
    // screenshot is never sent and the files shown are exactly what is kept.
    formData.delete("attachments");
    for (const file of files) {
      if (file) {
        formData.append("attachments", file);
      }
    }
    startTransition(() => {
      formAction(formData);
    });
  }

  function clearFile(index: number) {
    const input = fileInputs.current[index];
    if (input) {
      input.value = "";
    }

    setFiles((current) =>
      current.map((file, position) => (position === index ? null : file)),
    );
    setFileErrors((current) =>
      current.map((error, position) =>
        position === index ? undefined : error,
      ),
    );
  }

  function handleFileChange(index: number, file: File | null) {
    if (!file) {
      clearFile(index);
      return;
    }

    const input = fileInputs.current[index];
    const reject = (message: string) => {
      if (input) {
        input.value = "";
      }
      setFiles((current) =>
        current.map((currentFile, position) =>
          position === index ? null : currentFile,
        ),
      );
      setFileErrors((current) =>
        current.map((currentError, position) =>
          position === index ? message : currentError,
        ),
      );
    };

    if (
      file.type &&
      !(SUPPORT_ATTACHMENT_ACCEPTED_MIME_TYPES as readonly string[]).includes(
        file.type,
      )
    ) {
      reject("Attach PNG, JPEG or WebP images only.");
      return;
    }

    if (file.size === 0) {
      reject("This file is empty. Choose another screenshot.");
      return;
    }

    if (file.size > SUPPORT_ATTACHMENT_LIMITS.maxFileBytes) {
      reject("Each screenshot must be 1.5 MB or smaller.");
      return;
    }

    const otherBytes = files.reduce<number>(
      (total, currentFile, position) =>
        position === index || !currentFile
          ? total
          : total + currentFile.size,
      0,
    );

    if (otherBytes + file.size > SUPPORT_ATTACHMENT_LIMITS.maxTotalBytes) {
      reject("The two screenshots can total at most 3 MB.");
      return;
    }

    setFiles((current) =>
      current.map((currentFile, position) =>
        position === index ? file : currentFile,
      ),
    );
    setFileErrors((current) =>
      current.map((currentError, position) =>
        position === index ? undefined : currentError,
      ),
    );
  }

  if (state.status === "success") {
    return (
      <div
        id="support-request-success"
        role="status"
        tabIndex={-1}
        className="flex h-full flex-col items-center justify-center gap-4 rounded-2xl border border-border bg-card p-8 text-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <p className="text-lg font-semibold">Request received</p>
        <p className="max-w-sm text-sm leading-6 text-muted-foreground">
          {state.message}
        </p>
        <button
          type="button"
          onClick={onReset}
          className="rounded-full border border-border px-4 py-2 text-sm font-semibold transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          Send another request
        </button>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-busy={pending}
      className="space-y-5 rounded-2xl border border-border bg-card p-6"
    >
      {state.status === "error" ? (
        <div
          id="support-form-error"
          role="alert"
          tabIndex={-1}
          className="rounded-xl border border-crit/30 bg-crit/10 px-3.5 py-3 text-sm text-crit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crit"
        >
          <p className="font-medium">{state.message}</p>
          {errorEntries.length > 0 ? (
            <ul className="mt-2 list-disc space-y-1 pl-5">
              {errorEntries.map(([field, message]) => (
                <li key={field}>
                  <a
                    href={`#${field}`}
                    className="underline underline-offset-2 hover:no-underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-crit"
                  >
                    {message}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <div className="sr-only" aria-hidden="true">
        <label htmlFor="support-website">Website</label>
        <input
          id="support-website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className={labelClassName} htmlFor="name">
            Full name <span className="text-crit">*</span>
          </label>
          <input
            id="name"
            name="name"
            type="text"
            required
            maxLength={120}
            autoComplete="name"
            aria-invalid={errors?.name ? true : undefined}
            aria-describedby={describedBy(errors?.name && "name-error")}
            className={fieldClassName}
            placeholder="Joe Rivera"
          />
          <FieldError id="name-error" message={errors?.name} />
        </div>

        <div className="space-y-1.5">
          <label className={labelClassName} htmlFor="email">
            Email <span className="text-crit">*</span>
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            maxLength={254}
            autoComplete="email"
            aria-invalid={errors?.email ? true : undefined}
            aria-describedby={describedBy("email-hint", errors?.email && "email-error")}
            className={fieldClassName}
            placeholder="joe@example.com"
          />
          <p id="email-hint" className="text-xs text-muted-foreground">
            We only use this to reply to your request.
          </p>
          <FieldError id="email-error" message={errors?.email} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="facility">
          Facility or organisation{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id="facility"
          name="facility"
          type="text"
          maxLength={160}
          autoComplete="organization"
          aria-invalid={errors?.facility ? true : undefined}
          aria-describedby={describedBy(errors?.facility && "facility-error")}
          className={fieldClassName}
          placeholder="Northside General Hospital"
        />
        <FieldError id="facility-error" message={errors?.facility} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label className={labelClassName} htmlFor="plannerArea">
            Planner area <span className="text-crit">*</span>
          </label>
          <select
            id="plannerArea"
            name="plannerArea"
            required
            defaultValue=""
            aria-invalid={errors?.plannerArea ? true : undefined}
            aria-describedby={describedBy(
              errors?.plannerArea && "plannerArea-error",
            )}
            className={fieldClassName}
          >
            <option value="">Choose an area…</option>
            {supportPlannerAreaOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError id="plannerArea-error" message={errors?.plannerArea} />
        </div>

        <div className="space-y-1.5">
          <label className={labelClassName} htmlFor="requestType">
            Request type <span className="text-crit">*</span>
          </label>
          <select
            id="requestType"
            name="requestType"
            required
            defaultValue=""
            aria-invalid={errors?.requestType ? true : undefined}
            aria-describedby={describedBy(
              errors?.requestType && "requestType-error",
            )}
            className={fieldClassName}
          >
            <option value="">Choose a type…</option>
            {supportRequestTypeOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <FieldError id="requestType-error" message={errors?.requestType} />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="subject">
          Subject <span className="text-crit">*</span>
        </label>
        <input
          id="subject"
          name="subject"
          type="text"
          required
          maxLength={160}
          aria-invalid={errors?.subject ? true : undefined}
          aria-describedby={describedBy(errors?.subject && "subject-error")}
          className={fieldClassName}
          placeholder="Add an operating theatre service to the hospital planner"
        />
        <FieldError id="subject-error" message={errors?.subject} />
      </div>

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="message">
          Details <span className="text-crit">*</span>
        </label>
        <textarea
          id="message"
          name="message"
          required
          rows={6}
          maxLength={4000}
          aria-invalid={errors?.message ? true : undefined}
          aria-describedby={describedBy("message-hint", errors?.message && "message-error")}
          className={fieldClassName}
          placeholder="Tell us the planner step, the room, service or asset name, what you expected and what happened instead."
        />
        <p id="message-hint" className="text-xs text-muted-foreground">
          Include the exact room, service or asset name and the step you were
          on. Requests are reviewed and discussed before any change is made in
          the admin dashboard (10–4,000 characters).
        </p>
        <FieldError id="message-error" message={errors?.message} />
      </div>

      <fieldset
        id="attachments"
        tabIndex={-1}
        aria-describedby={describedBy(
          "attachments-hint",
          errors?.attachments && "attachments-error",
        )}
        className="rounded-xl border border-border bg-background/60 p-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
      >
        <legend className="px-1 text-sm font-medium">
          Screenshots{" "}
          <span className="font-normal text-muted-foreground">(optional)</span>
        </legend>
        <p id="attachments-hint" className="mt-1 text-xs text-muted-foreground">
          Up to 2 screenshots, PNG, JPEG or WebP, 1.5 MB each (3 MB total).
          Please crop to the relevant planner area.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {Array.from({ length: MAX_ATTACHMENTS }, (_, index) => {
            const file = files[index];
            const inputId = `attachments-${index}`;
            const errorId = `${inputId}-error`;

            return (
              <div key={inputId} className="space-y-1.5">
                <label
                  className="block text-xs font-medium text-muted-foreground"
                  htmlFor={inputId}
                >
                  Screenshot {index + 1}
                </label>
                <input
                  id={inputId}
                  ref={(element) => {
                    fileInputs.current[index] = element;
                  }}
                  name="attachments"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  aria-invalid={fileErrors[index] ? true : undefined}
                  aria-describedby={describedBy(
                    fileErrors[index] && errorId,
                  )}
                  onChange={(event) =>
                    handleFileChange(index, event.target.files?.[0] ?? null)
                  }
                  className="block w-full cursor-pointer rounded-lg border border-input bg-background text-xs text-muted-foreground file:mr-3 file:cursor-pointer file:rounded-l-lg file:border-0 file:bg-muted file:px-3 file:py-2 file:text-xs file:font-medium file:text-foreground hover:file:bg-muted/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                />
                <FieldError id={errorId} message={fileErrors[index]} />
                {file ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-border bg-card px-2.5 py-2 text-xs">
                    <span className="min-w-0 truncate text-foreground">
                      {file.name}{" "}
                      <span className="text-muted-foreground">
                        ({formatBytes(file.size)})
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => clearFile(index)}
                      className="shrink-0 rounded-full border border-border px-2 py-0.5 font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                      aria-label={`Remove screenshot ${index + 1}: ${file.name}`}
                    >
                      Remove
                    </button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
        <FieldError id="attachments-error" message={errors?.attachments} />
      </fieldset>

      <div className="rounded-xl border border-border bg-muted/40 px-3.5 py-3 text-xs leading-5 text-muted-foreground">
        <p className="font-semibold text-foreground">
          Keep patient and confidential data out of requests
        </p>
        <p className="mt-1">
          Do not include patient-identifiable information, clinical records,
          passwords or confidential documents in the description or screenshots.
          Support requests are visible only to admin accounts.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Fields marked <span className="text-crit">*</span> are required.
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50"
        >
          {pending ? "Sending…" : "Send support request"}
        </button>
      </div>
    </form>
  );
}
