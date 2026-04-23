import type {
  GeneratedSequence,
  OperationRequest,
  OperationType,
  PseudocodeLine,
  StepSnapshot,
  VisualEdge,
  VisualNode,
  VisualizerDefinition,
} from "../types";

const operations: OperationType[] = ["insert", "delete", "search", "update"];

function basePseudo(label: string): Record<OperationType, PseudocodeLine[]> {
  return {
    insert: [
      { number: 1, text: `Read the incoming value for ${label}.` },
      { number: 2, text: "Find the position affected by the operation." },
      { number: 3, text: "Apply the structural change and refresh the visual state." },
    ],
    delete: [
      { number: 1, text: `Locate the removable item in ${label}.` },
      { number: 2, text: "Remove or detach the selected value." },
      { number: 3, text: "Explain the resulting invariant." },
    ],
    search: [
      { number: 1, text: "Start from the valid entry point." },
      { number: 2, text: "Visit candidates in algorithm order." },
      { number: 3, text: "Stop when found or when all candidates are exhausted." },
    ],
    update: [
      { number: 1, text: "Locate the affected value or index." },
      { number: 2, text: "Apply the new value." },
      { number: 3, text: "Repair derived metadata if needed." },
    ],
  };
}

function step(
  title: string,
  description: string,
  reason: string,
  action: StepSnapshot["action"],
  nodes: VisualNode[],
  edges: VisualEdge[] = [],
  active: string[] = [],
  line = 1,
): StepSnapshot {
  return { title, description, reason, action, nodes, edges, highlights: { active, path: active }, line };
}

function applyDataset(dataset: number[], operation: OperationRequest) {
  if (operation.type === "insert" && typeof operation.value === "number") return [...dataset, operation.value];
  if (operation.type === "delete") return dataset.slice(1);
  if (operation.type === "update" && typeof operation.oldValue === "number" && typeof operation.newValue === "number") {
    const next = dataset.slice();
    const index = Math.max(0, Math.min(next.length - 1, operation.oldValue));
    next[index] = operation.newValue;
    return next;
  }
  return dataset.slice();
}

function linearNodes(values: number[], y = 250, prefix = "item"): VisualNode[] {
  const gap = Math.min(120, 760 / Math.max(values.length, 1));
  const start = 490 - ((values.length - 1) * gap) / 2;
  return values.map((value, index) => ({ id: `${prefix}-${index}`, value, x: start + index * gap, y, color: "accent", metadata: `i:${index}` }));
}

function linearEdges(nodes: VisualNode[]): VisualEdge[] {
  return nodes.slice(1).map((node, index) => ({ from: nodes[index].id, to: node.id }));
}

function runQueue(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const next = applyDataset(dataset, operation);
  const initial = linearNodes(dataset, 250, "queue");
  const after = linearNodes(next, 250, "queue");
  const active = operation.type === "delete" ? [initial[0]?.id].filter(Boolean) as string[] : [after[after.length - 1]?.id].filter(Boolean) as string[];
  return {
    dataset: next,
    summary: `QUEUE ${operation.type.toUpperCase()} generated 3 debugging steps.`,
    steps: [
      step("Queue state", "Front is on the left; rear is on the right.", "Queues preserve FIFO order.", "idle", initial, linearEdges(initial), [initial[0]?.id].filter(Boolean) as string[]),
      step(operation.type === "insert" ? "Enqueue at rear" : operation.type === "delete" ? "Dequeue from front" : "Scan queue", `${operation.type} runs against the FIFO sequence.`, "Only the front is removed; new values enter at the rear.", operation.type === "insert" ? "insert" : operation.type === "delete" ? "delete" : "compare", after, linearEdges(after), active, 2),
      step("Queue invariant restored", "The queue remains ordered from front to rear.", "FIFO semantics are preserved after the operation.", "result", after, linearEdges(after), active, 3),
    ],
  };
}

