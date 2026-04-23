import { useCallback, useEffect, useRef, useState } from "react";
import { TreeCanvas } from "./TreeCanvas";
import { visualizerRegistry } from "../data/registry";
import type { OperationRequest, OperationType, StepSnapshot, StructureId, VisualizerDefinition } from "../types";

const defaultStructure = visualizerRegistry[0];

function randomValues(size = 6) {
  const values = new Set<number>();
  while (values.size < size) {
    values.add(Math.floor(Math.random() * 90) + 10);
  }
  return Array.from(values);
}

function previewDataset(structure: VisualizerDefinition, values: number[]) {
  if (structure.status !== "ready" || values.length === 0) {
    return [];
  }

  try {
    return structure.runOperation(values, { type: "search", value: values[0] }).steps.slice(0, 1);
  } catch {
    return [];
  }
}

function formatOperation(operation: OperationRequest) {
  if (operation.type === "update") {
    return `Update(${operation.oldValue}, ${operation.newValue})`;
  }
  return `${operation.type[0].toUpperCase()}${operation.type.slice(1)}(${operation.value})`;
}

function complexityFor(id: StructureId) {
  const table: Partial<Record<StructureId, string>> = {
    avl: "Search/Insert/Delete: O(log n)",
    "red-black": "Search/Insert/Delete: O(log n)",
    "binary-heap": "Insert: O(log n), Search: O(n)",
    trie: "Search/Insert: O(k)",
    "segment-tree": "Query/Update: O(log n)",
    "fenwick-tree": "Prefix/Update: O(log n)",
    queue: "Enqueue/Dequeue: O(1)",
    stack: "Push/Pop/Top: O(1)",
    "hash-table": "Average Search/Insert: O(1)",
    graph: "BFS/DFS: O(V + E)",
    "b-tree": "Search/Insert: O(log n)",
  };
  return table[id] ?? "Operation complexity depends on the selected structure.";
}

function statsFor(step: StepSnapshot | undefined) {
  if (!step) {
    return { nodes: 0, edges: 0, leaves: 0, height: 0, balance: "n/a" };
  }
  const parents = new Set(step.edges.map((edge) => edge.from));
  const leaves = step.nodes.filter((node) => !parents.has(node.id)).length;
  const maxY = step.nodes.reduce((max, node) => Math.max(max, node.y), 0);
  const minY = step.nodes.reduce((min, node) => Math.min(min, node.y), maxY);
  const height = step.nodes.length === 0 ? 0 : Math.max(1, Math.round((maxY - minY) / 90) + 1);
  const balances = step.nodes
    .map((node) => node.balanceFactor)
    .filter((value): value is number => typeof value === "number");
  const balance = balances.length ? `${Math.min(...balances)} to ${Math.max(...balances)}` : "n/a";
  return { nodes: step.nodes.length, edges: step.edges.length, leaves, height, balance };
}

interface VisualizerPageProps {
  initialStructureId?: StructureId;
  onHome?: () => void;
}

