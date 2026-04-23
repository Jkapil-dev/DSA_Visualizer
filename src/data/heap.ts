import type {
  GeneratedSequence,
  OperationRequest,
  PseudocodeLine,
  VisualizerDefinition,
} from "../types";
import { applyDatasetOperation, makeHeapStep } from "../engine/helpers";

const heapPseudocode: Record<OperationRequest["type"], PseudocodeLine[]> = {
  insert: [
    { number: 1, text: "Append the new value at the end of the array." },
    { number: 2, text: "Compare it with its parent." },
    { number: 3, text: "Swap upward while heap order is violated." },
  ],
  delete: [
    { number: 1, text: "Locate the target value in the heap array." },
    { number: 2, text: "Swap it with the last element and remove it." },
    { number: 3, text: "Bubble up or heapify down until order is restored." },
  ],
  search: [
    { number: 1, text: "Scan nodes level by level." },
    { number: 2, text: "Stop when the target value is found." },
  ],
  update: [
    { number: 1, text: "Replace the old key with the new key." },
    { number: 2, text: "Bubble up if the key got smaller." },
    { number: 3, text: "Heapify down if the key got larger." },
  ],
};

function buildMinHeap(values: number[]) {
  const heap = values.slice();
  for (let i = Math.floor(heap.length / 2) - 1; i >= 0; i -= 1) {
    siftDown(heap, i);
  }
  return heap;
}

function siftDown(heap: number[], index: number) {
  let current = index;
  while (true) {
    const left = current * 2 + 1;
    const right = current * 2 + 2;
    let smallest = current;
    if (left < heap.length && heap[left] < heap[smallest]) {
      smallest = left;
    }
    if (right < heap.length && heap[right] < heap[smallest]) {
      smallest = right;
    }
    if (smallest === current) {
      break;
    }
    [heap[current], heap[smallest]] = [heap[smallest], heap[current]];
    current = smallest;
  }
}

function siftUp(heap: number[], index: number) {
  let current = index;
  while (current > 0) {
    const parent = Math.floor((current - 1) / 2);
    if (heap[parent] <= heap[current]) {
      break;
    }
    [heap[parent], heap[current]] = [heap[current], heap[parent]];
    current = parent;
  }
}

