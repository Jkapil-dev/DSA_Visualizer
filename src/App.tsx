import { lazy, Suspense, useEffect, useState } from "react";
import { IntroScene } from "./components/IntroScene";
import type { StructureId } from "./types";

const HomePage = lazy(() => import("./components/HomePage"));
const VisualizerPage = lazy(() => import("./components/VisualizerPage"));

type AppView = "intro" | "home" | "visualizer";

const INTRO_STORAGE_KEY = "dsa-visualizer-pro:intro-seen-session";

export default function App() {
  const [view, setView] = useState<AppView>("home");
  const [selectedStructure, setSelectedStructure] = useState<StructureId | undefined>("avl");

  useEffect(() => {
    const introSeen = window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "true";
    setView(introSeen ? "home" : "intro");
  }, []);

  const completeIntro = () => {
    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "true");
    setView("home");
  };

  const replayIntro = () => {
    window.sessionStorage.removeItem(INTRO_STORAGE_KEY);
    setView("intro");
  };

  const enterVisualizer = (structureId: StructureId = selectedStructure ?? "avl") => {
    setSelectedStructure(structureId);
    setView("visualizer");
  };

  if (view === "intro") {
    return <IntroScene onComplete={completeIntro} onSkip={completeIntro} />;
  }

  return (
    <Suspense fallback={<div className="route-loader">Loading DSA Visualizer Pro...</div>}>
      {view === "home" ? (
        <HomePage
          onEnterVisualizer={enterVisualizer}
          onReplayIntro={replayIntro}
          selectedStructure={selectedStructure}
        />
      ) : (
        <VisualizerPage initialStructureId={selectedStructure} onHome={() => setView("home")} />
      )}
    </Suspense>
  );
}