export default function VisualizerPage({ initialStructureId, onHome }: VisualizerPageProps) {
  const [structure, setStructure] = useState<VisualizerDefinition>(defaultStructure);
  const [mode, setMode] = useState<"demo" | "user">("demo");
  const [datasetInput, setDatasetInput] = useState(defaultStructure.demoDataset.join(", "));
  const [dataset, setDataset] = useState<number[]>(defaultStructure.demoDataset);
  const [operationType, setOperationType] = useState<OperationType>("insert");
  const [value, setValue] = useState("27");
  const [oldValue, setOldValue] = useState("10");
  const [newValue, setNewValue] = useState("12");
  const [steps, setSteps] = useState<StepSnapshot[]>([]);
  const [stepIndex, setStepIndex] = useState(0);
  const [summary, setSummary] = useState("Load a demo or run a custom operation to generate narrated steps.");
  const [isPlaying, setIsPlaying] = useState(false);
  const [speed, setSpeed] = useState(1250);
  const [showBalance, setShowBalance] = useState(true);
  const [showColors, setShowColors] = useState(true);
  const [toast, setToast] = useState("");
  const [history, setHistory] = useState<Array<{ operation: OperationRequest; dataset: number[] }>>([]);
  const timerRef = useRef<number | null>(null);

  const currentStep = steps[stepIndex];
  const progress = steps.length > 0 ? ((stepIndex + 1) / steps.length) * 100 : 0;
  const stats = statsFor(currentStep);

  const goPrevious = useCallback(() => {
    setStepIndex((current) => Math.max(current - 1, 0));
  }, []);

  const goNext = useCallback(() => {
    setStepIndex((current) => Math.min(current + 1, Math.max(steps.length - 1, 0)));
  }, [steps.length]);

  const togglePlayback = useCallback(() => {
    if (steps.length === 0) return;
    setIsPlaying((current) => !current);
  }, [steps.length]);

  useEffect(() => {
    if (!initialStructureId) {
      return;
    }
    const selected = visualizerRegistry.find((item) => item.id === initialStructureId);
    if (selected) {
      setStructure(selected);
    }
  }, [initialStructureId]);

  useEffect(() => {
    setDataset(structure.demoDataset);
    setDatasetInput(structure.demoDataset.join(", "));
    setSteps([]);
    setStepIndex(0);
    setSummary(structure.description);
    setOperationType("insert");
    setValue(String(structure.demoOperations[0]?.value ?? 20));
  }, [structure]);

  useEffect(() => {
    if (!toast) {
      return;
    }
    const toastTimer = window.setTimeout(() => setToast(""), 2200);
    return () => window.clearTimeout(toastTimer);
  }, [toast]);

  useEffect(() => {
    if (!isPlaying || steps.length === 0) {
      return;
    }
    timerRef.current = window.setTimeout(() => {
      setStepIndex((current) => {
        if (current >= steps.length - 1) {
          setIsPlaying(false);
          return current;
        }
        const nextIndex = current + 1;
        if (steps[nextIndex]?.pause) {
          setIsPlaying(false);
        }
        return nextIndex;
      });
    }, speed);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [isPlaying, stepIndex, steps, speed]);


  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping = target?.tagName === "INPUT" || target?.tagName === "TEXTAREA" || target?.tagName === "SELECT";
      if (isTyping) return;

      if (event.key === "ArrowLeft") {
        event.preventDefault();
        goPrevious();
      }
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goNext();
      }
      if (event.key === " ") {
        event.preventDefault();
        togglePlayback();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goNext, goPrevious, togglePlayback]);

  const parseDataset = () =>
    datasetInput
      .split(",")
      .map((part) => Number(part.trim()))
      .filter((item) => !Number.isNaN(item));

  const runOperation = (operation: OperationRequest, baseDataset = dataset, recordHistory = true) => {
    const result = structure.runOperation(baseDataset, operation);
    setSteps(result.steps);
    setStepIndex(0);
    setSummary(result.summary);
    if (recordHistory) {
      setHistory((current) => [{ operation, dataset: baseDataset.slice() }, ...current].slice(0, 8));
    }
    if (mode === "user") {
      setDataset(result.dataset);
      setDatasetInput(result.dataset.join(", "));
    }
  };

  const runDemo = () => {
    let workingDataset = structure.demoDataset.slice();
    let combinedSteps: StepSnapshot[] = [];
    structure.demoOperations.forEach((operation) => {
      const result = structure.runOperation(workingDataset, operation);
      combinedSteps = [...combinedSteps, ...result.steps];
      workingDataset = result.dataset;
    });
    setDataset(structure.demoDataset.slice());
    setDatasetInput(structure.demoDataset.join(", "));
    setSteps(combinedSteps);
    setStepIndex(0);
    setSummary(
      `Demo mode executed ${structure.demoOperations
        .map((operation) => formatOperation(operation))
        .join(" → ")}.`,
    );
  };

  const runUserOperation = () => {
    const base = parseDataset();
    setDataset(base);
    const operation: OperationRequest =
      operationType === "update"
        ? { type: "update", oldValue: Number(oldValue), newValue: Number(newValue) }
        : { type: operationType, value: Number(value) };
    runOperation(operation, base);
  };

  const reset = () => {
    setDataset(structure.demoDataset.slice());
    setDatasetInput(structure.demoDataset.join(", "));
    setSteps([]);
    setStepIndex(0);
    setSummary("Visualizer reset. Choose demo mode or enter a custom operation.");
    setHistory([]);
    setIsPlaying(false);
  };

  const randomize = () => {
    const next = randomValues(structure.id === "binary-heap" ? 7 : 6);
    const previewSteps = previewDataset(structure, next);
    setDataset(next);
    setDatasetInput(next.join(", "));
    setSteps(previewSteps);
    setStepIndex(0);
    setIsPlaying(false);
    setSummary(
      previewSteps.length > 0
        ? "Random dataset generated and preview refreshed. Run an operation to inspect the internal mechanics."
        : "Random dataset generated. This structure does not have a preview renderer yet.",
    );
    setHistory([]);
    setToast(`Random dataset ready: ${next.join(", ")}`);
  };

  const replayHistory = (entry: { operation: OperationRequest; dataset: number[] }) => {
    setDataset(entry.dataset);
    setDatasetInput(entry.dataset.join(", "));
    runOperation(entry.operation, entry.dataset, false);
    setToast(`Replaying ${formatOperation(entry.operation)}`);
  };

  const compareAvlRedBlack = () => {
    const avl = visualizerRegistry.find((item) => item.id === "avl");
    const rb = visualizerRegistry.find((item) => item.id === "red-black");
    if (!avl || !rb) return;
    const operation: OperationRequest = { type: "insert", value: 27 };
    const avlSteps = avl.runOperation(dataset, operation).steps.length;
    const rbSteps = rb.runOperation(dataset, operation).steps.length;
    setToast(`Compare mode: AVL ${avlSteps} steps vs Red-Black ${rbSteps} steps for Insert(27).`);
  };

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-card">
          <p className="eyebrow">Step-first learning lab</p>
          <h1>DSA Visualizer Pro</h1>
          <p className="muted">
            Trace comparisons, rotations, recolors, and heap repairs one micro-step at a time.
          </p>
          {onHome && (
            <button className="home-return" onClick={onHome} title="Back to homepage">
              Homepage
            </button>
          )}
        </div>

        <details className="panel sidebar-section" open>
          <summary className="panel-header sidebar-summary">
            <h2>Structures</h2>
            <span>{visualizerRegistry.filter((item) => item.status === "ready").length} ready</span>
          </summary>
          <div className="section-body structure-list">
            {visualizerRegistry.map((item) => (
              <button
                key={item.id}
                className={`structure-item ${structure.id === item.id ? "selected" : ""}`}
                onClick={() => setStructure(item)}
              >
                <div>
                  <strong>{item.label}</strong>
                  <p>{item.description}</p>
                </div>
                <span className={`status ${item.status}`}>{item.status === "ready" ? "Ready" : "Soon"}</span>
              </button>
            ))}
          </div>
        </details>

        <details className="panel sidebar-section" open>
          <summary className="panel-header sidebar-summary">
            <h2>Input Mode</h2>
            <span>{mode}</span>
          </summary>
          <div className="section-body">
          <div className="segmented">
            <button className={mode === "demo" ? "active" : ""} onClick={() => setMode("demo")}>
              Default Demo
            </button>
            <button className={mode === "user" ? "active" : ""} onClick={() => setMode("user")}>
              User Input
            </button>
          </div>

          {mode === "demo" ? (
            <div className="mode-card">
              <p className="label">Dataset</p>
              <p>{structure.demoDataset.join(", ") || "No demo dataset yet"}</p>
              <p className="label">Sequence</p>
              <p className="sequence">
                {structure.demoOperations.length > 0
                  ? structure.demoOperations.map((operation) => formatOperation(operation)).join(" → ")
                  : "This structure is an extension point."}
              </p>
              <button className="primary" onClick={runDemo} disabled={structure.status !== "ready"}>
                Run demo
              </button>
            </div>
          ) : (
            <div className="mode-card">
              <label>
                Dataset
                <textarea
                  value={datasetInput}
                  onChange={(event) => setDatasetInput(event.target.value)}
                  rows={3}
                  placeholder="10, 20, 30, 15, 25"
                />
              </label>

              <label>
                Operation
                <select value={operationType} onChange={(event) => setOperationType(event.target.value as OperationType)}>
                  <option value="insert">Insert</option>
                  <option value="delete">Delete</option>
                  <option value="search">Search</option>
                  {structure.supportsUpdate && <option value="update">Update</option>}
                </select>
              </label>

              {operationType === "update" ? (
                <div className="inline-fields">
                  <label>
                    Old
                    <input value={oldValue} onChange={(event) => setOldValue(event.target.value)} />
                  </label>
                  <label>
                    New
                    <input value={newValue} onChange={(event) => setNewValue(event.target.value)} />
                  </label>
                </div>
              ) : (
                <label>
                  Value
                  <input value={value} onChange={(event) => setValue(event.target.value)} />
                </label>
              )}

              <button className="primary" onClick={runUserOperation} disabled={structure.status !== "ready"}>
                Generate steps
              </button>
            </div>
          )}

          <div className="button-row">
            <button onClick={reset}>Reset</button>
            <button onClick={randomize} title="Generate a fresh dataset and preview it">
              Random
            </button>
          </div>
          <button className="compare-button" onClick={compareAvlRedBlack}>
            Compare AVL vs Red-Black
          </button>
          </div>
        </details>
      </aside>

      <main className="main-stage">
        <section className="visual-panel">
          <div className="visual-header">
            <div>
              <p className="eyebrow">Live structure state</p>
              <h2>{structure.label}</h2>
            </div>
            <div className="toggles">
              <label>
                <input
                  type="checkbox"
                  checked={showBalance}
                  onChange={() => setShowBalance((current) => !current)}
                />
                Show balance/index tags
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showColors}
                  onChange={() => setShowColors((current) => !current)}
                />
                Show colors
              </label>
            </div>
          </div>

          <div className="progress-track" aria-label="Step progress">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>

          <TreeCanvas
            step={
              currentStep ?? {
                title: "Awaiting operation",
                description: "Use demo mode or generate custom steps.",
                reason: "Each action is converted into a narrated snapshot before playback starts.",
                action: "idle",
                nodes: [],
                edges: [],
                highlights: {},
              }
            }
            showBalance={showBalance}
            showColors={showColors}
          />

          <div className="controls-bar">
            <button onClick={goPrevious} disabled={stepIndex === 0} title="Previous step (Left Arrow)">
              Previous
            </button>
            <button
              className="primary"
              onClick={goNext}
              disabled={steps.length === 0 || stepIndex === steps.length - 1}
              title="Next step (Right Arrow)"
            >
              Next Step
            </button>
            <button onClick={togglePlayback} disabled={steps.length === 0} title="Play or pause (Space)">
              {isPlaying ? "Pause" : "Auto Play"}
            </button>
            <button onClick={reset} title="Reset current visualizer state">Reset</button>
            <label className="speed-control" title="Adjust autoplay delay">
              Speed
              <input
                type="range"
                min="400"
                max="2200"
                step="100"
                value={speed}
                onChange={(event) => setSpeed(Number(event.target.value))}
              />
              <span>{(speed / 1000).toFixed(1)}s</span>
            </label>
            <span className="step-pill">
              Step {steps.length === 0 ? 0 : stepIndex + 1} / {steps.length}
            </span>
          </div>
        </section>

        <aside className="inspector">
          <section className="panel explanation-panel">
            <div className="panel-header">
              <h2>Explanation</h2>
              <span className={`action-chip ${currentStep?.action ?? "idle"}`}>{currentStep?.action ?? "idle"}</span>
            </div>
            <div className="panel-scroll">
              <h3>{currentStep?.title ?? "Ready"}</h3>
              <p>{currentStep?.description ?? "Generate steps to see what the structure is doing internally."}</p>
              <p className="reason">{currentStep?.reason ?? "This panel explains both the action and the invariant behind it."}</p>
              <div className="summary-card">{summary}</div>
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Pseudocode</h2>
              <span>{operationType}</span>
            </div>
            <div className="code-panel panel-scroll">
              {structure.pseudocode[operationType].map((line) => (
                <div key={line.number} className={`code-line ${currentStep?.line === line.number ? "active" : ""}`}>
                  <span>{line.number}</span>
                  <code>{line.text}</code>
                </div>
              ))}
            </div>
          </section>

          <section className="panel">
            <div className="panel-header">
              <h2>Dataset</h2>
            </div>
            <p className="dataset-display">{dataset.join(", ") || "Empty dataset"}</p>
            <p className="muted small">
              In user mode, successful operations update the working dataset so you can continue debugging from the new state.
            </p>
          </section>

          <section className="panel inspector-mini-card">
            <div className="panel-header">
              <h2>Complexity</h2>
            </div>
            <p className="dataset-display">{complexityFor(structure.id)}</p>
          </section>

          <section className="panel inspector-mini-card">
            <div className="panel-header">
              <h2>Stats</h2>
            </div>
            <div className="stats-grid">
              <span>Nodes <strong>{stats.nodes}</strong></span>
              <span>Edges <strong>{stats.edges}</strong></span>
              <span>Leaves <strong>{stats.leaves}</strong></span>
              <span>Height <strong>{stats.height}</strong></span>
              <span>Balance <strong>{stats.balance}</strong></span>
              <span>Ops <strong>{history.length}</strong></span>
            </div>
          </section>

          <section className="panel inspector-mini-card history-card">
            <div className="panel-header">
              <h2>History</h2>
              <span>{history.length}</span>
            </div>
            <div className="history-list panel-scroll">
              {history.length === 0 ? (
                <p className="muted small">Run operations to build replay history.</p>
              ) : (
                history.map((entry, index) => (
                  <button key={`${formatOperation(entry.operation)}-${index}`} onClick={() => replayHistory(entry)}>
                    {formatOperation(entry.operation)}
                  </button>
                ))
              )}
            </div>
          </section>
        </aside>
      </main>

      <div className={`toast ${toast ? "show" : ""}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  );
}
