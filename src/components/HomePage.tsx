import { lazy, Suspense, useMemo, useState } from "react";
import { failQuotes } from "../data/quotes";
import { visualizerRegistry } from "../data/registry";
import { useQuoteDeck } from "../hooks/useQuoteDeck";
import { useScrollToSection } from "../hooks/useScrollToSection";
import type { StructureId } from "../types";
import type { AuthMode, AuthToastTone } from "./AuthModal";
import { Navbar } from "./Navbar";
import { QuickSelect, type SelectorItem } from "./QuickSelect";
import { QuoteToast } from "./QuoteToast";

const GameSelector = lazy(() => import("./GameSelector"));

interface HomePageProps {
  selectedStructure?: StructureId;
  onEnterVisualizer: (structureId?: StructureId) => void;
  onReplayIntro: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onAuthToast: (message: string, tone?: AuthToastTone) => void;
}

const selectorItems: SelectorItem[] = [
  { key: "avl", label: "AVL Tree", type: "Self-balancing tree", difficulty: "Medium", status: "ready", structureId: "avl", accent: "#38bdf8" },
  { key: "heap", label: "Binary Heap", type: "Priority structure", difficulty: "Easy", status: "ready", structureId: "binary-heap", accent: "#34d399" },
  { key: "rb", label: "Red Black Tree", type: "Color-balanced tree", difficulty: "Hard", status: "ready", structureId: "red-black", accent: "#fb7185" },
  { key: "queue", label: "Queue", type: "Linear FIFO", difficulty: "Easy", status: "ready", structureId: "queue", accent: "#2dd4bf" },
  { key: "stack", label: "Stack", type: "Linear LIFO", difficulty: "Easy", status: "ready", structureId: "stack", accent: "#f472b6" },
  { key: "trie", label: "Trie", type: "Prefix tree", difficulty: "Medium", status: "coming-soon", structureId: "trie", accent: "#a78bfa" },
  { key: "segment", label: "Segment Tree", type: "Range queries", difficulty: "Hard", status: "coming-soon", structureId: "segment-tree", accent: "#22d3ee" },
  { key: "fenwick", label: "Fenwick Tree", type: "Binary indexed", difficulty: "Medium", status: "coming-soon", structureId: "fenwick-tree", accent: "#facc15" },
  { key: "graph", label: "Graph", type: "Traversal lab", difficulty: "Medium", status: "concept", structureId: "graph", accent: "#60a5fa" },
  { key: "hash", label: "Hash Table", type: "Collision chains", difficulty: "Medium", status: "concept", structureId: "hash-table", accent: "#c084fc" },
  { key: "btree", label: "B-Tree", type: "Advanced balanced", difficulty: "Hard", status: "concept", structureId: "b-tree", accent: "#f59e0b" },
];

