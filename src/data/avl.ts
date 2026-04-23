import type {
  GeneratedSequence,
  OperationRequest,
  PseudocodeLine,
  VisualizerDefinition,
} from "../types";
import { applyDatasetOperation, makeStep, uniqueId } from "../engine/helpers";
import type { SimpleTreeNode } from "../utils/layout";

interface AVLNode extends SimpleTreeNode {
  value: number;
  left: AVLNode | null;
  right: AVLNode | null;
  height: number;
}

const avlPseudocode: Record<OperationRequest["type"], PseudocodeLine[]> = {
  insert: [
    { number: 1, text: "Traverse left or right until reaching a null child." },
    { number: 2, text: "Insert the new node as a BST leaf." },
    { number: 3, text: "Update heights while unwinding recursion." },
    { number: 4, text: "Compute balance factor for each ancestor." },
    { number: 5, text: "Rotate if balance factor leaves the range [-1, 1]." },
  ],
  delete: [
    { number: 1, text: "Locate the target node using BST comparisons." },
    { number: 2, text: "Remove leaf / replace with child / swap with successor." },
    { number: 3, text: "Update heights on the path back upward." },
    { number: 4, text: "Recompute balance factors." },
    { number: 5, text: "Rotate if an ancestor becomes unbalanced." },
  ],
  search: [
    { number: 1, text: "Start at the root." },
    { number: 2, text: "Compare target with current node." },
    { number: 3, text: "Go left if smaller, right if larger." },
    { number: 4, text: "Stop when found or when traversal reaches null." },
  ],
  update: [
    { number: 1, text: "Delete the old value as in AVL delete." },
    { number: 2, text: "Insert the new value as in AVL insert." },
    { number: 3, text: "Rebalance after each structural change." },
  ],
};

function clone(node: AVLNode | null): AVLNode | null {
  if (!node) {
    return null;
  }
  return {
    ...node,
    left: clone(node.left),
    right: clone(node.right),
  };
}

function height(node: AVLNode | null) {
  return node?.height ?? 0;
}

function updateHeight(node: AVLNode) {
  node.height = Math.max(height(node.left), height(node.right)) + 1;
}

function balance(node: AVLNode | null) {
  return node ? height(node.left) - height(node.right) : 0;
}

function annotate(node: AVLNode | null): AVLNode | null {
  if (!node) {
    return null;
  }
  updateHeight(node);
  node.balanceFactor = balance(node);
  node.left = annotate(node.left);
  node.right = annotate(node.right);
  return node;
}

function rotateRight(y: AVLNode): AVLNode {
  const x = y.left!;
  const t2 = x.right;
  x.right = y;
  y.left = t2;
  updateHeight(y);
  updateHeight(x);
  return x;
}

function rotateLeft(x: AVLNode): AVLNode {
  const y = x.right!;
  const t2 = y.left;
  y.left = x;
  x.right = t2;
  updateHeight(x);
  updateHeight(y);
  return y;
}

function buildTree(values: number[]) {
  let counter = 0;
  let root: AVLNode | null = null;

  const insert = (node: AVLNode | null, value: number): AVLNode => {
    if (!node) {
      return {
        id: uniqueId("avl", value, counter++),
        value,
        left: null,
        right: null,
        height: 1,
        color: "accent",
        balanceFactor: 0,
      };
    }

    if (value < node.value) {
      node.left = insert(node.left, value);
    } else if (value > node.value) {
      node.right = insert(node.right, value);
    } else {
      return node;
    }

    updateHeight(node);
    const nodeBalance = balance(node);

    if (nodeBalance > 1 && value < node.left!.value) {
      return rotateRight(node);
    }
    if (nodeBalance < -1 && value > node.right!.value) {
      return rotateLeft(node);
    }
    if (nodeBalance > 1 && value > node.left!.value) {
      node.left = rotateLeft(node.left!);
      return rotateRight(node);
    }
    if (nodeBalance < -1 && value < node.right!.value) {
      node.right = rotateRight(node.right!);
      return rotateLeft(node);
    }
    return node;
  };

  values.forEach((value) => {
    root = insert(root, value);
  });

  return annotate(root);
}

function minValueNode(node: AVLNode): AVLNode {
  let current = node;
  while (current.left) {
    current = current.left;
  }
  return current;
}

