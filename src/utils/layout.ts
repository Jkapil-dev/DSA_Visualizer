import type { VisualEdge, VisualNode } from "../types";

export interface SimpleTreeNode {
  id: string;
  value: number | string;
  left?: SimpleTreeNode | null;
  right?: SimpleTreeNode | null;
  color?: "red" | "black" | "accent" | "neutral";
  balanceFactor?: number;
  metadata?: string;
}

function collectLevels(
  node: SimpleTreeNode | null | undefined,
  depth: number,
  buckets: Map<number, SimpleTreeNode[]>,
) {
  if (!node) {
    return;
  }
  const bucket = buckets.get(depth) ?? [];
  bucket.push(node);
  buckets.set(depth, bucket);
  collectLevels(node.left, depth + 1, buckets);
  collectLevels(node.right, depth + 1, buckets);
}

export function treeToVisuals(root: SimpleTreeNode | null | undefined): {
  nodes: VisualNode[];
  edges: VisualEdge[];
} {
  if (!root) {
    return { nodes: [], edges: [] };
  }

  const levels = new Map<number, SimpleTreeNode[]>();
  collectLevels(root, 0, levels);
  const maxDepth = Math.max(...levels.keys());
  const positions = new Map<string, { x: number; y: number }>();

  for (const [depth, nodes] of levels.entries()) {
    nodes.forEach((node, index) => {
      const segmentWidth = 920 / (nodes.length + 1);
      positions.set(node.id, {
        x: segmentWidth * (index + 1),
        y: 90 + depth * (maxDepth > 3 ? 90 : 110),
      });
    });
  }

  const visualNodes: VisualNode[] = [];
  const visualEdges: VisualEdge[] = [];

  const walk = (node: SimpleTreeNode | null | undefined) => {
    if (!node) {
      return;
    }
    const point = positions.get(node.id)!;
    visualNodes.push({
      id: node.id,
      value: node.value,
      x: point.x,
      y: point.y,
      color: node.color,
      balanceFactor: node.balanceFactor,
      metadata: node.metadata,
    });
    if (node.left) {
      visualEdges.push({ from: node.id, to: node.left.id });
    }
    if (node.right) {
      visualEdges.push({ from: node.id, to: node.right.id });
    }
    walk(node.left);
    walk(node.right);
  };

  walk(root);
  return { nodes: visualNodes, edges: visualEdges };
}

export function heapArrayToTree(values: number[]): SimpleTreeNode | null {
  if (values.length === 0) {
    return null;
  }

  const nodes = values.map((value, index) => ({
    id: `heap-${index}`,
    value,
    color: "accent" as const,
    metadata: `i:${index}`,
  }));

  const build = (index: number): SimpleTreeNode | null => {
    if (index >= nodes.length) {
      return null;
    }
    return {
      ...nodes[index],
      left: build(index * 2 + 1),
      right: build(index * 2 + 2),
    };
  };

  return build(0);
}
