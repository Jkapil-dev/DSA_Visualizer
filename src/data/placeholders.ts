import type { OperationRequest, PseudocodeLine, VisualizerDefinition } from "../types";

const placeholderPseudo: Record<OperationRequest["type"], PseudocodeLine[]> = {
  insert: [{ number: 1, text: "Structure module coming soon." }],
  delete: [{ number: 1, text: "Structure module coming soon." }],
  search: [{ number: 1, text: "Structure module coming soon." }],
  update: [{ number: 1, text: "Structure module coming soon." }],
};

function createPlaceholder(
  id: VisualizerDefinition["id"],
  label: string,
  description: string,
): VisualizerDefinition {
  return {
    id,
    label,
    description,
    supportsUpdate: false,
    status: "coming-soon",
    demoDataset: [],
    demoOperations: [],
    pseudocode: placeholderPseudo,
    runOperation: (dataset) => ({
      dataset,
      summary: `${label} is marked as an extension point.`,
      steps: [
        {
          title: "Coming soon",
          description: `${label} has not been implemented yet.`,
          reason: "The architecture is ready, but this module still needs its step generator and renderer rules.",
          action: "idle",
          nodes: [],
          edges: [],
          highlights: {},
        },
      ],
    }),
  };
}

export const placeholderDefinitions: VisualizerDefinition[] = [
  createPlaceholder("b-tree", "B-Tree", "Multi-way balanced tree extension point."),
  createPlaceholder("trie", "Trie", "Prefix tree extension point."),
  createPlaceholder("segment-tree", "Segment Tree", "Range-query tree extension point."),
  createPlaceholder("fenwick-tree", "Fenwick Tree", "Binary indexed tree extension point."),
];
