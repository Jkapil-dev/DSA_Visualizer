import type { CSSProperties } from "react";
import type { StructureId } from "../types";

export interface SelectorItem {
  key: string;
  label: string;
  type: string;
  difficulty: string;
  status: "ready" | "coming-soon" | "concept";
  structureId?: StructureId;
  accent: string;
}

interface QuickSelectProps {
  items: SelectorItem[];
  onSelect: (item: SelectorItem) => void;
}

export function QuickSelect({ items, onSelect }: QuickSelectProps) {
  return (
    <section className="quick-grid" aria-label="Quick select data structures">
      {items.map((item) => (
        <button
          key={item.key}
          className={`quick-card ${item.status}`}
          onClick={() => onSelect(item)}
          style={{ "--card-accent": item.accent } as CSSProperties}
        >
          <span className="quick-card-glow" />
          <div>
            <p>{item.type}</p>
            <h3>{item.label}</h3>
          </div>
          <dl>
            <div><dt>Status</dt><dd>{item.status === "ready" ? "Playable" : "Preview"}</dd></div>
            <div><dt>Difficulty</dt><dd>{item.difficulty}</dd></div>
          </dl>
        </button>
      ))}
    </section>
  );
}
