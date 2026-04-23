import { useCallback } from "react";

export function useScrollToSection() {
  return useCallback((id: string) => {
    const element = document.getElementById(id);
    element?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);
}
