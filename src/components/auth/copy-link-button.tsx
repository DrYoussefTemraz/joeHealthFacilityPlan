"use client";

import { useState } from "react";

/** Read-only link field with a copy-to-clipboard button for one-time links. */
export function CopyLinkField({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  const [copied, setCopied] = useState<"idle" | "copied" | "failed">("idle");

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied("copied");
    } catch {
      setCopied("failed");
    }
  }

  return (
    <div className="space-y-1.5">
      <label className="block">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        <input
          readOnly
          value={value}
          onFocus={(event) => event.currentTarget.select()}
          className="mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 font-mono text-xs text-foreground outline-none focus-visible:ring-2 focus-visible:ring-brand"
        />
      </label>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => void copy()}
          className="inline-flex items-center justify-center rounded-full border border-border bg-background px-3 py-1.5 text-xs font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand"
        >
          {copied === "copied" ? "Copied" : "Copy link"}
        </button>
        {copied === "failed" ? (
          <span role="status" className="text-xs text-crit">
            Copy failed. Select the link and copy it manually.
          </span>
        ) : null}
      </div>
    </div>
  );
}
