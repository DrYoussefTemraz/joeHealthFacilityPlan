import type {
  ActionFlow,
  ActionFlowEdge,
  ActionFlowNode,
  ActionFlowNodeKind,
} from "../types";

/**
 * Plan-of-action flowchart helpers.
 *
 * Everything here is pure and deterministic so it can run during
 * prerendering: no `Date`, no `Math.random()`. Node ids are created in event
 * handlers in the UI layer.
 */

/** Canvas coordinate space shared by the editor, the print sheet and PNG. */
export const ACTION_CANVAS_WIDTH = 960;
export const ACTION_CANVAS_HEIGHT = 720;

/** Drag and keyboard movement snap to this many pixels. */
export const ACTION_GRID_SIZE = 16;

export const ACTION_NODE_SIZES: Record<
  ActionFlowNodeKind,
  { width: number; height: number }
> = {
  "start-end": { width: 180, height: 52 },
  process: { width: 190, height: 88 },
  decision: { width: 136, height: 136 },
  note: { width: 184, height: 96 },
};

export const ACTION_NODE_KIND_ORDER: ActionFlowNodeKind[] = [
  "start-end",
  "process",
  "decision",
  "note",
];

export const ACTION_NODE_KIND_LABELS: Record<ActionFlowNodeKind, string> = {
  "start-end": "Start or end",
  process: "Process",
  decision: "Decision",
  note: "Note",
};

/** Default text for a freshly added shape. */
export const ACTION_NODE_KIND_DEFAULT_TEXT: Record<
  ActionFlowNodeKind,
  string
> = {
  "start-end": "Start",
  process: "New step",
  decision: "Decision?",
  note: "Remember…",
};

const MAX_NODE_TEXT_LENGTH = 280;

export function isActionFlowNodeKind(
  value: unknown,
): value is ActionFlowNodeKind {
  return (
    value === "start-end" ||
    value === "process" ||
    value === "decision" ||
    value === "note"
  );
}

export function getActionNodeSize(kind: ActionFlowNodeKind): {
  width: number;
  height: number;
} {
  return ACTION_NODE_SIZES[kind];
}

export function createEmptyActionFlow(): ActionFlow {
  return {
    nodes: [
      {
        id: "action-start",
        kind: "start-end",
        text: "Start",
        x: 384,
        y: 32,
      },
    ],
    edges: [],
  };
}

/** Next free slot, laid out in a 4-column grid across the canvas. */
export function nextActionNodePosition(
  nodes: ActionFlowNode[],
  kind: ActionFlowNodeKind,
): { x: number; y: number } {
  const { width, height } = getActionNodeSize(kind);
  const columns = 4;
  const index = nodes.length;
  const column = index % columns;
  const row = Math.floor(index / columns);
  const x = 32 + column * 224;
  const y = 32 + row * 168;
  return {
    x: clamp(snapToGrid(x), 0, ACTION_CANVAS_WIDTH - width),
    y: clamp(snapToGrid(y), 0, ACTION_CANVAS_HEIGHT - height),
  };
}

export function snapToGrid(value: number): number {
  return Math.round(value / ACTION_GRID_SIZE) * ACTION_GRID_SIZE;
}

/**
 * Re-flows shapes into a tidy three-column grid, preserving the current
 * top-to-bottom reading order. Handy before printing.
 */
export function tidyActionFlow(flow: ActionFlow): ActionFlow {
  const columns = 3;
  const cellWidth = 288;
  const cellHeight = 184;
  const ordered = [...flow.nodes].sort(
    (a, b) => a.y - b.y || a.x - b.x,
  );

  return {
    ...flow,
    nodes: ordered.map((node, index) => {
      const { width, height } = getActionNodeSize(node.kind);
      const column = index % columns;
      const row = Math.floor(index / columns);
      return {
        ...node,
        x: clamp(
          snapToGrid(32 + column * cellWidth),
          0,
          ACTION_CANVAS_WIDTH - width,
        ),
        y: clamp(
          snapToGrid(32 + row * cellHeight),
          0,
          ACTION_CANVAS_HEIGHT - height,
        ),
      };
    }),
  };
}

export function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
}

export function clampActionNodePosition(
  kind: ActionFlowNodeKind,
  x: number,
  y: number,
): { x: number; y: number } {
  const { width, height } = getActionNodeSize(kind);
  return {
    x: clamp(x, 0, ACTION_CANVAS_WIDTH - width),
    y: clamp(y, 0, ACTION_CANVAS_HEIGHT - height),
  };
}

export interface ActionFlowRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function getActionNodeRect(node: ActionFlowNode): ActionFlowRect {
  const { width, height } = getActionNodeSize(node.kind);
  return { x: node.x, y: node.y, width, height };
}

