"use client";

import { useActionState, useEffect, useState } from "react";

import { submitReviewRequest } from "@/app/contact/actions";
import {
  initialReviewRequestFormState,
  reviewRequestTopics,
  type ReviewRequestField,
} from "@/lib/review-request";

const fieldClassName =
  "w-full rounded-xl border border-input bg-background px-3.5 py-2.5 text-sm outline-none transition focus-visible:border-brand focus-visible:ring-2 focus-visible:ring-brand/25";

const labelClassName = "block text-sm font-medium";

const fieldOrder: ReviewRequestField[] = [
  "name",
  "email",
  "facility",
  "topic",
  "message",
];

function describedBy(...ids: Array<string | undefined>) {
  const value = ids.filter(Boolean).join(" ");
  return value || undefined;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) {
    return null;
  }

  return (
    <p id={id} className="text-xs text-crit">
      {message}
    </p>
  );
}

export function ContactForm() {
  const [formKey, setFormKey] = useState(0);

  return (
    <ReviewRequestForm
      key={formKey}
      onReset={() => setFormKey((key) => key + 1)}
    />
  );
}

function ReviewRequestForm({ onReset }: { onReset: () => void }) {
  const [state, formAction, pending] = useActionState(
    submitReviewRequest,
    initialReviewRequestFormState,
  );

  const errors = state.fieldErrors;
  const errorEntries = Object.entries(errors ?? {}) as [
    ReviewRequestField,
    string,
  ][];

  useEffect(() => {
    if (state.status === "success") {
      document.getElementById("review-request-success")?.focus();
      return;
    }

    if (state.status !== "error") {
      return;
    }

    const firstInvalidField = fieldOrder.find((field) => errors?.[field]);
    const target = firstInvalidField
      ? document.getElementById(firstInvalidField)
      : document.getElementById("form-error-summary");

    target?.focus();
  }, [errors, state]);

  if (state.status === "success") {
    return (
      <div
        id="review-request-success"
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
          Send another message
        </button>
      </div>
    );
  }

  return (
    <form
      action={formAction}
      noValidate
      aria-busy={pending}
      className="space-y-5 rounded-2xl border border-border bg-card p-6"
    >
      {state.status === "error" ? (
        <div
          id="form-error-summary"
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

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="name">
          Full name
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
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          maxLength={254}
          autoComplete="email"
          aria-invalid={errors?.email ? true : undefined}
          aria-describedby={describedBy(
            "email-hint",
            errors?.email && "email-error",
          )}
          className={fieldClassName}
          placeholder="joe@example.com"
        />
        <p id="email-hint" className="text-xs text-muted-foreground">
          We only use this to reply to your request.
        </p>
        <FieldError id="email-error" message={errors?.email} />
      </div>

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="facility">
          Facility or site <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id="facility"
          name="facility"
          type="text"
          maxLength={160}
          autoComplete="organization"
          aria-invalid={errors?.facility ? true : undefined}
          aria-describedby={describedBy(
            "facility-hint",
            errors?.facility && "facility-error",
          )}
          className={fieldClassName}
          placeholder="Northside General Hospital"
        />
        <p id="facility-hint" className="text-xs text-muted-foreground">
          A site name or city is enough.
        </p>
        <FieldError id="facility-error" message={errors?.facility} />
      </div>

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="topic">
          What is this about?
        </label>
        <select
          id="topic"
          name="topic"
          aria-invalid={errors?.topic ? true : undefined}
          aria-describedby={describedBy(errors?.topic && "topic-error")}
          className={fieldClassName}
        >
          {reviewRequestTopics.map((topic) => (
            <option key={topic.value} value={topic.value}>
              {topic.label}
            </option>
          ))}
        </select>
        <FieldError id="topic-error" message={errors?.topic} />
      </div>

      <div className="space-y-1.5">
        <label className={labelClassName} htmlFor="message">
          Message
        </label>
        <textarea
          id="message"
          name="message"
          rows={5}
          required
          minLength={10}
          maxLength={4_000}
          aria-invalid={errors?.message ? true : undefined}
          aria-describedby={describedBy(
            "message-hint",
            errors?.message && "message-error",
          )}
          className={`${fieldClassName} resize-y`}
          placeholder="Describe the site, the constraint you are hitting and the timeline you are working to."
        />
        <p id="message-hint" className="text-xs text-muted-foreground">
          Include the site, the constraint and your timeline. 10–4,000
          characters.
        </p>
        <FieldError id="message-error" message={errors?.message} />
      </div>

      <div className="hidden" aria-hidden="true">
        <label htmlFor="website">Website</label>
        <input
          id="website"
          name="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
        />
      </div>

      <button
        type="submit"
        disabled={pending}
        className="inline-flex w-full items-center justify-center rounded-full bg-brand px-4 py-2.5 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send message"}
      </button>

      <div className="space-y-2 text-xs leading-5 text-muted-foreground">
        <p>
          Your request is saved for the planning office. We usually reply within
          two business days. We use your details only to respond to this
          request and do not add you to a marketing list.
        </p>
        <p>
          Please do not include patient names or other identifiable health
          information.
        </p>
      </div>
    </form>
  );
}
