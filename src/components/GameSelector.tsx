import { useEffect, useMemo, useRef, useState } from "react";
import { failQuotes, gameOverQuotes, nearMissQuotes, successQuotes } from "../data/quotes";
import { useQuoteDeck } from "../hooks/useQuoteDeck";
import type { SelectorItem } from "./QuickSelect";

interface GameSelectorProps {
  items: SelectorItem[];
  jokesEnabled: boolean;
  onSelect: (item: SelectorItem) => void;
  onQuote: (message: string, tone?: "success" | "fail" | "info") => void;
  onBadge: (badge: string) => void;
}

interface BallState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  flying: boolean;
}

const SLINGSHOT = { x: 450, y: 432 };
const GRAVITY = 0.28;

export default function GameSelector({ items, jokesEnabled, onSelect, onQuote, onBadge }: GameSelectorProps) {
  const getQuote = useQuoteDeck();
  const targets = useMemo(() => {
    const byKey = new Map(items.filter((item) => item.structureId).map((item) => [item.key, item]));
    const layout = [
      { key: "avl", x: 394, y: 42 },
      { key: "heap", x: 238, y: 122 },
      { key: "rb", x: 550, y: 122 },
      { key: "trie", x: 145, y: 214 },
      { key: "segment", x: 642, y: 214 },
      { key: "fenwick", x: 74, y: 314 },
      { key: "hash", x: 716, y: 314 },
      { key: "graph", x: 190, y: 394 },
      { key: "btree", x: 598, y: 394 },
    ];

    return layout
      .map((target) => {
        const item = byKey.get(target.key);
        return item ? { item, x: target.x, y: target.y, w: 112, h: 54 } : null;
      })
      .filter((target): target is { item: SelectorItem; x: number; y: number; w: number; h: number } => Boolean(target));
  }, [items]);

  const [ball, setBall] = useState<BallState>({ x: SLINGSHOT.x, y: SLINGSHOT.y, vx: 0, vy: 0, flying: false });
  const [dragging, setDragging] = useState(false);
  const [attempts, setAttempts] = useState(3);
  const [hitKey, setHitKey] = useState<string | null>(null);
  const [streak, setStreak] = useState(Number(window.localStorage.getItem("dsa-visualizer-pro:streak") ?? 0));
  const frameRef = useRef<number | null>(null);

  const trajectory = useMemo(() => {
    if (!dragging || ball.flying) return [];
    const vx = (SLINGSHOT.x - ball.x) * 0.36;
    const vy = (SLINGSHOT.y - ball.y) * 0.36;
    return Array.from({ length: 13 }, (_, index) => {
      const t = index * 3.2;
      return { x: SLINGSHOT.x + vx * t, y: SLINGSHOT.y + vy * t + 0.5 * GRAVITY * t * t };
    });
  }, [ball, dragging]);

  const resetBall = () => setBall({ x: SLINGSHOT.x, y: SLINGSHOT.y, vx: 0, vy: 0, flying: false });

  useEffect(() => {
    if (!ball.flying) return;

    const tick = () => {
      setBall((current) => {
        const next = {
          x: current.x + current.vx,
          y: current.y + current.vy,
          vx: current.vx * 0.992,
          vy: current.vy + GRAVITY,
          flying: true,
        };

        const hit = targets.find((target) =>
          next.x >= target.x && next.x <= target.x + target.w && next.y >= target.y && next.y <= target.y + target.h,
        );

        if (hit) {
          setHitKey(hit.item.key);
          const nextStreak = streak + 1;
          setStreak(nextStreak);
          window.localStorage.setItem("dsa-visualizer-pro:streak", String(nextStreak));
          onBadge("First Hit");
          if (nextStreak >= 3) onBadge("3 Win Streak");
          if (attempts === 3 && hit.item.structureId === "avl") onBadge("Physics Graduate");
          onQuote(jokesEnabled ? getQuote("success", successQuotes) : `${hit.item.label} unlocked.`, "success");
          window.setTimeout(() => onSelect(hit.item), 900);
          return { ...next, flying: false };
        }

        if (next.x > 940 || next.y > 540 || next.x < -60) {
          const remaining = attempts - 1;
          setAttempts(remaining);
          setStreak(0);
          window.localStorage.setItem("dsa-visualizer-pro:streak", "0");
          if (remaining <= 0) {
            onQuote(jokesEnabled ? getQuote("game-over", gameOverQuotes) : "Out of attempts. Reset and try again.", "fail");
          } else {
            const near = targets.some((target) => Math.abs(next.x - (target.x + target.w / 2)) < 80);
            onQuote(
              jokesEnabled
                ? getQuote(near ? "near" : "fail", near ? nearMissQuotes : failQuotes)
                : `${remaining} attempt${remaining === 1 ? "" : "s"} left.`,
              "fail",
            );
          }
          return { x: SLINGSHOT.x, y: SLINGSHOT.y, vx: 0, vy: 0, flying: false };
        }

        return next;
      });
      frameRef.current = window.requestAnimationFrame(tick);
    };

    frameRef.current = window.requestAnimationFrame(tick);
    return () => {
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [attempts, ball.flying, getQuote, jokesEnabled, onBadge, onQuote, onSelect, streak, targets]);

  const startDrag = (event: React.PointerEvent<SVGCircleElement>) => {
    if (ball.flying || attempts <= 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(true);
  };

  const moveDrag = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!dragging || ball.flying) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 900;
    const y = ((event.clientY - rect.top) / rect.height) * 500;
    const dx = Math.max(-185, Math.min(185, x - SLINGSHOT.x));
    const dy = Math.max(-145, Math.min(90, y - SLINGSHOT.y));
    setBall({ x: SLINGSHOT.x + dx, y: SLINGSHOT.y + dy, vx: 0, vy: 0, flying: false });
  };

  const release = () => {
    if (!dragging || ball.flying) return;
    setDragging(false);
    setBall((current) => ({
      ...current,
      vx: (SLINGSHOT.x - current.x) * 0.36,
      vy: (SLINGSHOT.y - current.y) * 0.36,
      flying: true,
    }));
  };

  const resetGame = () => {
    setAttempts(3);
    setHitKey(null);
    resetBall();
    onQuote("Slingshot reset. Daily challenge: hit AVL in one shot.", "info");
  };

  return (
    <section className="game-selector" aria-label="Slingshot data structure selector">
      <div className="game-hud">
        <div>
          <p className="eyebrow">Daily Challenge</p>
          <h3>Hit AVL in one shot</h3>
        </div>
        <div className="attempts">Attempts: {attempts}</div>
        <button onClick={resetGame}>Reset</button>
      </div>

      <svg className="slingshot-stage" viewBox="0 0 900 500" onPointerMove={moveDrag} onPointerUp={release} onPointerCancel={release}>
        <defs>
          <filter id="targetGlow"><feGaussianBlur stdDeviation="4" result="blur" /><feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <path className="terrain-line" d="M0 455 C180 430 310 470 450 438 C610 405 735 468 900 428" />
        <g className="slingshot-frame">
          <path d="M418 462 L450 354 L482 462" />
        </g>
        {targets.map((target) => (
          <g key={target.item.key} className={`target-card ${hitKey === target.item.key ? "hit" : ""}`} filter="url(#targetGlow)">
            <rect x={target.x} y={target.y} width={target.w} height={target.h} rx="14" />
            <text x={target.x + target.w / 2} y={target.y + 34} textAnchor="middle">{target.item.label.replace(" Tree", "")}</text>
          </g>
        ))}
        {trajectory.map((point, index) => <circle key={index} className="trajectory-dot" cx={point.x} cy={point.y} r={Math.max(1.5, 4 - index * 0.18)} />)}
        <circle className="selector-ball" cx={ball.x} cy={ball.y} r="18" onPointerDown={startDrag} />
        {hitKey && Array.from({ length: 16 }, (_, index) => (
          <circle key={index} className="spark-particle" cx={ball.x} cy={ball.y} r="3" style={{ "--spark-angle": `${index * 22.5}deg` } as React.CSSProperties} />
        ))}
      </svg>

      <p className="mobile-game-note">Mobile tip: drag the cyan orb backward, release, and let algorithm destiny decide.</p>
    </section>
  );
}
