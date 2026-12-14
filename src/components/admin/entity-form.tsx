"use client";

import Link from "next/link";
import { useActionState, useEffect, useMemo, useState } from "react";

import { saveRecordAction } from "@/app/admin/actions/record";
import { cn } from "@/lib/cn";
import { emptyValueForField } from "@/lib/admin/form";
import {
  initialAdminFormState,
  type AdminField,
  type AdminFormValue,
  type AdminFormValues,
  type SetupAsset,
  type SetupRow,
} from "@/lib/admin/types";

import { DeleteRecordForm } from "./delete-record-form";
import { RoomSetupEditor } from "./room-setup-editor";

const controlClassName =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand";
const invalidClassName = "border-crit";

function displayValue(value: AdminFormValue | undefined): string {
  if (Array.isArray(value)) {
    return value.length === 0 ? "—" : value.join(", ");
  }

  if (typeof value === "boolean") {
    return value ? "Yes" : "No";
  }

  return value ? String(value) : "—";
}

type Props = {
  entityKey: string;
  singular: string;
  fields: AdminField[];
  initialValues: AdminFormValues;
  mode: "create" | "edit";
  id?: string;
  listHref: string;
  allowRemove?: boolean;
  setupAssets?: SetupAsset[];
  recordLabel?: string;
};