function runStack(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const next = operation.type === "delete" ? dataset.slice(0, -1) : applyDataset(dataset, operation);
  const make = (values: number[]) => values.map((value, index) => ({ id: `stack-${index}`, value, x: 490, y: 430 - index * 58, color: "accent" as const, metadata: index === values.length - 1 ? "top" : "" }));
  const initial = make(dataset);
  const after = make(next);
  return {
    dataset: next,
    summary: `STACK ${operation.type.toUpperCase()} generated 3 debugging steps.`,
    steps: [
      step("Stack state", "Top of stack is the highest visible block.", "Stacks preserve LIFO order.", "idle", initial, [], [initial[initial.length - 1]?.id].filter(Boolean) as string[]),
      step(operation.type === "insert" ? "Push top" : operation.type === "delete" ? "Pop top" : "Inspect top-down", "The operation touches the stack top first.", "Only the top item is directly accessible in a stack.", operation.type === "insert" ? "insert" : operation.type === "delete" ? "delete" : "compare", after, [], [after[after.length - 1]?.id].filter(Boolean) as string[], 2),
      step("Stack invariant restored", "The stack remains a clean LIFO sequence.", "All future pops still remove the newest remaining item.", "result", after, [], [after[after.length - 1]?.id].filter(Boolean) as string[], 3),
    ],
  };
}

function runHash(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const buckets = Array.from({ length: 5 }, (_, bucket) => dataset.filter((value) => value % 5 === bucket));
  const next = applyDataset(dataset, operation);
  const make = (values: number[]) => {
    const nodes: VisualNode[] = [];
    const edges: VisualEdge[] = [];
    Array.from({ length: 5 }, (_, bucket) => values.filter((value) => value % 5 === bucket)).forEach((chain, bucket) => {
      const bucketNode = { id: `hash-b-${bucket}`, value: `B${bucket}`, x: 145 + bucket * 170, y: 120, color: "neutral" as const };
      nodes.push(bucketNode);
      chain.forEach((value, index) => {
        const node = { id: `hash-${bucket}-${index}`, value, x: bucketNode.x, y: 205 + index * 68, color: "accent" as const, metadata: `h=${bucket}` };
        nodes.push(node);
        edges.push({ from: index === 0 ? bucketNode.id : `hash-${bucket}-${index - 1}`, to: node.id });
      });
    });
    return { nodes, edges };
  };
  const initial = make(dataset);
  const after = make(next);
  const target = typeof operation.value === "number" ? `hash-b-${operation.value % 5}` : undefined;
  return { dataset: next, summary: `HASH TABLE ${operation.type.toUpperCase()} generated ${3 + buckets.length} debugging steps.`, steps: [
    step("Hash table buckets", "Values are grouped by value mod 5 for collision chaining.", "Hashing narrows search to one bucket before checking a chain.", "idle", initial.nodes, initial.edges),
    step("Compute hash", typeof operation.value === "number" ? `${operation.value} mod 5 = ${operation.value % 5}` : "Use the key hash to choose a bucket.", "The hash function maps a large key space into fixed buckets.", "compare", initial.nodes, initial.edges, target ? [target] : [], 1),
    step("Resolve chain", "Collisions are represented as vertical linked chains.", "Separate chaining preserves all colliding keys without overwriting them.", operation.type === "insert" ? "insert" : operation.type === "delete" ? "delete" : "compare", after.nodes, after.edges, target ? [target] : [], 2),
    step("Hash table updated", "The bucket and chain view now reflects the operation.", "Only one bucket should be affected by a normal hash table operation.", "result", after.nodes, after.edges, target ? [target] : [], 3),
  ] };
}

