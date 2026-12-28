"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { ViewOnlyBadge } from "../view-only-badge";
import {
  ACTION_NODE_KIND_LABELS,
  ACTION_NODE_KIND_ORDER,
  serializeActionFlowToSvg,
  type ActionHint,
} from "@/lib/planner";
import type { ActionFlow } from "@/lib/types";
import type { PlannerActionPlanContent } from "@/lib/planner-verticals";

import type { BuildingPlanActions } from "../hooks/use-building-plan";
import { ActionHints } from "./action-hints";
import { FlowCanvas } from "./flow-canvas";
import { FlowInspector } from "./flow-inspector";
import type { FlowSelection } from "./types";

type ActionPlanSectionProps = {
  flow: ActionFlow;
  hints: ActionHint[];
  buildingName: string;
  copy: PlannerActionPlanContent;
  disclaimer: string;
  actions: BuildingPlanActions;
  /** Viewer can edit the action plan. */
  canEdit?: boolean;
  /** Viewer can print or download the action plan. */
  canExport?: boolean;
};

function safeFileName(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.length > 0 ? slug : "building";
}

function triggerDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function ActionPlanSection({
  flow,
  hints,
  buildingName,
  copy,
  disclaimer,
  actions,
  canEdit = true,
  canExport = true,
}: ActionPlanSectionProps) {
  const [selection, setSelection] = useState<FlowSelection>(null);
  const [connectMode, setConnectMode] = useState(false);
  const [connectSourceId, setConnectSourceId] = useState<string | null>(
    null,
  );

  const readOnly = !canEdit;
  const title = buildingName.trim() || "Building plan";
  const svg = serializeActionFlowToSvg(flow, {
    title: `${title} — ${copy.title}`,
    subtitle: copy.printSubtitle,
    footer: disclaimer,
  });

  function handlePrint() {
    // Print only the handout: a detached copy of the sheet is attached to
    // <body> so the rest of the planner can be hidden without blank pages.
    const sheet = document.createElement("div");
    sheet.className = "action-plan-print";
    sheet.innerHTML = svg;
    document.body.appendChild(sheet);
    document.body.classList.add("is-printing-action-plan");

    const cleanup = () => {
      document.body.classList.remove("is-printing-action-plan");
      sheet.remove();
      window.removeEventListener("afterprint", cleanup);
    };

    window.addEventListener("afterprint", cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  }

  function handleDownloadPng() {
    const fileName = `${safeFileName(title)}-plan-of-action.png`;
    const svgBlob = new Blob([svg], {
      type: "image/svg+xml;charset=utf-8",
    });
    const svgUrl = URL.createObjectURL(svgBlob);
    const image = new Image();

    image.onload = () => {
      try {
        const scale = 2;
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(
          1,
          Math.round((image.naturalWidth || 640) * scale),
        );
        canvas.height = Math.max(
          1,
          Math.round((image.naturalHeight || 400) * scale),
        );
        const context = canvas.getContext("2d");
        if (!context) {
          URL.revokeObjectURL(svgUrl);
          actions.announce("This browser cannot render the image.");
          return;
        }

        context.fillStyle = "#ffffff";
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(image, 0, 0, canvas.width, canvas.height);

        canvas.toBlob((blob) => {
          URL.revokeObjectURL(svgUrl);
          if (!blob) {
            actions.announce("Could not create the PNG file.");
            return;
          }
          triggerDownload(blob, fileName);
          actions.announce("Downloaded the plan of action as a PNG.");
        }, "image/png");
      } catch {
        URL.revokeObjectURL(svgUrl);
        actions.announce("Could not create the PNG file.");
      }
    };

    image.onerror = () => {
      URL.revokeObjectURL(svgUrl);
      actions.announce("Could not render the chart image.");
    };

    image.src = svgUrl;
  }

  function handleReset() {
    if (readOnly) {
      return;
    }
    const hasContent = flow.nodes.length > 1 || flow.edges.length > 0;
    if (
      hasContent &&
      !window.confirm(
        "Reset the plan of action? Every shape and arrow will be removed.",
      )
    ) {
      return;
    }
    actions.resetActionFlow();
    setSelection(null);
    setConnectMode(false);
    setConnectSourceId(null);
  }

  return (
    <section id="action-plan" className="mt-12 scroll-mt-32">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-brand">
              {copy.eyebrow}
            </p>
            {readOnly ? <ViewOnlyBadge /> : null}
          </div>
          <h2 className="mt-2 text-xl font-semibold tracking-tight">
            {copy.title}
          </h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            {copy.intro}
          </p>
        </div>

        {canExport ? (
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" onClick={handlePrint}>
              Print / PDF
            </Button>
            <Button size="sm" variant="secondary" onClick={handleDownloadPng}>
              Download PNG
            </Button>
          </div>
        ) : null}
      </div>

      <p className="mt-2 text-xs text-muted-foreground">{copy.hint}</p>

      {readOnly ? (
        <p className="mt-2 rounded-lg bg-muted/50 p-2.5 text-xs text-muted-foreground">
          View only: adding, moving or connecting action-plan shapes requires
          the Action plan edit permission.
        </p>
      ) : null}

      {canEdit ? (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
            Add
          </span>
          {ACTION_NODE_KIND_ORDER.map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="dashed"
              onClick={() => actions.addActionNode(kind)}
            >
              + {ACTION_NODE_KIND_LABELS[kind]}
            </Button>
          ))}

          <span aria-hidden="true" className="mx-1 h-5 w-px bg-border" />

          <Button
            size="sm"
            variant={connectMode ? "primary" : "secondary"}
            aria-pressed={connectMode}
            onClick={() => {
              setConnectMode((current) => !current);
              setConnectSourceId(null);
              setSelection(null);
            }}
          >
            {connectMode ? "Connecting…" : "Draw arrow"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              actions.tidyActionFlow();
              setSelection(null);
            }}
          >
            Tidy up
          </Button>
          <Button size="sm" variant="danger" onClick={handleReset}>
            Reset plan
          </Button>
        </div>
      ) : null}

      <div className="mt-4 space-y-4">
        <div>
          <div className="overflow-x-auto rounded-2xl border border-border bg-muted/40 p-3">
            <FlowCanvas
              flow={flow}
              selection={selection}
              connectMode={connectMode && canEdit}
              connectSourceId={connectSourceId}
              readOnly={readOnly}
              onConnectSourceChange={setConnectSourceId}
              onSelect={setSelection}
              onMoveNode={actions.moveActionNode}
              onTextChange={actions.setActionNodeText}
              onAddNode={actions.addActionNode}
              onRemoveNode={(nodeId) => {
                actions.removeActionNode(nodeId);
                if (connectSourceId === nodeId) {
                  setConnectSourceId(null);
                }
                setSelection(null);
              }}
              onConnect={(from, to) => actions.addActionEdge(from, to)}
            />
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            {readOnly
              ? "Select a shape or an arrow to review its details. On small screens, scroll the canvas sideways."
              : connectMode
                ? "Click the shape the arrow starts from, then the shape it points to. Press Escape to stop."
                : "Drag the handle above a shape to move it. Select a shape to edit its text and type. On small screens, scroll the canvas sideways."}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_18rem] md:items-start">
          <ActionHints
            hints={hints}
            readOnly={readOnly}
            onInsert={(hint) => actions.insertActionHint(hint)}
          />
          <FlowInspector
            flow={flow}
            selection={selection}
            readOnly={readOnly}
            onTextChange={actions.setActionNodeText}
            onKindChange={actions.setActionNodeKind}
            onEdgeLabelChange={actions.setActionEdgeLabel}
            onRemoveNode={(nodeId) => {
              actions.removeActionNode(nodeId);
              if (connectSourceId === nodeId) {
                setConnectSourceId(null);
              }
              setSelection(null);
            }}
            onRemoveEdge={(edgeId) => {
              actions.removeActionEdge(edgeId);
              setSelection(null);
            }}
          />
        </div>
      </div>
    </section>
  );
}