export function EntityForm({
  entityKey,
  singular,
  fields,
  initialValues,
  mode,
  id,
  listHref,
  allowRemove,
  setupAssets,
  recordLabel,
}: Props) {
  const [values, setValues] = useState<AdminFormValues>(initialValues);
  const [state, formAction, pending] = useActionState(
    saveRecordAction,
    initialAdminFormState,
  );

  const errors = state.fieldErrors ?? {};
  const firstError = Object.keys(errors)[0];
  const vertical = String(values.vertical ?? "");

  useEffect(() => {
    if (state.status !== "error") {
      return;
    }

    const target = firstError
      ? document.getElementById(`field-${firstError}`)
      : document.getElementById("admin-form-error");

    target?.focus();
  }, [state, firstError]);

  const groups = useMemo(() => {
    const map = new Map<string, AdminField[]>();
    const visibleFields = fields.filter(
      (field) => !(field.healthcareOnly && vertical === "hospitality"),
    );

    for (const field of visibleFields) {
      const key = field.group ?? "Details";
      const list = map.get(key) ?? [];
      list.push(field);
      map.set(key, list);
    }

    return Array.from(map.entries());
  }, [fields, vertical]);

  function updateValue(name: string, value: AdminFormValue) {
    setValues((current) => {
      const next: AdminFormValues = { ...current, [name]: value };

      if (name === "vertical" && setupAssets) {
        const allowed = new Set(
          setupAssets
            .filter((asset) => asset.vertical === value)
            .map((asset) => asset.id),
        );
        const rows = current.recommendedSetup;

        if (Array.isArray(rows)) {
          next.recommendedSetup = (rows as SetupRow[]).filter((row) =>
            allowed.has(row.assetId),
          );
        }
      }

      return next;
    });
  }

  return (
    <div className="space-y-6">
      {state.status === "error" ? (
        <div
          id="admin-form-error"
          tabIndex={-1}
          role="alert"
          className="rounded-2xl border border-crit/40 bg-crit-soft px-4 py-3 text-sm text-crit"
        >
          <p className="font-semibold">{state.message}</p>
          {firstError ? (
            <ul className="mt-2 space-y-1">
              {Object.entries(errors).map(([name, message]) => (
                <li key={name}>
                  <a
                    href={`#field-${name}`}
                    className="underline underline-offset-2"
                  >
                    {message}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <form action={formAction} className="space-y-5" noValidate>
        <input type="hidden" name="__entity" value={entityKey} />
        <input type="hidden" name="__id" value={id ?? ""} />

        {groups.map(([group, groupFields]) => (
          <fieldset
            key={group}
            className="rounded-2xl border border-border bg-card p-4 sm:p-5"
          >
            <legend className="px-1 text-sm font-semibold text-foreground">
              {group}
            </legend>

            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              {groupFields.map((field) => {
                const value =
                  values[field.name] ?? emptyValueForField(field.type);

                return (
                  <FieldRow
                    key={field.name}
                    field={field}
                    value={value}
                    error={errors[field.name]}
                    mode={mode}
                    setupAssets={setupAssets}
                    vertical={vertical}
                    roomCategory={String(values.category ?? "")}
                    onChange={(next) => updateValue(field.name, next)}
                  />
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="sticky bottom-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card/95 px-4 py-3 shadow-sm backdrop-blur">
          <p className="text-xs text-muted-foreground">
            {mode === "create"
              ? `Create a new ${singular}.`
              : `Editing this ${singular}.`}
          </p>
          <div className="flex items-center gap-2">
            <Link
              href={listHref}
              className="inline-flex items-center justify-center rounded-full border border-border bg-background px-4 py-2 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={pending}
              className="inline-flex items-center justify-center rounded-full bg-brand px-4 py-2 text-sm font-semibold text-brand-foreground transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-40"
            >
              {pending
                ? "Saving…"
                : mode === "create"
                  ? `Create ${singular}`
                  : "Save changes"}
            </button>
          </div>
        </div>
      </form>

      {mode === "edit" && id && allowRemove ? (
        <section className="rounded-2xl border border-crit/30 bg-crit-soft/40 p-4 sm:p-5">
          <h2 className="text-sm font-semibold text-foreground">
            Delete this {singular}
          </h2>
          <p className="mt-1 max-w-2xl text-xs text-muted-foreground">
            Deletion is permanent. Related rows are removed by the database
            cascade where the schema defines one.
          </p>
          <div className="mt-3">
            <DeleteRecordForm
              entityKey={entityKey}
              id={id}
              label={`${singular} "${recordLabel ?? displayValue(values[fields[0]?.name])}"`}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function FieldRow({
  field,
  value,
  error,
  mode,
  setupAssets,
  vertical,
  roomCategory,
  onChange,
}: {
  field: AdminField;
  value: AdminFormValue;
  error?: string;
  mode: "create" | "edit";
  setupAssets?: SetupAsset[];
  vertical: string;
  roomCategory: string;
  onChange: (value: AdminFormValue) => void;
}) {
  const id = `field-${field.name}`;
  const hintId = field.help ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  const spanClassName = field.half ? "" : "sm:col-span-2";

  if (field.readOnly) {
    return (
      <div className={spanClassName}>
        <p className="text-[11px] font-medium text-muted-foreground">
          {field.label}
        </p>
        <p className="mt-1 whitespace-pre-wrap rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm text-foreground">
          {displayValue(value)}
        </p>
      </div>
    );
  }

  if (field.readOnlyOnEdit && mode === "edit") {
    return (
      <div className={spanClassName} id={id} tabIndex={-1}>
        <p className="text-[11px] font-medium text-muted-foreground">
          {field.label}
        </p>
        <p className="mt-1 rounded-lg border border-border bg-muted/40 px-3 py-2 font-mono text-xs text-muted-foreground">
          {displayValue(value)}
        </p>
        <input type="hidden" name={field.name} value={String(value)} />
        <p className="mt-1 text-xs text-muted-foreground">
          Fixed after create.
        </p>
      </div>
    );
  }

  if (field.type === "setup") {
    return (
      <div className={spanClassName} id={id} tabIndex={-1}>
        <p className="mb-1 text-[11px] font-medium text-muted-foreground">
          {field.label}
        </p>
        <RoomSetupEditor
          name={field.name}
          rows={(value as SetupRow[]) ?? []}
          assets={setupAssets ?? []}
          vertical={vertical}
          roomCategory={roomCategory}
          onChange={onChange}
        />
        <FieldHint hint={field.help} hintId={hintId} error={error} errorId={errorId} />
      </div>
    );
  }

  if (field.type === "boolean") {
    return (
      <div className={cn(spanClassName, "flex flex-col justify-end")}>
        <label className="flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 text-sm">
          <input
            id={id}
            name={field.name}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.target.checked)}
            aria-describedby={describedBy}
            className="size-4 rounded border-input text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
          />
          <span>{field.label}</span>
        </label>
        <FieldHint hint={field.help} hintId={hintId} error={error} errorId={errorId} />
      </div>
    );
  }

  const labelContent = (
    <>
      {field.label}
      {field.required ? <span className="text-crit"> *</span> : null}
      {field.unit ? (
        <span className="ml-1 font-normal text-muted-foreground/80">
          ({field.unit})
        </span>
      ) : null}
    </>
  );

  return (
    <div className={spanClassName}>
      {field.type === "multiselect" ? (
        <p
          id={`${id}-label`}
          className="mb-1 text-[11px] font-medium text-muted-foreground"
        >
          {labelContent}
        </p>
      ) : (
        <label
          htmlFor={id}
          className="mb-1 block text-[11px] font-medium text-muted-foreground"
        >
          {labelContent}
        </label>
      )}

      {field.type === "multiselect" ? (
        <fieldset
          id={id}
          tabIndex={-1}
          aria-labelledby={`${id}-label`}
          aria-describedby={describedBy}
          className="rounded-lg border border-border bg-background p-2"
        >
          <div className="grid max-h-56 gap-x-4 gap-y-1 overflow-y-auto sm:grid-cols-2">
            {field.options?.map((option) => {
              const selected: string[] = Array.isArray(value)
                ? (value as string[])
                : [];
              const checked = selected.includes(option.value);

              return (
                <label
                  key={option.value}
                  className="flex items-center gap-2 rounded px-1 py-0.5 text-xs text-foreground"
                >
                  <input
                    type="checkbox"
                    name={field.name}
                    value={option.value}
                    checked={checked}
                    onChange={(event) => {
                      const next = event.target.checked
                        ? [...selected, option.value]
                        : selected.filter((item) => item !== option.value);
                      onChange(next);
                    }}
                    className="size-4 rounded border-input text-brand focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ) : field.type === "select" ? (
        <select
          id={id}
          name={field.name}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(controlClassName, error && invalidClassName)}
        >
          {!field.required || String(value) === "" ? (
            <option value="">
              {field.required ? "Choose…" : "—"}
            </option>
          ) : null}
          {field.options?.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.type === "textarea" || field.type === "list" ? (
        <textarea
          id={id}
          name={field.name}
          rows={field.type === "list" ? 3 : (field.rows ?? 3)}
          value={
            Array.isArray(value) ? value.join("\n") : String(value ?? "")
          }
          onChange={(event) =>
            onChange(
              field.type === "list"
                ? event.target.value.split(/\r?\n/)
                : event.target.value,
            )
          }
          placeholder={field.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(controlClassName, error && invalidClassName)}
        />
      ) : field.type === "date" ? (
        <input
          id={id}
          name={field.name}
          type="date"
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(controlClassName, error && invalidClassName)}
        />
      ) : field.type === "integer" ||
        field.type === "money" ||
        field.type === "decimal" ? (
        <input
          id={id}
          name={field.name}
          type="number"
          inputMode="decimal"
          step={
            field.type === "money"
              ? "0.01"
              : field.type === "decimal"
                ? "0.1"
                : "1"
          }
          min={field.type === "money" ? 0 : field.min}
          max={field.max}
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(controlClassName, error && invalidClassName)}
        />
      ) : (
        <input
          id={id}
          name={field.name}
          type="text"
          value={String(value)}
          onChange={(event) => onChange(event.target.value)}
          placeholder={field.placeholder}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(controlClassName, error && invalidClassName)}
        />
      )}

      <FieldHint hint={field.help} hintId={hintId} error={error} errorId={errorId} />
    </div>
  );
}

function FieldHint({
  hint,
  hintId,
  error,
  errorId,
}: {
  hint?: string;
  hintId?: string;
  error?: string;
  errorId?: string;
}) {
  return (
    <>
      {hint ? (
        <p id={hintId} className="mt-1 text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-1 text-xs text-crit" role="alert">
          {error}
        </p>
      ) : null}
    </>
  );
}
