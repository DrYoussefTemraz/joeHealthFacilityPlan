"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

import { cn } from "@/lib/cn";
import {
  ACTION_CANVAS_HEIGHT,
  ACTION_CANVAS_WIDTH,
  ACTION_GRID_SIZE,
  clampActionNodePosition,
  getActionEdgeGeometry,
  snapToGrid,
} from "@/lib/planner";
import type {
  ActionFlow,
  ActionFlowNode,
  ActionFlowNodeKind,
} from "@/lib/types";

import { FlowNode } from "./flow-node";
import type { FlowSelection } from "./types";

type DragState = {
  pointerId: number;
  nodeId: string;
  startX: number;
  startY: number;
  originX: number;
  originY: number;
  x: number;
  y: number;
};

type FlowCanvasProps = {
  flow: ActionFlow;
  selection: FlowSelection;
  connectMode: boolean;
  connectSourceId: string | null;
  readOnly?: boolean;
  onConnectSourceChange: (nodeId: string | null) => void;
  onSelect: (selection: FlowSelection) => void;
  onMoveNode: (nodeId: string, x: number, y: number) => void;
  onTextChange: (nodeId: string, text: string) => void;
  onAddNode: (kind: ActionFlowNodeKind) => void;
  onRemoveNode: (nodeId: string) => void;
  onConnect: (from: string, to: string) => void;
};

/** Keep the editor readable when the workspace is narrower than the canvas. */
const MIN_CANVAS_SCALE = 0.6;

function arrowPoints(to: { x: number; y: number }, from: { x: number; y: number }) {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const length = 10;
  const wing = 5;
  const baseX = to.x - Math.cos(angle) * length;
  const baseY = to.y - Math.sin(angle) * length;
  const leftX = baseX - Math.sin(angle) * wing;
  const leftY = baseY + Math.cos(angle) * wing;
  const rightX = baseX + Math.sin(angle) * wing;
  const rightY = baseY - Math.cos(angle) * wing;
  return `${to.x},${to.y} ${leftX},${leftY} ${rightX},${rightY}`;
}

