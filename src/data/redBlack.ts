import type {
  GeneratedSequence,
  OperationRequest,
  PseudocodeLine,
  VisualizerDefinition,
} from "../types";
import { applyDatasetOperation, makeStep, uniqueId } from "../engine/helpers";
import type { SimpleTreeNode } from "../utils/layout";

type Color = "red" | "black";

interface RBNode extends SimpleTreeNode {
  value: number;
  color: Color;
  left: RBNode | null;
  right: RBNode | null;
  parent: RBNode | null;
}

const rbPseudocode: Record<OperationRequest["type"], PseudocodeLine[]> = {
  insert: [
    { number: 1, text: "Insert the new key as a BST leaf colored RED." },
    { number: 2, text: "If the parent is BLACK, the tree is still valid." },
    { number: 3, text: "If parent and uncle are RED, recolor upward." },
    { number: 4, text: "Otherwise rotate and recolor to repair violations." },
    { number: 5, text: "Force the root to BLACK." },
  ],
  delete: [
    { number: 1, text: "Locate the target key." },
    { number: 2, text: "Remove it from the maintained key set." },
    { number: 3, text: "Rebuild the visual tree through legal insertions." },
  ],
  search: [
    { number: 1, text: "Compare target with current key." },
    { number: 2, text: "Move left or right using BST ordering." },
    { number: 3, text: "Stop when found or when traversal reaches null." },
  ],
  update: [
    { number: 1, text: "Delete the old key from the set." },
    { number: 2, text: "Insert the new key using Red-Black repair rules." },
  ],
};

function cloneTree(node: RBNode | null): RBNode | null {
  if (!node) {
    return null;
  }
  const cloned: RBNode = {
    id: node.id,
    value: node.value,
    color: node.color,
    left: cloneTree(node.left),
    right: cloneTree(node.right),
    parent: null,
    metadata: node.metadata,
    balanceFactor: node.balanceFactor,
  };
  if (cloned.left) cloned.left.parent = cloned;
  if (cloned.right) cloned.right.parent = cloned;
  return cloned;
}

function leftRotate(root: RBNode | null, x: RBNode): RBNode | null {
  const y = x.right!;
  x.right = y.left;
  if (y.left) y.left.parent = x;
  y.parent = x.parent;
  if (!x.parent) {
    root = y;
  } else if (x === x.parent.left) {
    x.parent.left = y;
  } else {
    x.parent.right = y;
  }
  y.left = x;
  x.parent = y;
  return root;
}

function rightRotate(root: RBNode | null, y: RBNode): RBNode | null {
  const x = y.left!;
  y.left = x.right;
  if (x.right) x.right.parent = y;
  x.parent = y.parent;
  if (!y.parent) {
    root = x;
  } else if (y === y.parent.left) {
    y.parent.left = x;
  } else {
    y.parent.right = x;
  }
  x.right = y;
  y.parent = x;
  return root;
}

function materialize(node: RBNode | null): RBNode | null {
  if (!node) return null;
  const next: RBNode = {
    id: node.id,
    value: node.value,
    color: node.color,
    left: materialize(node.left),
    right: materialize(node.right),
    parent: null,
    metadata: node.metadata,
    balanceFactor: node.balanceFactor,
  };
  if (next.left) next.left.parent = next;
  if (next.right) next.right.parent = next;
  return next;
}