function runTrie(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const words = dataset.map(String);
  const query = String(operation.value ?? dataset[0] ?? 0);
  const root: VisualNode = { id: "trie-root", value: "root", x: 490, y: 80, color: "neutral" };
  const nodes: VisualNode[] = [root];
  const edges: VisualEdge[] = [];
  const seen = new Map<string, VisualNode>([["", root]]);
  words.forEach((word) => {
    let prefix = "";
    [...word].forEach((char, depth) => {
      const nextPrefix = prefix + char;
      if (!seen.has(nextPrefix)) {
        const siblings = Array.from(seen.keys()).filter((key) => key.length === depth + 1).length;
        const node = { id: `trie-${nextPrefix}`, value: char, x: 160 + siblings * 85, y: 155 + depth * 72, color: "accent" as const, metadata: nextPrefix };
        seen.set(nextPrefix, node);
        nodes.push(node);
        edges.push({ from: seen.get(prefix)!.id, to: node.id });
      }
      prefix = nextPrefix;
    });
  });
  const path = [...query].map((_, index) => `trie-${query.slice(0, index + 1)}`).filter((id) => nodes.some((node) => node.id === id));
  return { dataset: operation.type === "insert" && typeof operation.value === "number" ? [...dataset, operation.value] : dataset.slice(), summary: `TRIE ${operation.type.toUpperCase()} generated character-path steps.`, steps: [
    step("Trie root", "Every word begins at the shared root.", "Tries reuse common prefixes instead of storing each word separately.", "idle", nodes, edges, [root.id]),
    step("Character path", `Trace ${query} one character at a time.`, "Each edge consumes one character from the key or prefix.", "traverse", nodes, edges, path, 2),
    step(path.length === query.length ? "Word or prefix matched" : "Path stopped", path.length === query.length ? `${query} is represented by a full path.` : `${query} diverges before all characters are matched.`, "A missing child means the prefix no longer exists in the trie.", "result", nodes, edges, path, 3),
  ] };
}

function treeArrayNodes(values: number[], prefix: string) {
  const nodes = values.map((value, index) => ({ id: `${prefix}-${index}`, value, x: 80 + (index + 1) * (840 / (values.length + 1)), y: 100 + Math.floor(Math.log2(index + 1)) * 95, color: "accent" as const, metadata: `i:${index}` }));
  const edges = nodes.slice(1).map((node, index) => ({ from: `${prefix}-${Math.floor((index + 1 - 1) / 2)}`, to: node.id }));
  return { nodes, edges };
}

function runSegment(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const base = dataset.length ? dataset : [2, 4, 6, 8];
  const tree = base.concat([base.reduce((a, b) => a + b, 0)]).sort((a, b) => b - a);
  const visual = treeArrayNodes(tree, "seg");
  const active = visual.nodes.slice(0, Math.min(3, visual.nodes.length)).map((node) => node.id);
  return { dataset: applyDataset(dataset, operation), summary: "SEGMENT TREE generated build/query/update steps.", steps: [
    step("Build segment tree", "Leaves hold array values; parents hold range sums.", "Segment trees precompute intervals so range queries skip irrelevant sections.", "insert", visual.nodes, visual.edges),
    step("Range decomposition", "Highlight nodes that cover the requested range.", "A query is answered by combining disjoint covered intervals.", "compare", visual.nodes, visual.edges, active, 2),
    step("Update propagation", "A changed index refreshes every ancestor range sum.", "Only O(log n) ancestors need repair after a point update.", "update", visual.nodes, visual.edges, active, 3),
  ] };
}

function runFenwick(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const values = dataset.length ? dataset : [2, 4, 6, 8, 10];
  const bit = values.map((_, index) => values.slice(index - ((index + 1) & -(index + 1)) + 1, index + 1).reduce((a, b) => a + b, 0));
  const nodes = linearNodes(bit, 250, "bit");
  return { dataset: applyDataset(dataset, operation), summary: "FENWICK TREE generated prefix/range/update steps.", steps: [
    step("Fenwick internal array", "Each cell stores a lowbit-sized partial sum.", "Binary indexed trees compress prefix information into an array.", "idle", nodes),
    step("Follow lowbit jumps", "Move by i -= i & -i for prefix sum or i += i & -i for update.", "Lowbit jumps touch only the ranges affected by an index.", "traverse", nodes, [], nodes.filter((_, index) => index % 2 === 0).map((node) => node.id), 2),
    step("Prefix/range answer", "Combine selected partial sums to answer the query.", "Range sum is prefix(right) - prefix(left - 1).", "result", nodes, [], nodes.slice(0, 3).map((node) => node.id), 3),
  ] };
}

