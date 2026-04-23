import { lazy, Suspense, useEffect, useState } from "react";
import { AuthModal, type AuthMode, type AuthToastTone } from "./components/AuthModal";
import { IntroScene } from "./components/IntroScene";
import type { StructureId } from "./types";

const HomePage = lazy(() => import("./components/HomePage"));
const VisualizerPage = lazy(() => import("./components/VisualizerPage"));

type AppView = "intro" | "home" | "visualizer";

const INTRO_STORAGE_KEY = "dsa-visualizer-pro:intro-seen-session";

export default function App() {
  const [view, setView] = useState<AppView>("home");
  const [selectedStructure, setSelectedStructure] = useState<StructureId | undefined>("avl");
  const [authModal, setAuthModal] = useState<{ isOpen: boolean; mode: AuthMode }>({ isOpen: false, mode: "login" });
  const [authToast, setAuthToast] = useState({ message: "", tone: "info" as AuthToastTone });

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

  const openAuthModal = (mode: AuthMode) => {
    setAuthModal({ isOpen: true, mode });
  };

  const showAuthToast = (message: string, tone: AuthToastTone = "info") => {
    setAuthToast({ message, tone });
  };

  useEffect(() => {
    if (!authToast.message) return;
    const timer = window.setTimeout(() => setAuthToast({ message: "", tone: "info" }), 3000);
    return () => window.clearTimeout(timer);
  }, [authToast]);

  if (view === "intro") {
    return <IntroScene onComplete={completeIntro} onSkip={completeIntro} />;
  }

  return (
    <>
      <Suspense fallback={<div className="route-loader">Loading DSA Visualizer Pro...</div>}>
        {view === "home" ? (
          <HomePage
            onEnterVisualizer={enterVisualizer}
            onReplayIntro={replayIntro}
            selectedStructure={selectedStructure}
            onOpenAuth={openAuthModal}
            onAuthToast={showAuthToast}
          />
        ) : (
          <VisualizerPage
            initialStructureId={selectedStructure}
            onHome={() => setView("home")}
            onOpenAuth={openAuthModal}
            onAuthToast={showAuthToast}
          />
        )}
      </Suspense>
      <AuthModal
        isOpen={authModal.isOpen}
        initialMode={authModal.mode}
        onClose={() => setAuthModal((current) => ({ ...current, isOpen: false }))}
        onToast={showAuthToast}
      />
      <div className={`toast auth-toast ${authToast.message ? "show" : ""} ${authToast.tone}`} role="status" aria-live="polite">
        {authToast.message}
      </div>
    </>
  );
}
