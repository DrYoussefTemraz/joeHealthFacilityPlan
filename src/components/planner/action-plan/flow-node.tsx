"use client";

import type {
  KeyboardEvent as ReactKeyboardEvent,
  PointerEvent as ReactPointerEvent,
} from "react";

import { cn } from "@/lib/cn";
import { ACTION_NODE_KIND_LABELS, ACTION_NODE_SIZES } from "@/lib/planner";
import type { ActionFlowNode } from "@/lib/types";

type FlowNodeProps = {
  node: ActionFlowNode;
  x: number;
  y: number;
  selected: boolean;
  isConnectSource: boolean;
  connectMode: boolean;
  readOnly?: boolean;
  onGripPointerDown: (event: ReactPointerEvent<HTMLDivElement>) => void;
  onSelect: () => void;
  onTextChange: (text: string) => void;
  onKeyDown: (event: ReactKeyboardEvent<HTMLDivElement>) => void;
};

const shapeClasses: Record<
  Exclude<ActionFlowNode["kind"], "decision">,
  string
> = {
  "start-end": "rounded-full border-brand bg-brand-soft",
  process: "rounded-xl border-border bg-card",
  note: "rounded-xl border-dashed border-border bg-muted",
};

export function FlowNode({
  node,
  x,
  y,
  selected,
  isConnectSource,
  connectMode,
  readOnly = false,
  onGripPointerDown,
  onSelect,
  onTextChange,
  onKeyDown,
}: FlowNodeProps) {
  const size = ACTION_NODE_SIZES[node.kind];
  const isDecision = node.kind === "decision";
  const shapeClass =
    node.kind === "decision" ? "" : shapeClasses[node.kind];
  const label = ACTION_NODE_KIND_LABELS[node.kind];

  return (
    <div
      role="group"
      tabIndex={0}
      aria-label={`${label}: ${node.text.trim() || "empty"}`}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
      onKeyDown={onKeyDown}
      className={cn(
        "group absolute rounded-2xl outline-none",
        connectMode ? "cursor-pointer" : "cursor-default",
        "focus-visible:ring-2 focus-visible:ring-brand",
      )}
      style={{ left: x, top: y, width: size.width, height: size.height }}
    >
      {isDecision ? (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 rotate-45 rounded-xl border bg-card shadow-sm transition-colors",
            selected || isConnectSource
              ? "border-brand"
              : "border-brand/60 group-hover:border-brand",
          )}
        />
      ) : (
        <div
          aria-hidden="true"
          className={cn(
            "absolute inset-0 border shadow-sm transition-colors",
            shapeClass,
            selected || isConnectSource
              ? "border-brand"
              : "group-hover:border-brand",
          )}
        />
      )}

      {selected || isConnectSource ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -inset-1 rounded-2xl border-2",
            isConnectSource && connectMode
              ? "border-warn"
              : "border-brand",
          )}
        />
      ) : null}

      {!readOnly ? (
        <div
          role="button"
          tabIndex={-1}
          aria-label="Drag to move this shape"
          title="Drag to move"
          onPointerDown={onGripPointerDown}
          className="absolute left-1/2 top-0 z-20 flex h-5 w-10 -translate-x-1/2 -translate-y-1/2 cursor-grab touch-none items-center justify-center rounded-full border border-border bg-card text-border shadow-sm transition-colors hover:border-brand hover:text-brand active:cursor-grabbing"
        >
          <span className="h-1 w-6 rounded-full bg-current" />
        </div>
      ) : null}

      <textarea
        readOnly={readOnly}
        value={node.text}
        onChange={(event) => onTextChange(event.currentTarget.value)}
        onFocus={onSelect}
        maxLength={280}
        spellCheck={false}
        aria-label={`${label} text`}
        placeholder="Write a step…"
        className={cn(
          "absolute z-10 resize-none overflow-hidden bg-transparent text-center text-xs font-medium text-foreground outline-none placeholder:text-muted-foreground/70",
          isDecision
            ? "left-7 right-7 top-1/2 h-12 -translate-y-1/2 leading-4"
            : "bottom-2 left-3 right-3 top-6 leading-4",
        )}
      />
    </div>
  );
}