export function getActionNodeCenter(node: ActionFlowNode): {
  x: number;
  y: number;
} {
  const rect = getActionNodeRect(node);
  return {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  };
}

function intersectFromCenter(
  node: ActionFlowNode,
  target: { x: number; y: number },
): { x: number; y: number } {
  const rect = getActionNodeRect(node);
  const center = getActionNodeCenter(node);
  const dx = target.x - center.x;
  const dy = target.y - center.y;

  if (dx === 0 && dy === 0) {
    return center;
  }

  const scaleX = dx !== 0 ? rect.width / 2 / Math.abs(dx) : Infinity;
  const scaleY = dy !== 0 ? rect.height / 2 / Math.abs(dy) : Infinity;
  const scale = Math.min(scaleX, scaleY);

  return { x: center.x + dx * scale, y: center.y + dy * scale };
}

export interface ActionEdgeGeometry {
  from: { x: number; y: number };
  to: { x: number; y: number };
  mid: { x: number; y: number };
  angleDeg: number;
}

/** Line endpoints trimmed to the node borders, plus an arrow angle. */
export function getActionEdgeGeometry(
  flow: ActionFlow,
  edge: ActionFlowEdge,
): ActionEdgeGeometry | null {
  const fromNode = flow.nodes.find((node) => node.id === edge.from);
  const toNode = flow.nodes.find((node) => node.id === edge.to);
  if (!fromNode || !toNode) {
    return null;
  }

  const fromCenter = getActionNodeCenter(fromNode);
  const toCenter = getActionNodeCenter(toNode);
  const from = intersectFromCenter(fromNode, toCenter);
  const to = intersectFromCenter(toNode, fromCenter);

  return {
    from,
    to,
    mid: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 },
    angleDeg:
      (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI,
  };
}

/* -------------------------------------------------------------------------- */
/* Migration                                                                  */
/* -------------------------------------------------------------------------- */

function normalizeNode(
  value: unknown,
  index: number,
): ActionFlowNode | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as Partial<ActionFlowNode>;
  if (typeof candidate.id !== "string" || candidate.id.length === 0) {
    return null;
  }

  const kind = isActionFlowNodeKind(candidate.kind)
    ? candidate.kind
    : "process";
  const { width, height } = getActionNodeSize(kind);

  return {
    id: candidate.id,
    kind,
    text:
      typeof candidate.text === "string"
        ? candidate.text.slice(0, MAX_NODE_TEXT_LENGTH)
        : "",
    x: Number.isFinite(candidate.x)
      ? clamp(candidate.x as number, 0, ACTION_CANVAS_WIDTH - width)
      : snapToGrid(32 + (index % 4) * 224),
    y: Number.isFinite(candidate.y)
      ? clamp(candidate.y as number, 0, ACTION_CANVAS_HEIGHT - height)
      : snapToGrid(32 + Math.floor(index / 4) * 168),
  };
}

/**
 * Repairs a saved flow. A missing flow becomes the default start shape, but an
 * intentionally emptied flow (no nodes) is preserved.
 */
export function normalizeActionFlow(value: unknown): ActionFlow {
  if (!value || typeof value !== "object") {
    return createEmptyActionFlow();
  }

  const candidate = value as Partial<ActionFlow>;
  if (!Array.isArray(candidate.nodes)) {
    return createEmptyActionFlow();
  }

  const seen = new Set<string>();
  const nodes: ActionFlowNode[] = [];
  candidate.nodes.forEach((item, index) => {
    const node = normalizeNode(item, index);
    if (node && !seen.has(node.id)) {
      seen.add(node.id);
      nodes.push(node);
    }
  });

  const edges: ActionFlowEdge[] = [];
  const seenEdges = new Set<string>();
  if (Array.isArray(candidate.edges)) {
    candidate.edges.forEach((item) => {
      if (!item || typeof item !== "object") {
        return;
      }
      const edge = item as Partial<ActionFlowEdge>;
      if (
        typeof edge.id !== "string" ||
        edge.id.length === 0 ||
        typeof edge.from !== "string" ||
        typeof edge.to !== "string" ||
        edge.from === edge.to ||
        !seen.has(edge.from) ||
        !seen.has(edge.to)
      ) {
        return;
      }

      const pair = `${edge.from}->${edge.to}`;
      if (seenEdges.has(pair)) {
        return;
      }
      seenEdges.add(pair);
      edges.push({
        id: edge.id,
        from: edge.from,
        to: edge.to,
        ...(typeof edge.label === "string" && edge.label.length > 0
          ? { label: edge.label.slice(0, 40) }
          : {}),
      });
    });
  }

  return { nodes, edges };
}

/* -------------------------------------------------------------------------- */
/* SVG export (print sheet and PNG)                                           */
/* -------------------------------------------------------------------------- */