function runGraph(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const values = dataset.length ? dataset : [1, 2, 3, 4, 5, 6];
  const nodes = values.map((value, index) => ({ id: `graph-${index}`, value, x: 490 + Math.cos((index / values.length) * Math.PI * 2) * 250, y: 260 + Math.sin((index / values.length) * Math.PI * 2) * 160, color: "accent" as const }));
  const edges = nodes.map((node, index) => ({ from: node.id, to: nodes[(index + 1) % nodes.length].id }));
  const path = nodes.slice(0, Math.min(4, nodes.length)).map((node) => node.id);
  return { dataset: applyDataset(dataset, operation), summary: "GRAPH generated BFS/DFS/shortest-path preview steps.", steps: [
    step("Graph loaded", "Nodes are connected in a preview network.", "Graph visualizations focus on traversal order rather than sorted placement.", "idle", nodes, edges),
    step("BFS frontier", "Visit neighbors level by level from the start node.", "BFS discovers shortest unweighted paths by expanding the frontier evenly.", "traverse", nodes, edges, path, 2),
    step("DFS / shortest path preview", "The highlighted path shows one explored route.", "DFS dives deeply; shortest path tracks predecessor links from BFS.", "result", nodes, edges, path, 3),
  ] };
}

function runBTree(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const values = [...dataset].sort((a, b) => a - b);
  const groups = Array.from({ length: Math.ceil(values.length / 3) }, (_, index) => values.slice(index * 3, index * 3 + 3));
  const nodes: VisualNode[] = groups.map((group, index) => ({ id: `btree-${index}`, value: `[${group.join("|")}]`, x: 180 + index * 210, y: index === 0 ? 125 : 280, color: "accent", metadata: `${group.length} keys` }));
  const edges = nodes.slice(1).map((node) => ({ from: nodes[0].id, to: node.id }));
  return { dataset: applyDataset(dataset, operation), summary: "B-TREE generated insert/split/traversal steps.", steps: [
    step("Multi-key node", "A B-Tree node can hold multiple sorted keys.", "Wide nodes reduce height and keep disk/page access efficient.", "idle", nodes, edges, [nodes[0]?.id].filter(Boolean) as string[]),
    step("Insert into leaf", "Place the key in sorted order within a leaf node.", "B-Tree insertions happen at leaves before split repair.", "insert", nodes, edges, [nodes[nodes.length - 1]?.id].filter(Boolean) as string[], 2),
    step("Split if full", "Overflow promotes a middle key and divides the node.", "Splits preserve all leaves at the same depth.", "rebalance", nodes, edges, nodes.map((node) => node.id), 3),
  ] };
}

function define(
  id: VisualizerDefinition["id"],
  label: string,
  description: string,
  demoDataset: number[],
  runOperation: VisualizerDefinition["runOperation"],
  supportsUpdate = true,
): VisualizerDefinition {
  return {
    id,
    label,
    description,
    supportsUpdate,
    status: "ready",
    demoDataset,
    demoOperations: [
      { type: "insert", value: demoDataset[demoDataset.length - 1] + 3 },
      { type: "search", value: demoDataset[0] },
      { type: "delete", value: demoDataset[0] },
    ],
    pseudocode: basePseudo(label),
    runOperation,
  };
}

export const extendedDefinitions: VisualizerDefinition[] = [
  define("trie", "Trie", "Prefix tree with character-path animation.", [10, 101, 11, 20], runTrie),
  define("segment-tree", "Segment Tree", "Range sum tree with query and point-update explanations.", [2, 4, 6, 8, 10], runSegment),
  define("fenwick-tree", "Fenwick Tree", "Binary indexed tree for prefix sums and lowbit jumps.", [2, 4, 6, 8, 10], runFenwick),
  define("queue", "Queue", "FIFO linear structure with enqueue/dequeue/front semantics.", [10, 20, 30, 40], runQueue, false),
  define("stack", "Stack", "LIFO linear structure with push/pop/top semantics.", [10, 20, 30, 40], runStack, false),
  define("hash-table", "Hash Table", "Bucketed key-value structure with collision chaining.", [10, 15, 21, 26, 32], runHash),
  define("graph", "Graph", "Traversal playground for BFS, DFS, and shortest-path previews.", [1, 2, 3, 4, 5, 6], runGraph, false),
  define("b-tree", "B-Tree", "Multi-key balanced tree with split-node explanations.", [10, 20, 30, 40, 50, 60, 70], runBTree),
];
