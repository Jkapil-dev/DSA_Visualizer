import { useCallback, useEffect, useRef, useState } from "react";
import { TreeCanvas } from "./TreeCanvas";
import { visualizerRegistry } from "../data/registry";
import { logoutUser } from "../firebase/auth";
import { useAuth } from "../hooks/useAuth";
import { useUserProgress } from "../hooks/useUserProgress";
import type { OperationRequest, OperationType, StepSnapshot, StructureId, VisualizerDefinition } from "../types";
import type { AuthMode, AuthToastTone } from "./AuthModal";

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

interface VisualizerPageProps {
  initialStructureId?: StructureId;
  onHome?: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onAuthToast: (message: string, tone?: AuthToastTone) => void;
}

export default function VisualizerPage({ initialStructureId, onHome, onOpenAuth, onAuthToast }: VisualizerPageProps) {
  const { user, loading: authLoading } = useAuth();
  const { progress: userProgress, settings: userSettings, loading: progressLoading, saveVisit, trackOperation, saveSettings } = useUserProgress({
    onToast: onAuthToast,
  });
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
  const [toast, setToast] = useState({ message: "", tone: "info" as "success" | "error" | "info" });
  const timerRef = useRef<number | null>(null);
  const hasAppliedRemoteSettingsRef = useRef(false);
  const shouldSyncSettingsRef = useRef(false);

  const currentStep = steps[stepIndex];
  const progress = steps.length > 0 ? ((stepIndex + 1) / steps.length) * 100 : 0;
  const sidebarStructures = visualizerRegistry.filter((item) => item.id !== "queue" && item.id !== "stack");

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
    if (!user || progressLoading || hasAppliedRemoteSettingsRef.current) {
      return;
    }

    setSpeed(userSettings.animationSpeed);
    setShowColors(userSettings.showColors);
    hasAppliedRemoteSettingsRef.current = true;
    shouldSyncSettingsRef.current = true;
  }, [progressLoading, user, userSettings.animationSpeed, userSettings.showColors]);

  useEffect(() => {
    if (!user) {
      hasAppliedRemoteSettingsRef.current = false;
      shouldSyncSettingsRef.current = false;
      return;
    }

    void saveVisit(structure.label);
  }, [saveVisit, structure.label, user]);

  const showToast = (message: string, tone: "success" | "error" | "info" = "info") => {
    setToast({ message, tone });
  };

  useEffect(() => {
    if (!toast.message) {
      return;
    }
    const toastTimer = window.setTimeout(() => setToast({ message: "", tone: "info" }), 3000);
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

  useEffect(() => {
    if (!user || !shouldSyncSettingsRef.current || progressLoading) {
      return;
    }

    if (userSettings.animationSpeed === speed && userSettings.showColors === showColors) {
      return;
    }

    const syncTimer = window.setTimeout(() => {
      void saveSettings({
        animationSpeed: speed,
        showColors,
        showPseudocode: true,
      }, { silent: true });
    }, 450);

    return () => window.clearTimeout(syncTimer);
  }, [progressLoading, saveSettings, showColors, speed, user, userSettings.animationSpeed, userSettings.showColors]);

  const parseDataset = () =>
    datasetInput
      .split(",")
      .map((part) => Number(part.trim()))
      .filter((item) => !Number.isNaN(item));

  const runOperation = (operation: OperationRequest, baseDataset = dataset) => {
    const result = structure.runOperation(baseDataset, operation);
    setSteps(result.steps);
    setStepIndex(0);
    setSummary(result.summary);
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
    if (user) {
      void saveVisit(structure.label);
    }
  };

  const runUserOperation = () => {
    const base = parseDataset();
    setDataset(base);

    if (operationType === "update") {
      const oldNumber = Number(oldValue);
      const newNumber = Number(newValue);
      if (Number.isNaN(oldNumber) || Number.isNaN(newNumber)) {
        showToast("Enter valid values.", "error");
        void trackOperation({ structureLabel: structure.label, successful: false, operationType: "update" });
        return;
      }
      if (!base.includes(oldNumber)) {
        showToast(`${oldNumber} not found.`, "error");
        void trackOperation({ structureLabel: structure.label, successful: false, operationType: "update" });
        return;
      }
      if (base.includes(newNumber)) {
        showToast(`${newNumber} already exists.`, "error");
        void trackOperation({ structureLabel: structure.label, successful: false, operationType: "update" });
        return;
      }
      const operation: OperationRequest = { type: "update", oldValue: oldNumber, newValue: newNumber };
      runOperation(operation, base);
      showToast(`Updated ${oldNumber} to ${newNumber} successfully.`, "success");
      void trackOperation({ structureLabel: structure.label, successful: true, operationType: "update" });
      return;
    }

    const numericValue = Number(value);
    if (Number.isNaN(numericValue)) {
      showToast("Enter valid value.", "error");
      void trackOperation({ structureLabel: structure.label, successful: false, operationType });
      return;
    }

    if (operationType === "insert" && base.includes(numericValue)) {
      showToast(`${numericValue} already exists.`, "info");
      void trackOperation({ structureLabel: structure.label, successful: false, operationType });
      return;
    }
    if (operationType === "delete" && base.length === 0) {
      showToast("Nothing to delete.", "error");
      void trackOperation({ structureLabel: structure.label, successful: false, operationType });
      return;
    }
    if ((operationType === "delete" || operationType === "search") && !base.includes(numericValue)) {
      showToast(`${numericValue} not found.`, operationType === "search" ? "info" : "error");
      runOperation({ type: operationType, value: numericValue }, base);
      void trackOperation({ structureLabel: structure.label, successful: false, operationType });
      return;
    }

    runOperation({ type: operationType, value: numericValue }, base);
    if (operationType === "insert") showToast(`Inserted ${numericValue} successfully.`, "success");
    if (operationType === "delete") showToast(`Deleted ${numericValue} successfully.`, "success");
    if (operationType === "search") showToast(`${numericValue} found.`, "success");
    void trackOperation({ structureLabel: structure.label, successful: true, operationType });
  };

  const reset = () => {
    setDataset(structure.demoDataset.slice());
    setDatasetInput(structure.demoDataset.join(", "));
    setSteps([]);
    setStepIndex(0);
    setSummary("Visualizer reset. Choose demo mode or enter a custom operation.");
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
    showToast(`Random dataset ready: ${next.join(", ")}`, "info");
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
      onAuthToast("Signed out successfully.", "success");
    } catch {
      onAuthToast("Could not sign out. Please try again.", "error");
    }
  };

  return (
    <div className="app-shell">
      <aside className="sidebar visualizer-sidebar">
        <section className="sidebar-middle-section panel">
          <div className="panel-header sidebar-compact-header">
            <div className="sidebar-title-group">
              {onHome && (
                <button className="sidebar-home-button" onClick={onHome} title="Back to homepage">
                  Homepage
                </button>
              )}
              <h2>Structures</h2>
            </div>
            <span>{sidebarStructures.filter((item) => item.status === "ready").length} Ready</span>
          </div>
          <div className="section-body structure-list sidebar-structure-list">
            {sidebarStructures.map((item) => (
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
        </section>

        <section className="sidebar-bottom-section panel">
          {user && (
            <div className="progress-mini-panel">
              <div className="panel-header">
                <h2>Progress</h2>
                <span>{progressLoading ? "Syncing" : "Live"}</span>
              </div>

              {progressLoading ? (
                <div className="progress-mini-skeleton" aria-hidden="true">
                  <span />
                  <span />
                  <span />
                  <span />
                </div>
              ) : (
                <div className="progress-mini-grid">
                  <div>
                    <span className="label">Structures completed</span>
                    <strong>{userProgress.completedStructures.length}</strong>
                  </div>
                  <div>
                    <span className="label">Total operations</span>
                    <strong>{userProgress.totalOperations}</strong>
                  </div>
                  <div>
                    <span className="label">Current streak</span>
                    <strong>{userProgress.currentStreak} days</strong>
                  </div>
                  <div>
                    <span className="label">Last structure</span>
                    <strong>{userProgress.lastVisitedStructure ?? structure.label}</strong>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="panel-header">
            <h2>Input Mode</h2>
            <span>{mode}</span>
          </div>
          <div className="segmented">
            <button className={mode === "demo" ? "active" : ""} onClick={() => setMode("demo")}>
              Default Demo
            </button>
            <button className={mode === "user" ? "active" : ""} onClick={() => setMode("user")}>
              User Input
            </button>
          </div>

          {mode === "demo" ? (
            <div className="mode-card compact-mode-card">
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
            <div className="mode-card compact-mode-card">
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
        </section>
      </aside>

      <main className="main-stage">
        <section className="visual-panel">
          <div className="visual-header">
            <div>
              <p className="eyebrow">Live structure state</p>
              <h2>{structure.label}</h2>
            </div>
            <div className="visual-header-actions">
              <div className="visual-auth-status">
                {authLoading ? (
                  <span>Checking session...</span>
                ) : user ? (
                  <>
                    <span>Signed in as {user.email}</span>
                    <button onClick={handleLogout}>Logout</button>
                  </>
                ) : (
                  <>
                    <span>Login to save progress</span>
                    <button onClick={() => onOpenAuth("login")}>Login</button>
                  </>
                )}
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
        </aside>
      </main>

      <div className={`toast ${toast.message ? "show" : ""} ${toast.tone}`} role="status" aria-live="polite">
        {toast.message}
      </div>
    </div>
  );
}
