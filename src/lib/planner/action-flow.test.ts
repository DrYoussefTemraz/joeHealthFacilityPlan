import { describe, expect, it } from "vitest";

import {
  ACTION_CANVAS_HEIGHT,
  ACTION_CANVAS_WIDTH,
  ACTION_GRID_SIZE,
  ACTION_NODE_KIND_DEFAULT_TEXT,
  ACTION_NODE_KIND_LABELS,
  ACTION_NODE_KIND_ORDER,
  ACTION_NODE_SIZES,
  clamp,
  clampActionNodePosition,
  createEmptyActionFlow,
  getActionEdgeGeometry,
  getActionNodeCenter,
  getActionNodeRect,
  getActionNodeSize,
  isActionFlowNodeKind,
  nextActionNodePosition,
  normalizeActionFlow,
  serializeActionFlowToSvg,
  snapToGrid,
  tidyActionFlow,
} from "./action-flow";
import type { ActionFlow, ActionFlowNode } from "../types";

function node(overrides: Partial<ActionFlowNode> & Pick<ActionFlowNode, "id">): ActionFlowNode {
  return {
    kind: "process",
    text: "Step",
    x: 100,
    y: 100,
    ...overrides,
  };
}

describe("action flow primitives", () => {
  it("exposes sizes, labels and defaults for every node kind", () => {
    for (const kind of ACTION_NODE_KIND_ORDER) {
      expect(ACTION_NODE_SIZES[kind].width).toBeGreaterThan(0);
      expect(ACTION_NODE_SIZES[kind].height).toBeGreaterThan(0);
      expect(ACTION_NODE_KIND_LABELS[kind]).toBeTruthy();
      expect(ACTION_NODE_KIND_DEFAULT_TEXT[kind]).toBeTruthy();
      expect(getActionNodeSize(kind)).toBe(ACTION_NODE_SIZES[kind]);
      expect(isActionFlowNodeKind(kind)).toBe(true);
    }
    expect(isActionFlowNodeKind("circle")).toBe(false);
    expect(isActionFlowNodeKind(null)).toBe(false);
  });

  it("creates the default start flow and places new nodes in a grid", () => {
    const flow = createEmptyActionFlow();
    expect(flow.nodes).toEqual([
      {
        id: "action-start",
        kind: "start-end",
        text: "Start",
        x: 384,
        y: 32,
      },
    ]);
    expect(flow.edges).toEqual([]);

    expect(nextActionNodePosition([], "process")).toEqual({ x: 32, y: 32 });
    expect(
      nextActionNodePosition(
        Array.from({ length: 5 }, (_, index) => node({ id: `n-${index}` })),
        "process",
      ),
    ).toEqual({ x: 256, y: 208 });

    const crowded = nextActionNodePosition(
      Array.from({ length: 40 }, (_, index) => node({ id: `n-${index}` })),
      "decision",
    );
    expect(crowded.x).toBeLessThanOrEqual(
      ACTION_CANVAS_WIDTH - ACTION_NODE_SIZES.decision.width,
    );
    expect(crowded.y).toBeLessThanOrEqual(
      ACTION_CANVAS_HEIGHT - ACTION_NODE_SIZES.decision.height,
    );
  });

  it("snaps, clamps and sanitises coordinates", () => {
    expect(ACTION_GRID_SIZE).toBe(16);
    expect(snapToGrid(23)).toBe(16);
    expect(snapToGrid(25)).toBe(32);
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(Number.NaN, 2, 10)).toBe(2);
    expect(clampActionNodePosition("start-end", -100, 9999)).toEqual({
      x: 0,
      y: ACTION_CANVAS_HEIGHT - ACTION_NODE_SIZES["start-end"].height,
    });
  });

  it("tidies nodes in reading order and keeps edges", () => {
    const flow: ActionFlow = {
      nodes: [
        node({ id: "b", x: 300, y: 200 }),
        node({ id: "a", x: 200, y: 40 }),
        node({ id: "d", x: 600, y: 200 }),
        node({ id: "c", x: 50, y: 40 }),
      ],
      edges: [{ id: "e1", from: "a", to: "b" }],
    };
    const tidy = tidyActionFlow(flow);
    expect(tidy.edges).toBe(flow.edges);
    expect(tidy.nodes.map((item) => item.id)).toEqual(["c", "a", "b", "d"]);
    expect(tidy.nodes.map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 32, y: 32 },
      { x: 320, y: 32 },
      { x: 608, y: 32 },
      { x: 32, y: 224 },
    ]);
  });

  it("computes node rectangles, centers and trimmed edge geometry", () => {
    const left = node({ id: "left", kind: "start-end", x: 0, y: 0 });
    const right = node({ id: "right", kind: "start-end", x: 400, y: 0 });
    expect(getActionNodeRect(left)).toEqual({
      x: 0,
      y: 0,
      width: 180,
      height: 52,
    });
    expect(getActionNodeCenter(left)).toEqual({ x: 90, y: 26 });

    const flow: ActionFlow = {
      nodes: [left, right],
      edges: [
        { id: "e1", from: "left", to: "right", label: "Yes" },
        { id: "e2", from: "left", to: "missing" },
      ],
    };
    expect(getActionEdgeGeometry(flow, flow.edges[0])).toEqual({
      from: { x: 180, y: 26 },
      to: { x: 400, y: 26 },
      mid: { x: 290, y: 26 },
      angleDeg: 0,
    });
    expect(getActionEdgeGeometry(flow, flow.edges[1])).toBeNull();

    const diagonal: ActionFlow = {
      nodes: [
        node({ id: "origin", kind: "decision", x: 0, y: 0 }),
        node({ id: "target", kind: "decision", x: 200, y: 200 }),
      ],
      edges: [{ id: "e", from: "origin", to: "target" }],
    };
    const geometry = getActionEdgeGeometry(diagonal, diagonal.edges[0]);
    expect(geometry?.angleDeg).toBeCloseTo(45);
    expect(geometry?.mid.x).toBeCloseTo(geometry?.mid.y ?? 0);
  });

  it("normalizes saved flows, duplicates and out-of-range values", () => {
    expect(normalizeActionFlow(null)).toEqual(createEmptyActionFlow());
    expect(normalizeActionFlow({})).toEqual(createEmptyActionFlow());
    expect(normalizeActionFlow({ nodes: [] })).toEqual({
      nodes: [],
      edges: [],
    });

    const normalized = normalizeActionFlow({
      nodes: [
        null,
        { id: "", kind: "process" },
        { id: "a", kind: "unknown", text: "x".repeat(400), x: -50, y: 99999 },
        { id: "a", kind: "note", x: 10, y: 10 },
        { id: "b", kind: "decision", text: 42, x: "bad", y: null },
        { id: "c", kind: "start-end", text: "Ok" },
      ],
      edges: [
        null,
        { id: "", from: "a", to: "b" },
        { id: "self", from: "a", to: "a" },
        { id: "missing", from: "a", to: "nope" },
        { id: "e1", from: "a", to: "b", label: "x".repeat(80) },
        { id: "e2", from: "a", to: "b", label: "duplicate pair" },
        { id: "e3", from: "b", to: "c", label: "" },
        { id: "e4", from: "b", to: "c", label: 12 },
      ],
    });

    expect(normalized.nodes).toEqual([
      {
        id: "a",
        kind: "process",
        text: "x".repeat(280),
        x: 0,
        y: ACTION_CANVAS_HEIGHT - ACTION_NODE_SIZES.process.height,
      },
      {
        id: "b",
        kind: "decision",
        text: "",
        x: 32,
        y: 208,
      },
      {
        id: "c",
        kind: "start-end",
        text: "Ok",
        x: 32 + 224,
        y: 208,
      },
    ]);
    expect(normalized.edges).toEqual([
      {
        id: "e1",
        from: "a",
        to: "b",
        label: "x".repeat(40),
      },
      {
        id: "e3",
        from: "b",
        to: "c",
      },
    ]);
  });
});

