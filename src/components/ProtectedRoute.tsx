import type { ReactNode } from "react";
import { useAuth } from "../hooks/useAuth";

interface ProtectedRouteProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function ProtectedRoute({ children, fallback }: ProtectedRouteProps) {
  const { loading, isAuthenticated } = useAuth();

  if (loading) {
    return <div className="route-loader">Checking account session...</div>;
  }

  if (!isAuthenticated) {
    return fallback ?? <div className="route-loader">Please log in to continue.</div>;
  }

  return <>{children}</>;
}
