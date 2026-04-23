import type {
  ActionType,
  HighlightMap,
  OperationRequest,
  StepSnapshot,
} from "../types";
import { heapArrayToTree, treeToVisuals, type SimpleTreeNode } from "../utils/layout";

export function makeStep(
  title: string,
  description: string,
  reason: string,
  action: ActionType,
  root: SimpleTreeNode | null,
  highlights: HighlightMap = {},
  line?: number,
  pause = false,
): StepSnapshot {
  const { nodes, edges } = treeToVisuals(root);
  return { title, description, reason, action, nodes, edges, highlights, line, pause };
}

export function makeHeapStep(
  title: string,
  description: string,
  reason: string,
  action: ActionType,
  values: number[],
  highlights: HighlightMap = {},
  line?: number,
  pause = false,
): StepSnapshot {
  const { nodes, edges } = treeToVisuals(heapArrayToTree(values));
  return { title, description, reason, action, nodes, edges, highlights, line, pause };
}

export function uniqueId(prefix: string, value: number, counter: number) {
  return `${prefix}-${value}-${counter}`;
}

export function applyDatasetOperation(dataset: number[], operation: OperationRequest): number[] {
  if (operation.type === "insert" && typeof operation.value === "number") {
    return [...dataset, operation.value];
  }
  if (operation.type === "delete" && typeof operation.value === "number") {
    const index = dataset.indexOf(operation.value);
    if (index === -1) {
      return dataset.slice();
    }
    return dataset.filter((_, current) => current !== index);
  }
  if (
    operation.type === "update" &&
    typeof operation.oldValue === "number" &&
    typeof operation.newValue === "number"
  ) {
    const index = dataset.indexOf(operation.oldValue);
    if (index === -1) {
      return dataset.slice();
    }
    const next = dataset.slice();
    next[index] = operation.newValue;
    return next;
  }
  return dataset.slice();
}