describe("serializeActionFlowToSvg", () => {
  it("renders an empty flow with title, subtitle and footer", () => {
    const svg = serializeActionFlowToSvg(
      { nodes: [], edges: [] },
      {
        title: "Clinic <phase 1>",
        subtitle: "Hospital",
        footer: "Illustrative planning sketch only",
      },
    );
    expect(svg).toContain("<svg xmlns=\"http://www.w3.org/2000/svg\"");
    expect(svg).toContain("role=\"img\"");
    expect(svg).toContain("Clinic &lt;phase 1&gt;");
    expect(svg).toContain("Hospital");
    expect(svg).toContain("No steps yet.");
    expect(svg).toContain("Illustrative planning sketch only");
  });

  it("renders every node shape, wrapped text, edge labels and namespaces", () => {
    const flow: ActionFlow = {
      nodes: [
        node({
          id: "start",
          kind: "start-end",
          text: "Start & intake",
          x: 32,
          y: 32,
        }),
        node({
          id: "step",
          kind: "process",
          text: "A very long process description that should wrap across multiple lines and eventually be truncated",
          x: 300,
          y: 32,
        }),
        node({
          id: "choice",
          kind: "decision",
          text: "Approve?",
          x: 32,
          y: 200,
        }),
        node({
          id: "note",
          kind: "note",
          text: "Remember supercalifragilisticexpialidocious",
          x: 300,
          y: 200,
        }),
        node({
          id: "isolated",
          kind: "process",
          text: "",
          x: 600,
          y: 300,
        }),
      ],
      edges: [
        { id: "e1", from: "start", to: "step", label: "Next \"stage\"" },
        { id: "e2", from: "step", to: "choice" },
        { id: "e3", from: "choice", to: "missing" },
      ],
    };

    const svg = serializeActionFlowToSvg(flow, { title: "Plan" });
    expect(svg).toContain("<polygon");
    expect(svg).toContain("stroke-dasharray=\"6 4\"");
    expect(svg).toContain("Start &amp; intake");
    expect(svg).toContain("Next &quot;stage&quot;");
    expect(svg).toContain("marker-end=\"url(#action-flow-arrow)\"");
    expect(svg).toContain("…");
    expect(svg).toContain("Approve?");
    expect(svg).toContain("supercalifragilistic");
    expect(svg.slice(-6)).toBe("</svg>");
  });
});