function runRedBlackOperation(dataset: number[], operation: OperationRequest): GeneratedSequence {
  let root: RBNode | null = null;
  let counter = 0;
  const steps = [];

  const push = (
    title: string,
    description: string,
    reason: string,
    action: "compare" | "traverse" | "insert" | "delete" | "update" | "rotate" | "recolor" | "result",
    line: number,
    highlights: { active?: string[]; compared?: string[]; path?: string[]; updated?: string[] } = {},
    pause = false,
  ) => {
    steps.push(makeStep(title, description, reason, action, cloneTree(materialize(root)), highlights, line, pause));
  };

  const findNode = (value: number) => {
    let current = root;
    const path: string[] = [];
    while (current) {
      path.push(current.id);
      push(
        "Compare",
        `${value} ${value < current.value ? "<" : value > current.value ? ">" : "="} ${current.value}`,
        value === current.value
          ? "A matching key ends the search."
          : value < current.value
            ? "Red-Black trees still follow BST left ordering."
            : "Red-Black trees still follow BST right ordering.",
        "compare",
        1,
        { active: [current.id], path: [...path] },
      );
      if (value === current.value) return current;
      current = value < current.value ? current.left : current.right;
    }
    return null;
  };

  const insertKey = (value: number, recordSteps: boolean) => {
    let parent: RBNode | null = null;
    let current = root;

    while (current) {
      parent = current;
      if (recordSteps) {
        push(
          "Compare",
          `${value} ${value < current.value ? "<" : value > current.value ? ">" : "="} ${current.value}`,
          value < current.value
            ? "The new key must stay in the left subtree."
            : value > current.value
              ? "The new key must stay in the right subtree."
              : "Duplicate keys are ignored in this visualizer.",
          "compare",
          1,
          { active: [current.id] },
        );
      }
      if (value < current.value) current = current.left;
      else if (value > current.value) current = current.right;
      else return;
    }

    const node: RBNode = {
      id: uniqueId("rb", value, counter++),
      value,
      color: "red",
      left: null,
      right: null,
      parent,
    };

    if (!parent) root = node;
    else if (value < parent.value) parent.left = node;
    else parent.right = node;

    if (recordSteps) {
      push(
        "Insert red node",
        `${value} is inserted as RED.`,
        "Red-Black insertion starts red so black-height is unchanged unless a red-red violation appears.",
        "insert",
        1,
        { active: [node.id], updated: [node.id] },
      );
    }

    let z = node;
    while (z.parent?.color === "red") {
      const parentNode = z.parent;
      const grandParent = parentNode.parent!;
      if (parentNode === grandParent.left) {
        const uncle = grandParent.right;
        if (uncle?.color === "red") {
          parentNode.color = "black";
          uncle.color = "black";
          grandParent.color = "red";
          if (recordSteps) {
            push(
              "Recolor",
              `Parent ${parentNode.value} and uncle ${uncle.value} are red.`,
              "Recoloring pushes the red-red violation upward without rotating.",
              "recolor",
              3,
              { active: [parentNode.id, uncle.id, grandParent.id] },
              true,
            );
          }
          z = grandParent;
        } else {
          if (z === parentNode.right) {
            z = parentNode;
            root = leftRotate(root, z);
            if (recordSteps) {
              push(
                "Rotate left",
                `Convert the inner bend near ${parentNode.value} into a straight line.`,
                "A preliminary rotation turns the case into a standard outer imbalance.",
                "rotate",
                4,
                { active: [parentNode.id, grandParent.id] },
                true,
              );
            }
          }
          z.parent!.color = "black";
          grandParent.color = "red";
          root = rightRotate(root, grandParent);
          if (recordSteps) {
            push(
              "Rotate right + recolor",
              `Repair the red-red violation around ${grandParent.value}.`,
              "The outer case is fixed by rotating around the grandparent and repainting the local root black.",
              "rotate",
              4,
              { active: [parentNode.id, grandParent.id] },
              true,
            );
          }
        }
      } else {
        const uncle = grandParent.left;
        if (uncle?.color === "red") {
          parentNode.color = "black";
          uncle.color = "black";
          grandParent.color = "red";
          if (recordSteps) {
            push(
              "Recolor",
              `Parent ${parentNode.value} and uncle ${uncle.value} are red.`,
              "Recoloring preserves black height while moving the violation upward.",
              "recolor",
              3,
              { active: [parentNode.id, uncle.id, grandParent.id] },
              true,
            );
          }
          z = grandParent;
        } else {
          if (z === parentNode.left) {
            z = parentNode;
            root = rightRotate(root, z);
            if (recordSteps) {
              push(
                "Rotate right",
                `Convert the inner bend near ${parentNode.value} into an outer case.`,
                "This normalization step prepares the final rotation.",
                "rotate",
                4,
                { active: [parentNode.id, grandParent.id] },
                true,
              );
            }
          }
          z.parent!.color = "black";
          grandParent.color = "red";
          root = leftRotate(root, grandParent);
          if (recordSteps) {
            push(
              "Rotate left + recolor",
              `Repair the red-red violation around ${grandParent.value}.`,
              "The outer case is fixed by rotating at the grandparent and repainting the promoted node black.",
              "rotate",
              4,
              { active: [parentNode.id, grandParent.id] },
              true,
            );
          }
        }
      }
    }

    if (root) root.color = "black";
    if (recordSteps && root) {
      push(
        "Root black",
        "The root is repainted BLACK if needed.",
        "Red-Black trees always keep the root black to preserve the global invariants.",
        "result",
        5,
        { active: [root.id] },
      );
    }
  };

  dataset.forEach((value) => insertKey(value, false));
  steps.push(
    makeStep(
      "Initial state",
      "The current Red-Black tree is ready for guided debugging.",
      "The base snapshot is reconstructed through valid Red-Black insertions.",
      "idle",
      cloneTree(materialize(root)),
    ),
  );

  if (operation.type === "search" && typeof operation.value === "number") {
    const found = findNode(operation.value);
    push(
      found ? "Search hit" : "Search miss",
      found ? `${operation.value} exists in the tree.` : `${operation.value} is not present.`,
      found
        ? "The target matched a current node."
        : "Traversal reached a null branch, so the key is absent.",
      "result",
      3,
      found ? { active: [found.id] } : {},
    );
  } else if (operation.type === "insert" && typeof operation.value === "number") {
    insertKey(operation.value, true);
  } else if (operation.type === "delete" && typeof operation.value === "number") {
    const found = findNode(operation.value);
    push(
      found ? "Delete from key set" : "Delete skipped",
      found
        ? `${operation.value} will be removed from the active key set.`
        : `${operation.value} does not exist, so the tree stays unchanged.`,
      found
        ? "For teaching clarity, this visualizer rebuilds the valid Red-Black tree after deleting the selected key."
        : "A missing key does not trigger any structural change.",
      "delete",
      2,
      found ? { active: [found.id] } : {},
    );
    if (found) {
      const deleteValue = operation.value;
      const nextDataset = dataset.filter((item, index) => {
        const targetIndex = dataset.indexOf(deleteValue);
        return index !== targetIndex;
      });
      root = null;
      counter = 0;
      nextDataset.forEach((value) => insertKey(value, false));
      push(
        "Tree rebuilt",
        "The tree is rebuilt using legal Red-Black insertions after deletion.",
        "This keeps the visual focus on invariants and color repairs without hiding the final valid structure.",
        "result",
        3,
      );
      return {
        steps,
        dataset: nextDataset,
        summary: `${operation.type.toUpperCase()} generated ${steps.length} Red-Black debugging step(s).`,
      };
    }
  } else if (
    operation.type === "update" &&
    typeof operation.oldValue === "number" &&
    typeof operation.newValue === "number"
  ) {
    const found = findNode(operation.oldValue);
    push(
      found ? "Remove old key" : "Update skipped",
      found
        ? `${operation.oldValue} is removed before inserting ${operation.newValue}.`
        : `${operation.oldValue} does not exist in the tree.`,
      found
        ? "Changing a BST key is modeled as delete + insert to preserve ordering."
        : "No node means there is nothing to update.",
      "update",
      1,
      found ? { active: [found.id] } : {},
    );
    if (found) {
      const nextDataset = dataset.slice();
      const index = nextDataset.indexOf(operation.oldValue);
      nextDataset.splice(index, 1);
      root = null;
      counter = 0;
      nextDataset.forEach((value) => insertKey(value, false));
      insertKey(operation.newValue, true);
      return {
        steps,
        dataset: [...nextDataset, operation.newValue],
        summary: `${operation.type.toUpperCase()} generated ${steps.length} Red-Black debugging step(s).`,
      };
    }
  }

  return {
    steps,
    dataset: applyDatasetOperation(dataset, operation),
    summary: `${operation.type.toUpperCase()} generated ${steps.length} Red-Black debugging step(s).`,
  };
}

export const redBlackDefinition: VisualizerDefinition = {
  id: "red-black",
  label: "Red-Black Tree",
  description: "Color-aware self-balancing BST focused on recolors, rotations, and invariants.",
  supportsUpdate: true,
  status: "ready",
  demoDataset: [10, 20, 30, 15, 25],
  demoOperations: [
    { type: "insert", value: 18 },
    { type: "search", value: 25 },
    { type: "update", oldValue: 10, newValue: 12 },
  ],
  pseudocode: rbPseudocode,
  runOperation: runRedBlackOperation,
};
