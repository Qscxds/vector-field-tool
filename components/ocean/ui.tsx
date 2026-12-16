"use client";
/**
 * Round 16 (AE), shared since round 17 (AF): the small pieces every view of /hurricane uses: a canvas
 * that fills its box (optionally turned by dragging), the focus rules that keep Space for the clock,
 * and the root font size every canvas is measured in.
 */
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import type { KeyTarget } from "@/lib/ocean/experiments";

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/**
 * A canvas that fills its box at the device's pixel ratio and redraws whenever `draw` changes. With
 * `onDrag` a pointer drag reports its movement in CSS pixels (the 3D column turns with it).
 */
export function PlotCanvas({ draw, label, onDrag }: { draw: Draw; label: string; onDrag?: (dx: number, dy: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const last = useRef<{ id: number; x: number; y: number } | null>(null);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const next = { w: Math.round(r.width), h: Math.round(r.height) };
      setSize((s) => (s && s.w === next.w && s.h === next.h ? s : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !size || size.w < 2 || size.h < 2) return;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(size.w * dpr);
    const H = Math.round(size.h * dpr);
    if (c.width !== W) c.width = W;
    if (c.height !== H) c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, size.w, size.h);
  }, [size, draw]);

  const drag = onDrag
    ? {
        onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
          if (e.button !== 0) return;
          last.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => {
          const p = last.current;
          if (!p || p.id !== e.pointerId) return;
          const dx = e.clientX - p.x;
          const dy = e.clientY - p.y;
          if (dx === 0 && dy === 0) return;
          last.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
          onDrag(dx, dy);
        },
        onPointerUp: () => {
          last.current = null;
        },
        onPointerCancel: () => {
          last.current = null;
        },
      }
    : {};

  return (
    <div ref={boxRef} className={onDrag ? "oc-canvas oc-orbit" : "oc-canvas"} {...drag}>
      <canvas ref={canvasRef} role="img" aria-label={label} />
    </div>
  );
}

/**
 * A mouse click must not leave the focus on a button: Space would then click that button again
 * instead of playing (the browser's rule for a focused button, which keyTargetOf respects). The click
 * itself still fires; keyboard focus with Tab works as usual.
 */
export const noFocus = (e: ReactMouseEvent) => e.preventDefault();
/** A slider dragged with the pointer gives the keys back when released (the arrows step the views). */
export const releaseFocus = (e: ReactPointerEvent<HTMLInputElement>) => e.currentTarget.blur();

/** Where a key press lands: an editable field keeps every key, a slider its arrows, a button Space and Enter. */
export function keyTargetOf(target: EventTarget | null): KeyTarget {
  if (!(target instanceof HTMLElement)) return "none";
  if (target instanceof HTMLInputElement && target.type === "range") return "slider";
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return "text";
  if (tag === "BUTTON" || tag === "A" || target.getAttribute("role") === "button") return "control";
  return "none";
}

/** The root font size in px (every canvas size is in these units). */
export function useRootFontPx(ref: RefObject<HTMLElement | null>): number {
  const [fs, setFs] = useState(14);
  useLayoutEffect(() => {
    const read = () => {
      const el = ref.current;
      if (!el) return;
      const v = parseFloat(getComputedStyle(el).fontSize);
      if (Number.isFinite(v) && v > 0) setFs(v);
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [ref]);
  return fs;
}

/** A labelled slider of the controls row. */
export function Slider({
  label,
  value,
  min,
  max,
  step,
  output,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  output: string;
  onChange: (v: number) => void;
}) {
  return (
    <label className="oc-slider">
      <span>{label}</span>
      <input type="range" onPointerUp={releaseFocus} min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{output}</output>
    </label>
  );
}
