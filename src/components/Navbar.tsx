import type { AuthMode, AuthToastTone } from "./AuthModal";
import { UserMenu } from "./UserMenu";
import { useAuth } from "../hooks/useAuth";

interface NavbarProps {
  onHome: () => void;
  onQuickSelect: () => void;
  onGameMode: () => void;
  onAbout: () => void;
  onEnterVisualizer: () => void;
  onReplayIntro: () => void;
  onOpenAuth: (mode: AuthMode) => void;
  onAuthToast: (message: string, tone?: AuthToastTone) => void;
}

export function Navbar({
  onHome,
  onQuickSelect,
  onGameMode,
  onAbout,
  onEnterVisualizer,
  onReplayIntro,
  onOpenAuth,
  onAuthToast,
}: NavbarProps) {
  const { user, loading } = useAuth();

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
        {!loading && !user && (
          <>
            <button className="nav-auth-button" onClick={() => onOpenAuth("login")}>Login</button>
            <button className="nav-auth-button strong" onClick={() => onOpenAuth("signup")}>Sign Up</button>
          </>
        )}
        <UserMenu onToast={onAuthToast} />
      </div>
    </nav>
  );
}
