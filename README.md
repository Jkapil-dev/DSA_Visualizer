# DSA Visualizer Pro

A React + TypeScript learning tool for visualizing advanced data structures through narrated, step-by-step execution rather than one-shot animation.

## Included now

- AVL Tree
- Red-Black Tree
- Binary Heap

## Extension-ready

- B-Tree
- Trie
- Segment Tree
- Fenwick Tree

## Core idea

Every operation is converted into a list of snapshots. Each snapshot contains:

- A full visual state
- Highlighted nodes
- A human-readable explanation
- A reason for why that step is necessary
- An action type like `compare`, `rotate`, `recolor`, or `heapify`

That step list drives the player controls:

- `Next Step`
- `Previous Step`
- `Auto Play`
- Speed slider

## Project structure

```text
src/
  components/
    TreeCanvas.tsx        # Generic SVG renderer for tree-style structures
  data/
    avl.ts                # AVL logic + step generation
    redBlack.ts           # Red-Black logic + step generation
    heap.ts               # Binary Heap logic + step generation
    placeholders.ts       # Future extension modules
    registry.ts           # Data structure registry
  engine/
    helpers.ts            # Shared snapshot builders
  utils/
    layout.ts             # Tree/heap layout helpers
  App.tsx                 # Main UI and playback state
  types.ts                # Shared contracts for steps and structures
  styles.css              # App styling
```

## Run locally

1. Install dependencies:

```bash
npm install
```

2. Start the dev server:

```bash
npm run dev
```

3. Build for production:

```bash
npm run build
```

## Notes

- Demo mode uses predefined datasets and operation sequences for quick onboarding.
- User mode allows custom datasets plus `insert`, `delete`, `search`, and `update` where supported.
- AVL shows balance factors.
- Red-Black shows node colors and repair steps.
- Heap shows array index tags through the shared renderer.
- Placeholder modules are already registered so future structures can drop in their own logic and render rules without rewriting the app shell.
# DSA_Visualizer
