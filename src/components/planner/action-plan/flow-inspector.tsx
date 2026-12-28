"use client";

import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  ACTION_NODE_KIND_LABELS,
  ACTION_NODE_KIND_ORDER,
} from "@/lib/planner";
import type { ActionFlow, ActionFlowNodeKind } from "@/lib/types";

import type { FlowSelection } from "./types";

type FlowInspectorProps = {
  flow: ActionFlow;
  selection: FlowSelection;
  readOnly?: boolean;
  onTextChange: (nodeId: string, text: string) => void;
  onKindChange: (nodeId: string, kind: ActionFlowNodeKind) => void;
  onEdgeLabelChange: (edgeId: string, label: string) => void;
  onRemoveNode: (nodeId: string) => void;
  onRemoveEdge: (edgeId: string) => void;
};

function nodeLabel(flow: ActionFlow, nodeId: string): string {
  const node = flow.nodes.find((candidate) => candidate.id === nodeId);
  const text = node?.text.trim();
  if (!text) {
    return "Untitled step";
  }
  return text.length > 28 ? `${text.slice(0, 27)}…` : text;
}

export function FlowInspector({
  flow,
  selection,
  readOnly = false,
  onTextChange,
  onKindChange,
  onEdgeLabelChange,
  onRemoveNode,
  onRemoveEdge,
}: FlowInspectorProps) {
  const selectedNode =
    selection?.type === "node"
      ? flow.nodes.find((node) => node.id === selection.id)
      : undefined;
  const selectedEdge =
    selection?.type === "edge"
      ? flow.edges.find((edge) => edge.id === selection.id)
      : undefined;

  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <h3 className="text-sm font-semibold">
        {readOnly ? "Details" : "Edit"}
      </h3>

      {selectedNode ? (
        <div className="mt-3 space-y-3">
          <Field label="Shape">
            <Select
              disabled={readOnly}
              value={selectedNode.kind}
              onChange={(event) =>
                onKindChange(
                  selectedNode.id,
                  event.currentTarget.value as ActionFlowNodeKind,
                )
              }
              options={ACTION_NODE_KIND_ORDER.map((kind) => ({
                value: kind,
                label: ACTION_NODE_KIND_LABELS[kind],
              }))}
            />
          </Field>

          <Field label="Text">
            <textarea
              readOnly={readOnly}
              value={selectedNode.text}
              onChange={(event) =>
                onTextChange(selectedNode.id, event.currentTarget.value)
              }
              rows={3}
              maxLength={280}
              placeholder="Write the step or hint…"
              className="w-full resize-y rounded-lg border border-input bg-background px-3 py-2 text-sm outline-none transition-colors focus-visible:ring-2 focus-visible:ring-brand"
            />
          </Field>

          {!readOnly ? (
            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => onRemoveNode(selectedNode.id)}
            >
              Remove shape
            </Button>
          ) : null}
        </div>
      ) : null}

      {selectedEdge ? (
        <div className="mt-3 space-y-3">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {nodeLabel(flow, selectedEdge.from)}
            </span>{" "}
            →{" "}
            <span className="font-medium text-foreground">
              {nodeLabel(flow, selectedEdge.to)}
            </span>
          </p>

          <Field
            label="Arrow label"
            hint="Optional, for example Yes or No."
          >
            <Input
              disabled={readOnly}
              value={selectedEdge.label ?? ""}
              onChange={(event) =>
                onEdgeLabelChange(selectedEdge.id, event.currentTarget.value)
              }
              maxLength={40}
              placeholder="Optional label"
            />
          </Field>

          {!readOnly ? (
            <Button
              variant="danger"
              size="sm"
              className="w-full"
              onClick={() => onRemoveEdge(selectedEdge.id)}
            >
              Remove arrow
            </Button>
          ) : null}
        </div>
      ) : null}

      {!selectedNode && !selectedEdge ? (
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          {readOnly
            ? "Select a shape or an arrow to review its details."
            : "Select a shape or an arrow to edit it. Drag the small handle on top of a shape to move it, or focus a shape and use the arrow keys."}
        </p>
      ) : null}
    </div>
  );
}
