import { memo, useMemo, useState } from "react";
import type { StepSnapshot } from "../types";

interface TreeCanvasProps {
  step: StepSnapshot;
  showColors: boolean;
  showBalance: boolean;
}

const BASE_VIEWBOX = { width: 980, height: 520 };

function nodeClass(step: StepSnapshot, nodeId: string) {
  if (step.highlights.updated?.includes(nodeId)) return "node updated";
  if (step.highlights.active?.includes(nodeId)) return "node active";
  if (step.highlights.compared?.includes(nodeId)) return "node compared";
  if (step.highlights.path?.includes(nodeId)) return "node path";
  return "node";
}

function TreeCanvasComponent({ step, showColors, showBalance }: TreeCanvasProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [dragStart, setDragStart] = useState<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const nodeById = useMemo(() => new Map(step.nodes.map((node) => [node.id, node])), [step.nodes]);

  const viewBox = useMemo(() => {
    const width = BASE_VIEWBOX.width / zoom;
    const height = BASE_VIEWBOX.height / zoom;
    return `${pan.x} ${pan.y} ${width} ${height}`;
  }, [pan.x, pan.y, zoom]);

  const zoomBy = (delta: number) => {
    setZoom((current) => Math.min(2.4, Math.max(0.65, Number((current + delta).toFixed(2)))));
  };

  const resetViewport = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const startPan = (event: React.PointerEvent<SVGSVGElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragStart({ x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y });
  };

  const movePan = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!dragStart) return;
    const scale = 1 / zoom;
    setPan({
      x: dragStart.panX - (event.clientX - dragStart.x) * scale,
      y: dragStart.panY - (event.clientY - dragStart.y) * scale,
    });
  };

  const stopPan = (event: React.PointerEvent<SVGSVGElement>) => {
    if (dragStart) event.currentTarget.releasePointerCapture(event.pointerId);
    setDragStart(null);
  };

  return (
    <div className="canvas-shell">
      <div className="canvas-toolbar" aria-label="Canvas zoom controls">
        <button type="button" onClick={() => zoomBy(-0.15)} title="Zoom out">
          -
        </button>
        <span>{Math.round(zoom * 100)}%</span>
        <button type="button" onClick={() => zoomBy(0.15)} title="Zoom in">
          +
        </button>
        <button type="button" onClick={resetViewport} title="Reset zoom and pan">
          Reset
        </button>
      </div>

      <svg
        viewBox={viewBox}
        className={`tree-svg ${dragStart ? "is-panning" : ""}`}
        role="img"
        aria-label={step.title}
        onPointerDown={startPan}
        onPointerMove={movePan}
        onPointerUp={stopPan}
        onPointerCancel={stopPan}
        onWheel={(event) => {
          event.preventDefault();
          zoomBy(event.deltaY > 0 ? -0.1 : 0.1);
        }}
      >
        <defs>
          <filter id="glow">
            <feGaussianBlur stdDeviation="4" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {step.edges.map((edge) => {
          const from = nodeById.get(edge.from);
          const to = nodeById.get(edge.to);
          if (!from || !to) return null;
          return (
            <line
              key={`${edge.from}-${edge.to}`}
              x1={from.x}
              y1={from.y}
              x2={to.x}
              y2={to.y}
              className="tree-edge"
            />
          );
        })}

        {step.nodes.length === 0 && (
          <g>
            <text x="490" y="250" textAnchor="middle" className="empty-title">
              No nodes to render
            </text>
            <text x="490" y="285" textAnchor="middle" className="empty-copy">
              Choose a ready structure or run the demo to generate a tree.
            </text>
          </g>
        )}

        {step.nodes.map((node) => {
          const fill =
            showColors && node.color === "red"
              ? "#f87171"
              : showColors && node.color === "black"
                ? "#111827"
                : node.color === "accent"
                  ? "#38bdf8"
                  : "#1f2937";
          return (
            <g key={node.id} className={nodeClass(step, node.id)} transform={`translate(${node.x}, ${node.y})`}>
              <circle r="28" fill={fill} filter="url(#glow)" />
              <text textAnchor="middle" dy="6" className="node-label">
                {node.value}
              </text>
              {showBalance && typeof node.balanceFactor === "number" && (
                <text textAnchor="middle" dy="-38" className="node-meta">
                  bf {node.balanceFactor}
                </text>
              )}
              {!showBalance && node.metadata && (
                <text textAnchor="middle" dy="-38" className="node-meta">
                  {node.metadata}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export const TreeCanvas = memo(TreeCanvasComponent);