export function FlowCanvas({
  flow,
  selection,
  connectMode,
  connectSourceId,
  readOnly = false,
  onConnectSourceChange,
  onSelect,
  onMoveNode,
  onTextChange,
  onAddNode,
  onRemoveNode,
  onConnect,
}: FlowCanvasProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const scaleRef = useRef(1);
  const dragRef = useRef<DragState | null>(null);
  const [scale, setScale] = useState(1);
  const [preview, setPreview] = useState<{
    nodeId: string;
    x: number;
    y: number;
  } | null>(null);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const width =
        entries[0]?.contentRect.width ?? frame.getBoundingClientRect().width;
      if (width <= 0) {
        return;
      }

      const nextScale = Math.min(
        1,
        Math.max(MIN_CANVAS_SCALE, width / ACTION_CANVAS_WIDTH),
      );
      scaleRef.current = nextScale;
      setScale(nextScale);
    });

    observer.observe(frame);
    return () => observer.disconnect();
  }, []);

  const displayNodes = flow.nodes.map((node) =>
    preview && preview.nodeId === node.id
      ? { ...node, x: preview.x, y: preview.y }
      : node,
  );
  const displayFlow: ActionFlow = { nodes: displayNodes, edges: flow.edges };

  function handleSelectNode(nodeId: string) {
    if (readOnly) {
      onSelect({ type: "node", id: nodeId });
      return;
    }
    if (connectMode) {
      if (!connectSourceId) {
        onConnectSourceChange(nodeId);
        return;
      }
      if (connectSourceId === nodeId) {
        onConnectSourceChange(null);
        return;
      }
      onConnect(connectSourceId, nodeId);
      onConnectSourceChange(null);
      return;
    }

    onSelect({ type: "node", id: nodeId });
  }

  function handleGripPointerDown(
    node: ActionFlowNode,
    event: ReactPointerEvent<HTMLDivElement>,
  ) {
    if (readOnly || connectMode) {
      return;
    }
    if (event.pointerType === "mouse" && event.button !== 0) {
      return;
    }
    event.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    canvas.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      nodeId: node.id,
      startX: event.clientX,
      startY: event.clientY,
      originX: node.x,
      originY: node.y,
      x: node.x,
      y: node.y,
    };
    setPreview({ nodeId: node.id, x: node.x, y: node.y });
    onSelect({ type: "node", id: node.id });
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }

    const node = flow.nodes.find(
      (candidate) => candidate.id === drag.nodeId,
    );
    if (!node) {
      return;
    }

    const scaleFactor = scaleRef.current || 1;
    const position = clampActionNodePosition(
      node.kind,
      snapToGrid(drag.originX + (event.clientX - drag.startX) / scaleFactor),
      snapToGrid(drag.originY + (event.clientY - drag.startY) / scaleFactor),
    );
    drag.x = position.x;
    drag.y = position.y;
    setPreview({ nodeId: drag.nodeId, ...position });
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== event.pointerId) {
      return;
    }
    dragRef.current = null;
    setPreview(null);
    if (drag.x !== drag.originX || drag.y !== drag.originY) {
      onMoveNode(drag.nodeId, drag.x, drag.y);
    }
  }

  function handleNodeKeyDown(
    node: ActionFlowNode,
    event: ReactKeyboardEvent<HTMLDivElement>,
  ) {
    if (readOnly) {
      if (event.key === "Escape") {
        onSelect(null);
      }
      return;
    }
    if (
      event.target instanceof HTMLTextAreaElement ||
      event.target !== event.currentTarget
    ) {
      if (
        event.key === "Escape" &&
        event.target instanceof HTMLTextAreaElement
      ) {
        event.currentTarget.focus();
      }
      return;
    }

    const step = ACTION_GRID_SIZE;
    let next: { x: number; y: number } | null = null;

    switch (event.key) {
      case "ArrowUp":
        next = { x: node.x, y: node.y - step };
        break;
      case "ArrowDown":
        next = { x: node.x, y: node.y + step };
        break;
      case "ArrowLeft":
        next = { x: node.x - step, y: node.y };
        break;
      case "ArrowRight":
        next = { x: node.x + step, y: node.y };
        break;
      case "Delete":
      case "Backspace":
        event.preventDefault();
        onRemoveNode(node.id);
        return;
      case "Escape":
        onSelect(null);
        return;
      default:
        return;
    }

    event.preventDefault();
    const position = clampActionNodePosition(node.kind, next.x, next.y);
    onMoveNode(node.id, position.x, position.y);
  }

  return (
    <div
      ref={frameRef}
      className="relative mx-auto w-full"
      style={{
        maxWidth: ACTION_CANVAS_WIDTH,
        height: ACTION_CANVAS_HEIGHT * scale,
      }}
    >
      <div
        ref={canvasRef}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={(event) => {
          if (event.key === "Escape" && connectMode) {
            onConnectSourceChange(null);
            onSelect(null);
          }
        }}
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            onSelect(null);
          }
        }}
        className={cn(
          "absolute left-0 top-0 touch-pan-y overflow-hidden rounded-2xl border border-border bg-card",
          connectMode && "cursor-crosshair",
        )}
        style={{
          width: ACTION_CANVAS_WIDTH,
          height: ACTION_CANVAS_HEIGHT,
          transform: `scale(${scale})`,
          transformOrigin: "top left",
          backgroundImage:
            "radial-gradient(circle, var(--border) 1px, transparent 1px)",
          backgroundSize: `${ACTION_GRID_SIZE}px ${ACTION_GRID_SIZE}px`,
        }}
      >
        <svg
          aria-hidden="true"
          width={ACTION_CANVAS_WIDTH}
          height={ACTION_CANVAS_HEIGHT}
          className="pointer-events-none absolute inset-0"
        >
          {flow.edges.map((edge) => {
            const geometry = getActionEdgeGeometry(displayFlow, edge);
            if (!geometry) {
              return null;
            }
            const edgeSelected =
              selection?.type === "edge" && selection.id === edge.id;
            return (
              <g key={edge.id}>
                <line
                  x1={geometry.from.x}
                  y1={geometry.from.y}
                  x2={geometry.to.x}
                  y2={geometry.to.y}
                  stroke="transparent"
                  strokeWidth={16}
                  style={{ pointerEvents: "stroke" }}
                  className="cursor-pointer"
                  onClick={(event) => {
                    event.stopPropagation();
                    onSelect({ type: "edge", id: edge.id });
                  }}
                />
                <line
                  x1={geometry.from.x}
                  y1={geometry.from.y}
                  x2={geometry.to.x}
                  y2={geometry.to.y}
                  strokeWidth={edgeSelected ? 2.4 : 1.6}
                  className={cn(
                    edgeSelected
                      ? "stroke-brand"
                      : "stroke-muted-foreground",
                  )}
                />
                <polygon
                  points={arrowPoints(geometry.to, geometry.from)}
                  className={
                    edgeSelected ? "fill-brand" : "fill-muted-foreground"
                  }
                />
                {edge.label ? (
                  <text
                    x={geometry.mid.x}
                    y={geometry.mid.y - 6}
                    textAnchor="middle"
                    fontSize={11}
                    fontWeight={600}
                    paintOrder="stroke"
                    strokeWidth={4}
                    className="cursor-pointer fill-foreground stroke-background"
                    onClick={(event) => {
                      event.stopPropagation();
                      onSelect({ type: "edge", id: edge.id });
                    }}
                  >
                    {edge.label}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>

        {displayNodes.map((node) => (
          <FlowNode
            key={node.id}
            node={node}
            x={node.x}
            y={node.y}
            selected={selection?.type === "node" && selection.id === node.id}
            isConnectSource={connectSourceId === node.id}
            connectMode={connectMode}
            readOnly={readOnly}
            onGripPointerDown={(event) => handleGripPointerDown(node, event)}
            onSelect={() => handleSelectNode(node.id)}
            onTextChange={(text) => onTextChange(node.id, text)}
            onKeyDown={(event) => handleNodeKeyDown(node, event)}
          />
        ))}

        {displayNodes.length === 0 ? (
          <div className="absolute inset-0 grid place-items-center p-6 text-center">
            <div>
              <p className="text-sm font-semibold">The canvas is empty</p>
              <p className="mt-1 text-xs text-muted-foreground">
                Add a shape to start drafting the plan.
              </p>
              {!readOnly ? (
                <button
                  type="button"
                  onClick={() => onAddNode("process")}
                  className="mt-3 rounded-full bg-brand px-4 py-2 text-xs font-semibold text-brand-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-2 focus-visible:ring-brand"
                >
                  Add a process step
                </button>
              ) : null}
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
