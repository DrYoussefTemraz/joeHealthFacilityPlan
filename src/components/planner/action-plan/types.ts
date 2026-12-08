export type FlowSelection =
  | { type: "node"; id: string }
  | { type: "edge"; id: string }
  | null;
