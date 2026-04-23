import { useEffect, useRef, useState, type FormEvent } from "react";
import { loginWithEmail, loginWithGoogle, resetPassword, signUpWithEmail } from "../firebase/auth";

export type AuthMode = "login" | "signup" | "forgot";
export type AuthToastTone = "success" | "error" | "info";

interface AuthModalProps {
  isOpen: boolean;
  initialMode: AuthMode;
  onClose: () => void;
  onToast: (message: string, tone?: AuthToastTone) => void;
}

function getAuthErrorMessage(error: unknown) {
  const code = typeof error === "object" && error && "code" in error ? String(error.code) : "";

  if (code.includes("auth/email-already-in-use")) return "Email already registered.";
  if (code.includes("auth/invalid-credential") || code.includes("auth/wrong-password")) return "Invalid credentials.";
  if (code.includes("auth/user-not-found")) return "No account found.";
  if (code.includes("auth/weak-password")) return "Password too weak.";
  if (code.includes("auth/popup-closed-by-user")) return "Popup closed before sign-in.";
  if (code.includes("auth/invalid-email")) return "Enter a valid email address.";
  if (code.includes("auth/too-many-requests")) return "Too many attempts. Try again in a moment.";
  if (code.includes("auth/configuration-not-found")) return "Firebase auth is not configured yet.";

  return "Something went wrong. Please try again.";
}

export function AuthModal({ isOpen, initialMode, onClose, onToast }: AuthModalProps) {
  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const firstInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    setMode(initialMode);
    setError("");
    window.setTimeout(() => firstInputRef.current?.focus(), 80);
  }, [initialMode, isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
    window.setTimeout(() => firstInputRef.current?.focus(), 60);
  };

  const validate = () => {
    if (!email.trim()) return "Email is required.";
    if (mode !== "forgot" && !password) return "Password is required.";
    if (mode === "signup" && password.length < 6) return "Password must be at least 6 characters.";
    if (mode === "signup" && password !== confirmPassword) return "Passwords do not match.";
    return "";
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }

    setError("");
    setIsSubmitting(true);

    try {
      if (mode === "login") {
        await loginWithEmail(email.trim(), password);
        onToast("Welcome back.", "success");
        onClose();
      } else if (mode === "signup") {
        await signUpWithEmail(email.trim(), password);
        onToast("Account created successfully.", "success");
        onClose();
      } else {
        await resetPassword(email.trim());
        onToast("Password reset email sent.", "success");
        switchMode("login");
      }
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setIsSubmitting(false);
    }
  };

  const continueWithGoogle = async () => {
    setError("");
    setIsSubmitting(true);

    try {
      await loginWithGoogle();
      onToast("Welcome back.", "success");
      onClose();
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  const title = mode === "login" ? "Welcome Back" : mode === "signup" ? "Create Account" : "Reset Password";
  const helper =
    mode === "login"
      ? "Continue your algorithm lab session."
      : mode === "signup"
        ? "Start saving your learning journey soon."
        : "Enter your email and we will send a reset link.";
  const primaryLabel = mode === "login" ? "Login" : mode === "signup" ? "Create Account" : "Send Reset Link";

  return (
    <div className="auth-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="auth-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <button className="auth-close-button" onClick={onClose} aria-label="Close auth modal" disabled={isSubmitting}>
          x
        </button>

        <div className="auth-modal-header">
          <p className="eyebrow">Secure account layer</p>
          <h2 id="auth-modal-title">{title}</h2>
          <p>{helper}</p>
        </div>

        {mode !== "forgot" && (
          <div className="auth-tabs" role="tablist" aria-label="Authentication mode">
            <button className={mode === "login" ? "active" : ""} onClick={() => switchMode("login")} disabled={isSubmitting}>
              Login
            </button>
            <button className={mode === "signup" ? "active" : ""} onClick={() => switchMode("signup")} disabled={isSubmitting}>
              Sign Up
            </button>
          </div>
        )}

        <form className="auth-form" onSubmit={submit}>
          <label>
            Email
            <input
              ref={firstInputRef}
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
            />
          </label>

          {mode !== "forgot" && (
            <label>
              Password
              <span className="auth-password-field">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="********"
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
                <button type="button" onClick={() => setShowPassword((current) => !current)} aria-label={showPassword ? "Hide password" : "Show password"}>
                  {showPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
          )}

          {mode === "signup" && (
            <label>
              Confirm Password
              <span className="auth-password-field">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  placeholder="********"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((current) => !current)}
                  aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
                >
                  {showConfirmPassword ? "Hide" : "Show"}
                </button>
              </span>
            </label>
          )}

          {error && <div className="auth-inline-error">{error}</div>}

          <button className="auth-primary-button" type="submit" disabled={isSubmitting}>
            {isSubmitting ? <span className="auth-spinner" /> : primaryLabel}
          </button>
        </form>

        {mode !== "forgot" && (
          <>
            <div className="auth-divider"><span>or</span></div>
            <button className="auth-google-button" onClick={continueWithGoogle} disabled={isSubmitting}>
              <span className="google-mark">G</span>
              Continue with Google
            </button>
          </>
        )}

        <div className="auth-modal-footer">
          {mode === "login" && <button onClick={() => switchMode("forgot")} disabled={isSubmitting}>Forgot password?</button>}
          {mode === "forgot" && <button onClick={() => switchMode("login")} disabled={isSubmitting}>Back to login</button>}
          {mode === "signup" && <button onClick={() => switchMode("login")} disabled={isSubmitting}>Already have an account?</button>}
        </div>
      </section>
    </div>
  );
}
