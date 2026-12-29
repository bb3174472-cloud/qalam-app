import React, { useRef, useState } from 'react';
import type { DrawingPoint, DrawingStroke, DrawingTool } from '../types';
import { generateId } from '../utils/text';

export function pointsToSvgPath(points: DrawingPoint[], w: number, h: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) {
    const x = points[0].x * w;
    const y = points[0].y * h;
    return `M ${x.toFixed(1)} ${y.toFixed(1)} L ${(x + 0.1).toFixed(1)} ${(y + 0.1).toFixed(1)}`;
  }
  const cmds = [`M ${(points[0].x * w).toFixed(1)} ${(points[0].y * h).toFixed(1)}`];
  for (let i = 1; i < points.length - 1; i += 1) {
    const mx = ((points[i].x + points[i + 1].x) / 2) * w;
    const my = ((points[i].y + points[i + 1].y) / 2) * h;
    cmds.push(`Q ${(points[i].x * w).toFixed(1)} ${(points[i].y * h).toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`);
  }
  const last = points[points.length - 1];
  cmds.push(`L ${(last.x * w).toFixed(1)} ${(last.y * h).toFixed(1)}`);
  return cmds.join(' ');
}

interface DrawingOverlayProps {
  strokes: DrawingStroke[];
  pageIndex: number;
  aspectRatio: number; // height / width (e.g. 297/210)
  interactive: boolean;
  tool: DrawingTool;
  color: string;
  size: number;
  onAddStroke: (stroke: DrawingStroke) => void;
  onEraseAt: (pageIndex: number, point: DrawingPoint, radiusNorm: number) => void;
  onLockScroll?: (locked: boolean) => void;
}

const SVG_W = 1000;

export const DrawingOverlay: React.FC<DrawingOverlayProps> = ({
  strokes,
  pageIndex,
  aspectRatio,
  interactive,
  tool,
  color,
  size,
  onAddStroke,
  onEraseAt,
  onLockScroll,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const [livePoints, setLivePoints] = useState<DrawingPoint[]>([]);

  const svgH = Math.round(SVG_W * aspectRatio);
  const pageStrokes = strokes.filter((s) => (s.pageIndex || 0) === pageIndex);

  const getNormalizedPoint = (e: React.PointerEvent<SVGSVGElement>): DrawingPoint | null => {
    const svg = svgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Safe fallback
    }
    activePointerRef.current = e.pointerId;
    onLockScroll?.(true);

    const pt = getNormalizedPoint(e);
    if (!pt) return;

    if (tool === 'eraser') {
      onEraseAt(pageIndex, pt, Math.max(0.025, size / 350));
      return;
    }
    setLivePoints([pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!interactive || activePointerRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    const pt = getNormalizedPoint(e);
    if (!pt) return;

    if (tool === 'eraser') {
      onEraseAt(pageIndex, pt, Math.max(0.025, size / 350));
      return;
    }
    setLivePoints((prev) => [...prev, pt]);
  };

  const handlePointerEnd = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.preventDefault();
    e.stopPropagation();
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Safe fallback
    }
    activePointerRef.current = null;
    onLockScroll?.(false);

    if (tool !== 'eraser' && livePoints.length > 0) {
      onAddStroke({
        id: generateId(),
        pageIndex,
        tool,
        color,
        width: tool === 'highlighter' ? size * 3.4 : size,
        opacity: tool === 'highlighter' ? 0.36 : 1,
        points: livePoints,
      });
    }
    setLivePoints([]);
  };

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${SVG_W} ${svgH}`}
      preserveAspectRatio="none"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className={`qalam-drawing-layer absolute inset-0 h-full w-full ${
        interactive ? 'pointer-events-auto cursor-crosshair touch-none' : 'pointer-events-none'
      }`}
      style={{ zIndex: interactive ? 35 : 20 }}
      aria-hidden={!interactive}
    >
      {pageStrokes.map((stroke) => (
        <path
          key={stroke.id}
          d={pointsToSvgPath(stroke.points, SVG_W, svgH)}
          fill="none"
          stroke={stroke.color}
          strokeWidth={stroke.width}
          strokeOpacity={stroke.opacity}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={stroke.tool === 'highlighter' ? { mixBlendMode: 'multiply' } : undefined}
        />
      ))}

      {livePoints.length > 0 && tool !== 'eraser' && (
        <path
          d={pointsToSvgPath(livePoints, SVG_W, svgH)}
          fill="none"
          stroke={color}
          strokeWidth={tool === 'highlighter' ? size * 3.4 : size}
          strokeOpacity={tool === 'highlighter' ? 0.36 : 1}
          strokeLinecap="round"
          strokeLinejoin="round"
          style={tool === 'highlighter' ? { mixBlendMode: 'multiply' } : undefined}
        />
      )}
    </svg>
  );
};