function runAvlOperation(dataset: number[], operation: OperationRequest): GeneratedSequence {
  let root = buildTree(dataset);
  let nodeCounter = dataset.length + 1;
  const steps = [
    makeStep(
      "Initial state",
      "The current AVL tree is loaded and ready for a step-by-step operation.",
      "We always begin from a balanced snapshot built from the existing dataset.",
      "idle",
      clone(root),
    ),
  ];

  const push = (
    title: string,
    description: string,
    reason: string,
    action: "compare" | "traverse" | "insert" | "delete" | "update" | "rotate" | "rebalance" | "result",
    line: number,
    highlights: { active?: string[]; compared?: string[]; path?: string[]; updated?: string[] } = {},
    pause = false,
  ) => {
    steps.push(makeStep(title, description, reason, action, clone(annotate(root)), highlights, line, pause));
  };

  const traversePath = (value: number) => {
    const path: string[] = [];
    let current = root;
    while (current) {
      path.push(current.id);
      push(
        "Compare",
        `${value} ${value < current.value ? "<" : value > current.value ? ">" : "="} ${current.value}`,
        value === current.value
          ? "The target matches the current node, so traversal stops here."
          : value < current.value
            ? "Smaller values stay in the left subtree of a BST."
            : "Larger values stay in the right subtree of a BST.",
        "compare",
        2,
        { active: [current.id], path: [...path] },
      );
      if (value === current.value) {
        return { current, path };
      }
      const direction = value < current.value ? "left" : "right";
      current = direction === "left" ? current.left : current.right;
      if (current) {
        push(
          "Traverse",
          `Move ${direction} to continue the BST search path.`,
          "The next comparison must happen in the subtree that could still contain the target.",
          "traverse",
          3,
          { active: [current.id], path: [...path] },
        );
      }
    }
    return { current: null, path };
  };

  const rebalancePath = (valueLabel: number) => {
    const ancestry: AVLNode[] = [];
    const collect = (node: AVLNode | null, value: number) => {
      if (!node) {
        return;
      }
      ancestry.push(node);
      if (value < node.value) {
        collect(node.left, value);
      } else if (value > node.value) {
        collect(node.right, value);
      }
    };
    collect(root, valueLabel);
    ancestry.reverse().forEach((node) => {
      annotate(root);
      push(
        "Recompute balance",
        `Balance factor at ${node.value} is ${balance(node)}.`,
        "AVL trees track left-height minus right-height to catch structural imbalance early.",
        "rebalance",
        4,
        { active: [node.id] },
      );
    });
  };

  const insertRec = (node: AVLNode | null, value: number): AVLNode => {
    if (!node) {
      return {
        id: uniqueId("avl", value, nodeCounter++),
        value,
        left: null,
        right: null,
        height: 1,
        color: "accent",
        balanceFactor: 0,
      };
    }
    if (value < node.value) {
      node.left = insertRec(node.left, value);
    } else if (value > node.value) {
      node.right = insertRec(node.right, value);
    }

    updateHeight(node);
    node.balanceFactor = balance(node);

    if (node.balanceFactor > 1 && value < node.left!.value) {
      push(
        "Right rotation",
        `AVL violation at ${node.value}: Left-Left case.`,
        "A right rotation restores balance when a node becomes too heavy on its left-left path.",
        "rotate",
        5,
        { active: [node.id, node.left!.id] },
        true,
      );
      return rotateRight(node);
    }

    if (node.balanceFactor < -1 && value > node.right!.value) {
      push(
        "Left rotation",
        `AVL violation at ${node.value}: Right-Right case.`,
        "A left rotation restores balance when the right-right path grows too deep.",
        "rotate",
        5,
        { active: [node.id, node.right!.id] },
        true,
      );
      return rotateLeft(node);
    }

    if (node.balanceFactor > 1 && value > node.left!.value) {
      push(
        "Left-right rotation",
        `AVL violation at ${node.value}: Left-Right case.`,
        "This shape needs a left rotation on the child followed by a right rotation on the ancestor.",
        "rotate",
        5,
        { active: [node.id, node.left!.id] },
        true,
      );
      node.left = rotateLeft(node.left!);
      return rotateRight(node);
    }

    if (node.balanceFactor < -1 && value < node.right!.value) {
      push(
        "Right-left rotation",
        `AVL violation at ${node.value}: Right-Left case.`,
        "This shape needs a right rotation on the child followed by a left rotation on the ancestor.",
        "rotate",
        5,
        { active: [node.id, node.right!.id] },
        true,
      );
      node.right = rotateRight(node.right!);
      return rotateLeft(node);
    }

    return node;
  };

  const deleteRec = (node: AVLNode | null, value: number): AVLNode | null => {
    if (!node) {
      return null;
    }
    if (value < node.value) {
      node.left = deleteRec(node.left, value);
    } else if (value > node.value) {
      node.right = deleteRec(node.right, value);
    } else {
      push(
        "Delete target",
        `Found ${value}. Removing it from the tree.`,
        "AVL deletion starts with standard BST removal before any rebalancing occurs.",
        "delete",
        2,
        { active: [node.id], updated: [node.id] },
      );
      if (!node.left || !node.right) {
        return node.left ?? node.right;
      }
      const successor = minValueNode(node.right);
      push(
        "Swap with successor",
        `Replace ${node.value} with inorder successor ${successor.value}.`,
        "Using the smallest value from the right subtree preserves BST ordering.",
        "delete",
        2,
        { active: [node.id, successor.id] },
      );
      node.value = successor.value;
      node.right = deleteRec(node.right, successor.value);
    }

    updateHeight(node);
    node.balanceFactor = balance(node);

    if (node.balanceFactor > 1 && balance(node.left) >= 0) {
      push(
        "Right rotation",
        `Deletion unbalanced ${node.value}: Left-Left case.`,
        "Removing from the right side made the left side too heavy, so rotate right.",
        "rotate",
        5,
        { active: [node.id, node.left!.id] },
        true,
      );
      return rotateRight(node);
    }
    if (node.balanceFactor > 1 && balance(node.left) < 0) {
      push(
        "Left-right rotation",
        `Deletion unbalanced ${node.value}: Left-Right case.`,
        "The child leans the opposite way, so a double rotation is needed.",
        "rotate",
        5,
        { active: [node.id, node.left!.id] },
        true,
      );
      node.left = rotateLeft(node.left!);
      return rotateRight(node);
    }
    if (node.balanceFactor < -1 && balance(node.right) <= 0) {
      push(
        "Left rotation",
        `Deletion unbalanced ${node.value}: Right-Right case.`,
        "Removing from the left side made the right side too heavy, so rotate left.",
        "rotate",
        5,
        { active: [node.id, node.right!.id] },
        true,
      );
      return rotateLeft(node);
    }
    if (node.balanceFactor < -1 && balance(node.right) > 0) {
      push(
        "Right-left rotation",
        `Deletion unbalanced ${node.value}: Right-Left case.`,
        "The heavy child bends inward, so AVL uses a double rotation.",
        "rotate",
        5,
        { active: [node.id, node.right!.id] },
        true,
      );
      node.right = rotateRight(node.right!);
      return rotateLeft(node);
    }
    return node;
  };

  if (operation.type === "search" && typeof operation.value === "number") {
    const found = traversePath(operation.value);
    steps.push(
      makeStep(
        found.current ? "Search hit" : "Search miss",
        found.current
          ? `${operation.value} exists in the AVL tree.`
          : `${operation.value} is not present in the AVL tree.`,
        found.current
          ? "Traversal stops the moment the target equals the current node."
          : "Reaching a null child means no valid path remains for the target.",
        "result",
        clone(annotate(root)),
        { active: found.current ? [found.current.id] : [], path: found.path },
        4,
      ),
    );
  } else if (operation.type === "insert" && typeof operation.value === "number") {
    traversePath(operation.value);
    root = insertRec(root, operation.value);
    push(
      "Insert leaf",
      `${operation.value} is inserted as a BST leaf before balancing.`,
      "AVL insertion starts exactly like BST insertion; balancing comes after the structure changes.",
      "insert",
      2,
      {},
    );
    rebalancePath(operation.value);
    push(
      "Balanced result",
      `Insertion of ${operation.value} completed.`,
      "After any required rotation, every node again has balance factor -1, 0, or 1.",
      "result",
      5,
      {},
    );
  } else if (operation.type === "delete" && typeof operation.value === "number") {
    traversePath(operation.value);
    root = deleteRec(root, operation.value);
    push(
      "Balanced result",
      `Deletion of ${operation.value} completed.`,
      "Once rotations finish, the AVL height constraint is restored across the path to the root.",
      "result",
      5,
      {},
    );
  } else if (
    operation.type === "update" &&
    typeof operation.oldValue === "number" &&
    typeof operation.newValue === "number"
  ) {
    traversePath(operation.oldValue);
    root = deleteRec(root, operation.oldValue);
    push(
      "Old value removed",
      `${operation.oldValue} has been removed; inserting ${operation.newValue} next.`,
      "For ordered trees, changing a key is modeled as delete + insert so ordering stays valid.",
      "update",
      1,
      {},
    );
    traversePath(operation.newValue);
    root = insertRec(root, operation.newValue);
    rebalancePath(operation.newValue);
    push(
      "Update complete",
      `${operation.oldValue} was replaced with ${operation.newValue}.`,
      "The update preserves AVL ordering and balance by treating the change as two safe operations.",
      "result",
      3,
      {},
    );
  }

  return {
    steps,
    dataset: applyDatasetOperation(dataset, operation),
    summary: `${operation.type.toUpperCase()} generated ${steps.length} AVL debugging step(s).`,
  };
}

export const avlDefinition: VisualizerDefinition = {
  id: "avl",
  label: "AVL Tree",
  description: "Height-balanced BST with precise rotations and visible balance factors.",
  supportsUpdate: true,
  status: "ready",
  demoDataset: [10, 20, 30, 15, 25],
  demoOperations: [
    { type: "insert", value: 27 },
    { type: "search", value: 15 },
    { type: "delete", value: 20 },
  ],
  pseudocode: avlPseudocode,
  runOperation: runAvlOperation,
};
