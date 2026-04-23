export type StructureId =
  | "avl"
  | "red-black"
  | "binary-heap"
  | "b-tree"
  | "trie"
  | "segment-tree"
  | "fenwick-tree"
  | "graph"
  | "queue"
  | "stack"
  | "hash-table";

export type OperationType = "insert" | "delete" | "search" | "update";
export type ActionType =
  | "idle"
  | "compare"
  | "traverse"
  | "insert"
  | "delete"
  | "update"
  | "rotate"
  | "recolor"
  | "rebalance"
  | "heapify"
  | "result";

export interface VisualNode {
  id: string;
  value: number | string;
  x: number;
  y: number;
  color?: "red" | "black" | "accent" | "neutral";
  balanceFactor?: number;
  metadata?: string;
}

export interface VisualEdge {
  from: string;
  to: string;
}

export interface HighlightMap {
  active?: string[];
  compared?: string[];
  path?: string[];
  updated?: string[];
}

export interface StepSnapshot {
  title: string;
  description: string;
  reason: string;
  action: ActionType;
  nodes: VisualNode[];
  edges: VisualEdge[];
  highlights: HighlightMap;
  line?: number;
  pause?: boolean;
}

export interface OperationRequest {
  type: OperationType;
  value?: number;
  oldValue?: number;
  newValue?: number;
}

export interface GeneratedSequence {
  steps: StepSnapshot[];
  dataset: number[];
  summary: string;
}

export interface PseudocodeLine {
  number: number;
  text: string;
}

export interface VisualizerDefinition {
  id: StructureId;
  label: string;
  description: string;
  supportsUpdate: boolean;
  status: "ready" | "coming-soon";
  demoDataset: number[];
  demoOperations: OperationRequest[];
  pseudocode: Record<OperationType, PseudocodeLine[]>;
  runOperation: (dataset: number[], operation: OperationRequest) => GeneratedSequence;
}
