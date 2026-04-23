import { useEffect, useRef, useState } from "react";
import { logoutUser } from "../firebase/auth";
import { useAuth } from "../hooks/useAuth";
import type { AuthToastTone } from "./AuthModal";

interface UserMenuProps {
  onToast: (message: string, tone?: AuthToastTone) => void;
}

function getInitial(email?: string | null) {
  return email?.trim().charAt(0).toUpperCase() || "U";
}

export function UserMenu({ onToast }: UserMenuProps) {
  const { user, loading } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    window.addEventListener("pointerdown", handlePointerDown);
    return () => window.removeEventListener("pointerdown", handlePointerDown);
  }, []);

  const signOut = async () => {
    setIsSigningOut(true);
    try {
      await logoutUser();
      onToast("Signed out successfully.", "success");
      setIsOpen(false);
    } catch {
      onToast("Could not sign out. Please try again.", "error");
    } finally {
      setIsSigningOut(false);
    }
  };

  if (loading) {
    return <span className="auth-loading-pill">Checking...</span>;
  }

  if (!user) return null;

  return (
    <div className="user-menu" ref={menuRef}>
      <button className="user-menu-trigger" onClick={() => setIsOpen((current) => !current)} aria-expanded={isOpen}>
        <span className="user-avatar">{getInitial(user.email)}</span>
        <span className="user-menu-email">{user.email}</span>
      </button>

      {isOpen && (
        <div className="user-menu-panel">
          <div>
            <span className="eyebrow">Signed in as</span>
            <strong>{user.email}</strong>
          </div>
          <button onClick={signOut} disabled={isSigningOut}>
            {isSigningOut ? "Signing out..." : "Logout"}
          </button>
        </div>
      )}
    </div>
  );
}
