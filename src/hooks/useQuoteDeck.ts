import { useCallback, useRef } from "react";

export function useQuoteDeck() {
  const usedByDeck = useRef(new Map<string, Set<number>>());

  return useCallback((deckName: string, quotes: string[]) => {
    if (quotes.length === 0) {
      return "";
    }

    const used = usedByDeck.current.get(deckName) ?? new Set<number>();
    if (used.size >= quotes.length) {
      used.clear();
    }

    const available = quotes
      .map((_, index) => index)
      .filter((index) => !used.has(index));
    const nextIndex = available[Math.floor(Math.random() * available.length)];
    used.add(nextIndex);
    usedByDeck.current.set(deckName, used);
    return quotes[nextIndex];
  }, []);
}
