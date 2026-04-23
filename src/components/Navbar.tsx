interface NavbarProps {
  onHome: () => void;
  onQuickSelect: () => void;
  onGameMode: () => void;
  onAbout: () => void;
  onEnterVisualizer: () => void;
  onReplayIntro: () => void;
}

export function Navbar({ onHome, onQuickSelect, onGameMode, onAbout, onEnterVisualizer, onReplayIntro }: NavbarProps) {
  return (
    <nav className="landing-nav">
      <button className="nav-logo" onClick={onReplayIntro} title="Replay cinematic intro">
        <span className="logo-orb" />
        <span>DSA Visualizer Pro</span>
      </button>
      <div className="nav-links">
        <button onClick={onHome}>Home</button>
        <button onClick={onQuickSelect}>Quick Select</button>
        <button onClick={onGameMode}>Game Mode</button>
        <button onClick={onAbout}>About</button>
        <button className="nav-cta" onClick={onEnterVisualizer}>Enter Visualizer</button>
      </div>
    </nav>
  );
}