export interface ActionFlowSvgOptions {
  /** Main heading, usually "<building name> — Plan of action". */
  title: string;
  /** Small line under the title, usually the vertical label. */
  subtitle?: string;
  /** Small print at the bottom of the sheet. */
  footer?: string;
}

const EXPORT_FONT =
  "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif";
const EXPORT_COLORS = {
  background: "#ffffff",
  foreground: "#0f172a",
  muted: "#55677d",
  border: "#cbd5e1",
  brand: "#0f766e",
  brandSoft: "#e6f6f3",
  noteSoft: "#f4f7fa",
  noteBorder: "#94a3b8",
};

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function wrapText(
  text: string,
  maxChars: number,
  maxLines: number,
): string[] {
  const words = text.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length === 0) {
    return [];
  }

  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
      continue;
    }

    if (current) {
      lines.push(current);
      current = "";
    }

    if (word.length <= maxChars) {
      current = word;
      continue;
    }

    // A single long word: split it into chunks.
    for (let index = 0; index < word.length; index += maxChars) {
      const chunk = word.slice(index, index + maxChars);
      if (index + maxChars >= word.length) {
        current = chunk;
      } else {
        lines.push(chunk);
      }
    }
  }

  if (current) {
    lines.push(current);
  }

  if (lines.length > maxLines) {
    const trimmed = lines.slice(0, maxLines);
    const last = trimmed[maxLines - 1];
    trimmed[maxLines - 1] =
      last.length > maxChars - 1 ? last.slice(0, maxChars - 1) : last;
    trimmed[maxLines - 1] = `${trimmed[maxLines - 1].trimEnd()}…`;
    return trimmed;
  }

  return lines;
}

function textBlock(
  lines: string[],
  centerX: number,
  centerY: number,
  fill: string,
  options: { weight?: number; fontSize?: number; lineHeight?: number } = {},
): string {
  if (lines.length === 0) {
    return "";
  }

  const fontSize = options.fontSize ?? 14;
  const lineHeight = options.lineHeight ?? 18;
  const weight = options.weight ?? 500;
  const firstBaseline =
    centerY - ((lines.length - 1) * lineHeight) / 2 + fontSize / 3;

  const spans = lines
    .map(
      (line, index) =>
        `<tspan x="${centerX}" y="${
          firstBaseline + index * lineHeight
        }">${escapeXml(line)}</tspan>`,
    )
    .join("");

  return `<text text-anchor="middle" font-family="${EXPORT_FONT}" font-size="${fontSize}" font-weight="${weight}" fill="${fill}">${spans}</text>`;
}

function renderExportNode(node: ActionFlowNode, offsetX: number, offsetY: number): string {
  const { width, height } = getActionNodeSize(node.kind);
  const x = node.x + offsetX;
  const y = node.y + offsetY;
  const centerX = x + width / 2;
  const centerY = y + height / 2;
  const label = node.text.trim();

  if (node.kind === "decision") {
    const half = Math.min(width, height) / 2;
    const lines = wrapText(label, Math.max(10, Math.floor(half * 0.9)), 4);
    return [
      `<polygon points="${centerX},${centerY - half} ${centerX + half},${centerY} ${centerX},${centerY + half} ${centerX - half},${centerY}" fill="${EXPORT_COLORS.background}" stroke="${EXPORT_COLORS.brand}" stroke-width="1.5" />`,
      textBlock(lines, centerX, centerY, EXPORT_COLORS.foreground),
    ].join("");
  }

  if (node.kind === "start-end") {
    const lines = wrapText(label, Math.floor((width - 28) / 7.4), 2);
    return [
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="${height / 2}" fill="${EXPORT_COLORS.brandSoft}" stroke="${EXPORT_COLORS.brand}" stroke-width="1.5" />`,
      textBlock(lines, centerX, centerY, EXPORT_COLORS.foreground, {
        weight: 600,
      }),
    ].join("");
  }

  if (node.kind === "note") {
    const lines = wrapText(label, Math.floor((width - 28) / 7.2), 4);
    return [
      `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${EXPORT_COLORS.noteSoft}" stroke="${EXPORT_COLORS.noteBorder}" stroke-width="1.4" stroke-dasharray="6 4" />`,
      textBlock(lines, centerX, centerY, EXPORT_COLORS.muted),
    ].join("");
  }

  const lines = wrapText(label, Math.floor((width - 28) / 7.2), 4);
  return [
    `<rect x="${x}" y="${y}" width="${width}" height="${height}" rx="12" fill="${EXPORT_COLORS.background}" stroke="${EXPORT_COLORS.brand}" stroke-width="1.5" />`,
    textBlock(lines, centerX, centerY, EXPORT_COLORS.foreground),
  ].join("");
}