export default function HomePage({ selectedStructure, onEnterVisualizer, onReplayIntro, onOpenAuth, onAuthToast }: HomePageProps) {
  const getQuote = useQuoteDeck();
  const scrollToSection = useScrollToSection();
  const [mode, setMode] = useState<"quick" | "game">("quick");
  const [jokesEnabled, setJokesEnabled] = useState(() => window.localStorage.getItem("dsa-visualizer-pro:jokes") !== "false");
  const [quote, setQuote] = useState({ message: "", tone: "info" as "success" | "fail" | "info" });
  const [badges, setBadges] = useState<string[]>(() => JSON.parse(window.localStorage.getItem("dsa-visualizer-pro:badges") ?? "[]"));

  const readyCount = useMemo(() => visualizerRegistry.filter((item) => item.status === "ready").length, []);

  const showQuote = (message: string, tone: "success" | "fail" | "info" = "info") => {
    setQuote({ message, tone });
    window.setTimeout(() => setQuote((current) => (current.message === message ? { message: "", tone } : current)), 2500);
  };

  const addBadge = (badge: string) => {
    setBadges((current) => {
      if (current.includes(badge)) return current;
      const next = [...current, badge];
      window.localStorage.setItem("dsa-visualizer-pro:badges", JSON.stringify(next));
      showQuote(`Achievement unlocked: ${badge}`, "success");
      return next;
    });
  };

  const toggleJokes = () => {
    setJokesEnabled((current) => {
      const next = !current;
      window.localStorage.setItem("dsa-visualizer-pro:jokes", String(next));
      showQuote(next ? "Jokes enabled. Brace yourself." : "Jokes disabled. Serious mode activated.", "info");
      return next;
    });
  };

  const scrollToSelector = (nextMode?: "quick" | "game") => {
    if (nextMode) {
      setMode(nextMode);
    }
    window.requestAnimationFrame(() => scrollToSection("selector"));
  };

  const selectItem = (item: SelectorItem) => {
    if (item.structureId) {
      onEnterVisualizer(item.structureId);
      return;
    }
    showQuote(jokesEnabled ? getQuote("unsupported", failQuotes) : `${item.label} is planned for a future module.`, "fail");
  };

  return (
    <main className="landing-page">
      <div className="landing-bg-stars" />
      <Navbar
        onHome={() => scrollToSection("home")}
        onQuickSelect={() => scrollToSelector("quick")}
        onGameMode={() => scrollToSelector("game")}
        onAbout={() => scrollToSection("about")}
        onEnterVisualizer={() => onEnterVisualizer(selectedStructure ?? "avl")}
        onReplayIntro={onReplayIntro}
        onOpenAuth={onOpenAuth}
        onAuthToast={onAuthToast}
      />

      <section className="hero-section" id="home">
        <div className="hero-copy">
          <p className="eyebrow">Interstellar algorithm lab</p>
          <h1>Master Data Structures Visually</h1>
          <p className="hero-subtitle">Learn AVL, Heap, Red Black Trees and more through interaction.</p>
          <div className="hero-actions">
            <button className="hero-primary" onClick={() => onEnterVisualizer(selectedStructure ?? "avl")}>Start Learning</button>
            <button className="hero-secondary" onClick={() => scrollToSelector("quick")}>Choose Structure</button>
            <button className="hero-secondary" onClick={() => scrollToSelector("game")}>Play Selector Mode</button>
          </div>
        </div>
        <div className="hero-orbit-card" aria-hidden="true">
          <span className="orbit-node one">AVL</span>
          <span className="orbit-node two">RB</span>
          <span className="orbit-node three">Heap</span>
          <div className="orbit-core">O(log n)</div>
        </div>
      </section>

      <section className="dashboard-strip" id="about">
        <div><strong>{readyCount}</strong><span>Ready visualizers</span></div>
        <div><strong>Step</strong><span>Debugger-first playback</span></div>
        <div><strong>Daily</strong><span>Hit AVL in one shot</span></div>
        <div><strong>{badges.length}</strong><span>Achievements</span></div>
      </section>

      <section className="selector-panel" id="selector">
        <div className="selector-header">
          <div>
            <p className="eyebrow">Choose your portal</p>
            <h2>{mode === "quick" ? "Quick Select Mode" : "Game Mode: Slingshot"}</h2>
          </div>
          <div className="selector-actions">
            <button className={mode === "quick" ? "active" : ""} onClick={() => scrollToSelector("quick")}>Quick Select</button>
            <button className={mode === "game" ? "active" : ""} onClick={() => scrollToSelector("game")}>Game Mode</button>
            <button onClick={toggleJokes}>{jokesEnabled ? "Disable jokes" : "Enable jokes"}</button>
          </div>
        </div>

        {badges.length > 0 && (
          <div className="badge-row">
            {badges.map((badge) => <span key={badge}>{badge}</span>)}
          </div>
        )}

        {mode === "quick" ? (
          <QuickSelect items={selectorItems} onSelect={selectItem} />
        ) : (
          <Suspense fallback={<div className="game-loading">Loading physics lab...</div>}>
            <GameSelector
              items={selectorItems}
              jokesEnabled={jokesEnabled}
              onSelect={selectItem}
              onQuote={showQuote}
              onBadge={addBadge}
            />
          </Suspense>
        )}
      </section>

      <QuoteToast message={quote.message} tone={quote.tone} />
    </main>
  );
}