function runHeapOperation(dataset: number[], operation: OperationRequest): GeneratedSequence {
  const heap = buildMinHeap(dataset);
  const steps = [
    makeHeapStep(
      "Initial state",
      "The current binary min-heap is shown as a complete tree.",
      "Binary heaps maintain structural completeness and parent <= child ordering.",
      "idle",
      heap,
    ),
  ];

  const push = (
    title: string,
    description: string,
    reason: string,
    action: "compare" | "insert" | "delete" | "update" | "heapify" | "result" | "traverse",
    line: number,
    activeIndices: number[] = [],
    pause = false,
  ) => {
    steps.push(
      makeHeapStep(
        title,
        description,
        reason,
        action,
        heap.slice(),
        {
          active: activeIndices.map((index) => `heap-${index}`),
          path: activeIndices.map((index) => `heap-${index}`),
        },
        line,
        pause,
      ),
    );
  };

  if (operation.type === "search" && typeof operation.value === "number") {
    for (let index = 0; index < heap.length; index += 1) {
      push(
        "Scan node",
        `Inspect heap node ${heap[index]} at index ${index}.`,
        "Search in a heap is not ordered like a BST, so the structure is checked level by level.",
        "compare",
        1,
        [index],
      );
      if (heap[index] === operation.value) {
        push(
          "Search hit",
          `${operation.value} found at index ${index}.`,
          "The search ends immediately once the matching key is reached.",
          "result",
          2,
          [index],
        );
        return {
          steps,
          dataset: dataset.slice(),
          summary: `SEARCH generated ${steps.length} heap debugging step(s).`,
        };
      }
    }
    push(
      "Search miss",
      `${operation.value} is not present in the heap.`,
      "Every node was examined and none matched the target key.",
      "result",
      2,
    );
  }

  if (operation.type === "insert" && typeof operation.value === "number") {
    heap.push(operation.value);
    let index = heap.length - 1;
    push(
      "Append value",
      `${operation.value} is appended to preserve the complete-tree shape.`,
      "Heap insertion always starts at the next free array slot.",
      "insert",
      1,
      [index],
    );
    while (index > 0) {
      const parent = Math.floor((index - 1) / 2);
      push(
        "Compare with parent",
        `${heap[index]} ${heap[index] < heap[parent] ? "<" : ">="} ${heap[parent]}`,
        "If the child is smaller than its parent in a min-heap, it must rise upward.",
        "compare",
        2,
        [index, parent],
      );
      if (heap[parent] <= heap[index]) {
        break;
      }
      [heap[parent], heap[index]] = [heap[index], heap[parent]];
      push(
        "Bubble up",
        `Swap ${heap[index]} with parent ${heap[parent]}.`,
        "The smaller key moves closer to the root until heap order is restored.",
        "heapify",
        3,
        [index, parent],
        true,
      );
      index = parent;
    }
    push(
      "Heap valid",
      `Insertion of ${operation.value} completed.`,
      "Every parent again satisfies the min-heap rule against its children.",
      "result",
      3,
    );
  }

  if (operation.type === "delete" && typeof operation.value === "number") {
    const target = heap.indexOf(operation.value);
    if (target === -1) {
      push(
        "Delete skipped",
        `${operation.value} is not present, so no deletion occurs.`,
        "Deleting a missing key leaves the heap unchanged.",
        "result",
        1,
      );
    } else {
      push(
        "Target located",
        `${operation.value} found at index ${target}.`,
        "Deletion begins by isolating the target entry in the array-backed heap.",
        "delete",
        1,
        [target],
      );
      const lastIndex = heap.length - 1;
      [heap[target], heap[lastIndex]] = [heap[lastIndex], heap[target]];
      push(
        "Swap with last",
        `Move the last element into index ${target}.`,
        "Removing from the end keeps the complete-tree shape intact.",
        "delete",
        2,
        [target, lastIndex],
      );
      heap.pop();
      if (target < heap.length) {
        let current = target;
        const parent = current > 0 ? Math.floor((current - 1) / 2) : -1;
        if (parent >= 0 && heap[current] < heap[parent]) {
          while (current > 0) {
            const parentIndex = Math.floor((current - 1) / 2);
            push(
              "Compare upward",
              `${heap[current]} vs parent ${heap[parentIndex]}.`,
              "A moved node may need to bubble upward if it became smaller than its parent.",
              "compare",
              3,
              [current, parentIndex],
            );
            if (heap[parentIndex] <= heap[current]) {
              break;
            }
            [heap[parentIndex], heap[current]] = [heap[current], heap[parentIndex]];
            push(
              "Bubble up",
              "Swap to restore heap order upward.",
              "The moved node still violates parent ordering.",
              "heapify",
              3,
              [current, parentIndex],
              true,
            );
            current = parentIndex;
          }
        } else {
          while (true) {
            const left = current * 2 + 1;
            const right = current * 2 + 2;
            let smallest = current;
            if (left < heap.length && heap[left] < heap[smallest]) smallest = left;
            if (right < heap.length && heap[right] < heap[smallest]) smallest = right;
            push(
              "Compare children",
              `Check whether index ${current} is larger than either child.`,
              "A moved node may need to sink down if one of its children is smaller.",
              "compare",
              3,
              [current, left, right].filter((idx) => idx < heap.length),
            );
            if (smallest === current) break;
            [heap[current], heap[smallest]] = [heap[smallest], heap[current]];
            push(
              "Heapify down",
              "Swap with the smaller child.",
              "This moves the larger key downward until the heap property holds again.",
              "heapify",
              3,
              [current, smallest],
              true,
            );
            current = smallest;
          }
        }
      }
      push(
        "Heap valid",
        `Deletion of ${operation.value} completed.`,
        "The heap remains complete and ordered after the local repairs.",
        "result",
        3,
      );
    }
  }

  if (
    operation.type === "update" &&
    typeof operation.oldValue === "number" &&
    typeof operation.newValue === "number"
  ) {
    const index = heap.indexOf(operation.oldValue);
    if (index === -1) {
      push(
        "Update skipped",
        `${operation.oldValue} does not exist in the heap.`,
        "An update only changes an existing key.",
        "result",
        1,
      );
    } else {
      heap[index] = operation.newValue;
      push(
        "Key replaced",
        `${operation.oldValue} becomes ${operation.newValue} at index ${index}.`,
        "Changing a heap key may break ordering above or below this node.",
        "update",
        1,
        [index],
      );
      if (index > 0 && heap[index] < heap[Math.floor((index - 1) / 2)]) {
        let current = index;
        while (current > 0) {
          const parent = Math.floor((current - 1) / 2);
          push(
            "Compare with parent",
            `${heap[current]} vs parent ${heap[parent]}.`,
            "A smaller updated value bubbles upward in a min-heap.",
            "compare",
            2,
            [current, parent],
          );
          if (heap[parent] <= heap[current]) break;
          [heap[parent], heap[current]] = [heap[current], heap[parent]];
          push(
            "Bubble up",
            "Swap the updated value upward.",
            "The node still violates the heap rule with its parent.",
            "heapify",
            2,
            [current, parent],
            true,
          );
          current = parent;
        }
      } else {
        let current = index;
        while (true) {
          const left = current * 2 + 1;
          const right = current * 2 + 2;
          let smallest = current;
          if (left < heap.length && heap[left] < heap[smallest]) smallest = left;
          if (right < heap.length && heap[right] < heap[smallest]) smallest = right;
          push(
            "Compare children",
            "Check if the updated value must move downward.",
            "A larger updated key may need to sink to preserve min-heap order.",
            "compare",
            3,
            [current, left, right].filter((idx) => idx < heap.length),
          );
          if (smallest === current) break;
          [heap[current], heap[smallest]] = [heap[smallest], heap[current]];
          push(
            "Heapify down",
            "Swap with the smaller child.",
            "This pushes the too-large key toward a valid position.",
            "heapify",
            3,
            [current, smallest],
            true,
          );
          current = smallest;
        }
      }
      push(
        "Update complete",
        `${operation.oldValue} was updated to ${operation.newValue}.`,
        "The heap property is restored by a local bubble-up or heapify-down pass.",
        "result",
        3,
      );
    }
  }

  return {
    steps,
    dataset: applyDatasetOperation(dataset, operation),
    summary: `${operation.type.toUpperCase()} generated ${steps.length} heap debugging step(s).`,
  };
}

export const heapDefinition: VisualizerDefinition = {
  id: "binary-heap",
  label: "Binary Heap",
  description: "Min-heap view with bubble-up, heapify-down, and index-aware explanations.",
  supportsUpdate: true,
  status: "ready",
  demoDataset: [10, 20, 30, 15, 25],
  demoOperations: [
    { type: "insert", value: 12 },
    { type: "update", oldValue: 30, newValue: 8 },
    { type: "delete", value: 15 },
  ],
  pseudocode: heapPseudocode,
  runOperation: runHeapOperation,
};