/**
 * Builds a self-contained SVG document for the print sheet and the PNG export.
 * It uses no external fonts or images so it can be rasterised on a canvas.
 */
export function serializeActionFlowToSvg(
  flow: ActionFlow,
  options: ActionFlowSvgOptions,
): string {
  const padding = 40;
  const titleHeight = 80;
  const nodes = flow.nodes;

  let contentWidth = 640;
  let contentHeight = 260;
  let minX = 0;
  let minY = 0;

  if (nodes.length > 0) {
    let maxX = 0;
    let maxY = 0;
    minX = Infinity;
    minY = Infinity;

    for (const node of nodes) {
      const rect = getActionNodeRect(node);
      minX = Math.min(minX, rect.x);
      minY = Math.min(minY, rect.y);
      maxX = Math.max(maxX, rect.x + rect.width);
      maxY = Math.max(maxY, rect.y + rect.height);
    }

    contentWidth = Math.max(maxX - minX, 480);
    contentHeight = Math.max(maxY - minY, 160);
  }

  const width = Math.max(contentWidth + padding * 2, 640);
  const footerLines = options.footer
    ? wrapText(options.footer, Math.floor((width - padding * 2) / 6.6), 3)
    : [];
  const footerHeight = footerLines.length > 0 ? footerLines.length * 15 + 24 : 0;
  const height = titleHeight + contentHeight + padding + footerHeight;

  // Center the content block inside the padded frame.
  const contentOffsetX = padding + (width - padding * 2 - contentWidth) / 2;
  const offsetY = titleHeight;

  const parts: string[] = [];
  parts.push(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(
      width,
    )}" height="${Math.round(
      height,
    )}" viewBox="0 0 ${Math.round(width)} ${Math.round(
      height,
    )}" role="img">`,
  );
  parts.push(
    `<rect x="0" y="0" width="${Math.round(width)}" height="${Math.round(
      height,
    )}" fill="${EXPORT_COLORS.background}" />`,
  );
  parts.push(
    `<text x="${padding}" y="36" font-family="${EXPORT_FONT}" font-size="20" font-weight="700" fill="${EXPORT_COLORS.foreground}">${escapeXml(
      options.title,
    )}</text>`,
  );
  if (options.subtitle) {
    parts.push(
      `<text x="${padding}" y="58" font-family="${EXPORT_FONT}" font-size="12" fill="${EXPORT_COLORS.muted}">${escapeXml(
        options.subtitle,
      )}</text>`,
    );
  }

  if (nodes.length === 0) {
    parts.push(
      `<text x="${Math.round(width / 2)}" y="${Math.round(
        titleHeight + contentHeight / 2,
      )}" text-anchor="middle" font-family="${EXPORT_FONT}" font-size="14" fill="${EXPORT_COLORS.muted}">No steps yet.</text>`,
    );
  } else {
    parts.push(
      `<g transform="translate(${Math.round(contentOffsetX - minX)} ${Math.round(
        offsetY - minY,
      )})">`,
    );

    // Nodes first, then connections so arrowheads stay visible.
    for (const node of nodes) {
      parts.push(renderExportNode(node, 0, 0));
    }

    for (const edge of flow.edges) {
      const geometry = getActionEdgeGeometry(flow, edge);
      if (!geometry) {
        continue;
      }
      parts.push(
        `<line x1="${geometry.from.x}" y1="${geometry.from.y}" x2="${geometry.to.x}" y2="${geometry.to.y}" stroke="${EXPORT_COLORS.muted}" stroke-width="1.6" marker-end="url(#action-flow-arrow)" />`,
      );
      if (edge.label) {
        parts.push(
          `<text x="${geometry.mid.x}" y="${geometry.mid.y - 6}" text-anchor="middle" font-family="${EXPORT_FONT}" font-size="11" font-weight="600" fill="${EXPORT_COLORS.foreground}" paint-order="stroke" stroke="${EXPORT_COLORS.background}" stroke-width="4">${escapeXml(
            edge.label,
          )}</text>`,
        );
      }
    }

    parts.push("</g>");
  }

  parts.push(
    `<defs><marker id="action-flow-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="${EXPORT_COLORS.muted}" /></marker></defs>`,
  );

  if (footerLines.length > 0) {
    const footerTop = titleHeight + contentHeight + padding / 2;
    footerLines.forEach((line, index) => {
      parts.push(
        `<text x="${padding}" y="${Math.round(
          footerTop + index * 15,
        )}" font-family="${EXPORT_FONT}" font-size="10" fill="${EXPORT_COLORS.muted}">${escapeXml(
          line,
        )}</text>`,
      );
    });
  }

  parts.push("</svg>");
  return parts.join("");
}
