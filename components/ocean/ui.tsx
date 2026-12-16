"use client";
/**
 * Round 16 (AE), shared since round 17 (AF): the small pieces every view of /hurricane uses: a canvas
 * that fills its box (optionally turned by dragging and, since round 18, zoomed by the wheel or two
 * fingers), the focus rules that keep Space for the clock, a labelled slider, and the root font size
 * every canvas is measured in.
 */
import { useEffect, useLayoutEffect, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode, type RefObject } from "react";
import { handStep, NO_HAND, wheelZoom, type HandEvent } from "@/lib/ocean/column";
import type { KeyTarget } from "@/lib/ocean/experiments";

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** Does a part of the page around `el` scroll? Then a plain wheel belongs to it, not to the picture. */
function insideScroller(el: HTMLElement): boolean {
  for (let p = el.parentElement; p; p = p.parentElement) {
    if (p.scrollHeight > p.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(p).overflowY)) return true;
  }
  return false;
}

/**
 * A canvas that fills its box at the device's pixel ratio and redraws whenever `draw` changes. With
 * `onDrag` a pointer drag reports its movement in CSS pixels (the 3D column turns with it); with `onZoom`
 * the wheel, a touchpad's pinch and two fingers report a factor.
 */
export function PlotCanvas({ draw, label, onDrag, onZoom }: { draw: Draw; label: string; onDrag?: (dx: number, dy: number) => void; onZoom?: (factor: number) => void }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);
  const hand = useRef(NO_HAND);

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

  // React's onWheel is passive, so it could not keep the page still: a listener of our own.
  useEffect(() => {
    const el = boxRef.current;
    if (!el || !onZoom) return;
    const onWheel = (e: WheelEvent) => {
      // Ctrl is what a touchpad's pinch sends; without it a page that scrolls keeps its wheel.
      if (!e.ctrlKey && insideScroller(el)) return;
      e.preventDefault();
      // The mode first: Firefox answers in pixels, not lines, once the distance has been read without it.
      const mode = e.deltaMode;
      if (e.deltaY !== 0) onZoom(wheelZoom(e.deltaY, mode, e.ctrlKey));
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [onZoom]);

  const step = (e: HandEvent) => {
    const r = handStep(hand.current, e);
    hand.current = r.hand;
    if (r.turn) onDrag?.(r.turn.dx, r.turn.dy);
    if (r.zoom !== undefined) onZoom?.(r.zoom);
  };
  const release = (e: ReactPointerEvent<HTMLDivElement>) => step({ type: "up", id: e.pointerId });
  const drag = onDrag
    ? {
        onPointerDown: (e: ReactPointerEvent<HTMLDivElement>) => {
          if (e.button !== 0) return;
          step({ type: "down", id: e.pointerId, at: { x: e.clientX, y: e.clientY }, finger: e.pointerType === "touch" });
          e.currentTarget.setPointerCapture(e.pointerId);
        },
        onPointerMove: (e: ReactPointerEvent<HTMLDivElement>) => step({ type: "move", id: e.pointerId, at: { x: e.clientX, y: e.clientY } }),
        onPointerUp: release,
        onPointerCancel: release,
        onLostPointerCapture: release,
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

/**
 * Words that change with the variables, in a box as tall as the tallest of their variants at this width:
 * a line more or less would otherwise move the picture beside or under them, and change its size.
 */
export function Hold({ variants, children }: { variants: readonly ReactNode[]; children: ReactNode }) {
  return (
    <div className="oc-hold">
      {variants.map((v, i) => (
        <div key={i} className="oc-unseen" aria-hidden="true">
          {v}
        </div>
      ))}
      <div>{children}</div>
    </div>
  );
}

/**
 * A slider of the controls column: its name and value on one line, the slider under them, then buttons for
 * some of its values (`children`) and a note.
 */
export function Slider({
  label,
  value,
  min,
  max,
  step,
  output,
  note,
  onChange,
  children,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  output: string;
  note?: ReactNode;
  onChange: (v: number) => void;
  children?: ReactNode;
}) {
  return (
    <div className="oc-field">
      <label>
        <span>{label}</span>
        <output>{output}</output>
        <input type="range" onPointerUp={releaseFocus} min={min} max={max} step={step} value={value} aria-valuetext={output} onChange={(e) => onChange(Number(e.target.value))} />
      </label>
      {children}
      {typeof note === "string" ? <p className="oc-aside">{note}</p> : note}
    </div>
  );
}
