/**
 * Round 16 (AE): the lab's four pictures, drawn on a canvas in the style of the course's slides:
 * white ground, a light grid, darker zero lines, Arial, navy / teal / rust. Browser only; every
 * number comes from lib/ocean/experiments.
 *
 * Each current has a colour AND a marker shape (teal circle, rust diamond, navy square, blue
 * triangle), so it is told apart without colour. Markers that land on the same spot are drawn nested: an earlier one larger,
 * so its colour stays visible around the later one.
 */
import { chooseTicks } from "@/lib/render/ticks";
import {
  currentAt,
  currentFacts,
  sampleTimes,
  type Box,
  type Current,
  type Tone,
} from "@/lib/ocean/experiments";

export const INK = {
  navy: "#0B2D41",
  body: "#1C4254",
  muted: "#506C79",
  grid: "#E3ECEF",
  axis: "#93AAB3",
} as const;

export const TONE_COLOR: Record<Tone, string> = { teal: "#007976", rust: "#C54A22", navy: "#0B2D41", blue: "#2D6CB5" };
export type Shape = "circle" | "diamond" | "square" | "triangle";
export const TONE_SHAPE: Record<Tone, Shape> = { teal: "circle", rust: "diamond", navy: "square", blue: "triangle" };

const FONT = 'Arial, "Helvetica Neue", Helvetica, "PingFang SC", "Microsoft YaHei", sans-serif';

type Plot = {
  ctx: CanvasRenderingContext2D;
  fs: number;
  left: number;
  top: number;
  width: number;
  height: number;
  box: Box;
  X: (x: number) => number;
  Y: (y: number) => number;
};

/** A tick value with the true minus sign and the decimals its step needs. */
function tickText(v: number, step: number): string {
  const decimals = Math.max(0, Math.min(6, -Math.floor(Math.log10(step) + 1e-9)));
  const s = v.toFixed(decimals);
  return /^-0\.?0*$/.test(s) ? s.slice(1) : s.replace("-", "−");
}

/**
 * Clears the canvas and draws the frame: grid, zero lines, tick numbers and the axis names. With
 * `equal` one unit has the same length across and up (the box grows in one direction to fill).
 */
function frame(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, box0: Box, o: { xLabel: string; yLabel: string; equal?: boolean }): Plot {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const left = fs * 4.4;
  const right = fs * 0.9;
  const top = fs * 0.7;
  const bottom = fs * 3.1;
  const width = Math.max(10, w - left - right);
  const height = Math.max(10, h - top - bottom);
  let box = box0;
  if (o.equal) {
    const sx = width / (box.xMax - box.xMin);
    const sy = height / (box.yMax - box.yMin);
    const s = Math.min(sx, sy);
    const cx = (box.xMin + box.xMax) / 2;
    const cy = (box.yMin + box.yMax) / 2;
    const hx = width / s / 2;
    const hy = height / s / 2;
    box = { xMin: cx - hx, xMax: cx + hx, yMin: cy - hy, yMax: cy + hy };
  }
  const X = (x: number) => left + ((x - box.xMin) / (box.xMax - box.xMin)) * width;
  const Y = (y: number) => top + ((box.yMax - y) / (box.yMax - box.yMin)) * height;
  const p: Plot = { ctx, fs, left, top, width, height, box, X, Y };

  const xt = chooseTicks({ min: box.xMin, max: box.xMax }, Math.max(2, Math.round(width / (fs * 5.5))));
  const yt = chooseTicks({ min: box.yMin, max: box.yMax }, Math.max(2, Math.round(height / (fs * 3.2))));
  const xs = xt.length > 1 ? xt[1] - xt[0] : 1;
  const ys = yt.length > 1 ? yt[1] - yt[0] : 1;

  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.grid;
  ctx.beginPath();
  for (const x of xt) {
    const px = Math.round(X(x)) + 0.5;
    ctx.moveTo(px, top);
    ctx.lineTo(px, top + height);
  }
  for (const y of yt) {
    const py = Math.round(Y(y)) + 0.5;
    ctx.moveTo(left, py);
    ctx.lineTo(left + width, py);
  }
  ctx.stroke();

  ctx.strokeStyle = INK.axis;
  ctx.beginPath();
  if (box.xMin < 0 && box.xMax > 0) {
    const px = Math.round(X(0)) + 0.5;
    ctx.moveTo(px, top);
    ctx.lineTo(px, top + height);
  }
  if (box.yMin < 0 && box.yMax > 0) {
    const py = Math.round(Y(0)) + 0.5;
    ctx.moveTo(left, py);
    ctx.lineTo(left + width, py);
  }
  ctx.stroke();

  ctx.fillStyle = INK.muted;
  ctx.font = `${0.78 * fs}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  for (const x of xt) ctx.fillText(tickText(x, xs), X(x), top + height + fs * 0.35);
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  for (const y of yt) ctx.fillText(tickText(y, ys), left - fs * 0.4, Y(y));

  ctx.fillStyle = INK.body;
  ctx.font = `bold ${0.8 * fs}px ${FONT}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "bottom";
  ctx.fillText(o.xLabel, left + width / 2, h - fs * 0.15);
  ctx.save();
  ctx.translate(fs * 0.95, top + height / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.textBaseline = "middle";
  ctx.fillText(o.yLabel, 0, 0);
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, width, height);
  ctx.clip();
  return p;
}

function endFrame(p: Plot): void {
  p.ctx.restore();
}

function polyline(p: Plot, pts: readonly (readonly [number, number])[], color: string, width: number): void {
  if (pts.length < 2) return;
  const { ctx } = p;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(p.X(pts[0][0]), p.Y(pts[0][1]));
  for (let i = 1; i < pts.length; i++) ctx.lineTo(p.X(pts[i][0]), p.Y(pts[i][1]));
  ctx.stroke();
}

/** A marker of a current, with a white edge that separates it from what lies beneath. */
export function drawMarker(ctx: CanvasRenderingContext2D, shape: Shape, x: number, y: number, r: number, color: string): void {
  ctx.beginPath();
  if (shape === "circle") {
    ctx.arc(x, y, r, 0, 2 * Math.PI);
  } else if (shape === "diamond") {
    const d = r * 1.3;
    ctx.moveTo(x, y - d);
    ctx.lineTo(x + d, y);
    ctx.lineTo(x, y + d);
    ctx.lineTo(x - d, y);
    ctx.closePath();
  } else if (shape === "triangle") {
    const d = r * 1.35;
    ctx.moveTo(x, y - d);
    ctx.lineTo(x + d * 0.92, y + d * 0.6);
    ctx.lineTo(x - d * 0.92, y + d * 0.6);
    ctx.closePath();
  } else {
    const s = r * 0.9;
    ctx.rect(x - s, y - s, 2 * s, 2 * s);
  }
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, r * 0.22);
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();
}

/** The start: an open ring, a shape no current uses (the navy current's marker is a square). */
function drawStart(p: Plot, x: number, y: number): void {
  const { ctx } = p;
  ctx.beginPath();
  ctx.arc(p.X(x), p.Y(y), p.fs * 0.36, 0, 2 * Math.PI);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.lineWidth = Math.max(1.5, p.fs * 0.15);
  ctx.strokeStyle = INK.navy;
  ctx.stroke();
}

/**
 * Markers in order, each enlarged by the number of LATER markers on (nearly) the same spot, so that
 * coinciding markers nest instead of hiding each other.
 */
function drawMarkers(p: Plot, items: readonly { x: number; y: number; tone: Tone }[]): void {
  const base = p.fs * 0.5;
  const px = items.map((m) => [p.X(m.x), p.Y(m.y)] as const);
  items.forEach((m, i) => {
    let later = 0;
    for (let j = i + 1; j < items.length; j++) {
      if (Math.hypot(px[i][0] - px[j][0], px[i][1] - px[j][1]) < base * 1.8) later++;
    }
    drawMarker(p.ctx, TONE_SHAPE[m.tone], px[i][0], px[i][1], base * (1 + 0.75 * later), TONE_COLOR[m.tone]);
  });
}

function arrow(p: Plot, x0: number, y0: number, x1: number, y1: number, color: string): void {
  const { ctx } = p;
  const ax = p.X(x0), ay = p.Y(y0), bx = p.X(x1), by = p.Y(y1);
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 2) return;
  const ux = (bx - ax) / len, uy = (by - ay) / len;
  const head = p.fs * 0.7;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ax, ay);
  ctx.lineTo(bx - ux * head * 0.8, by - uy * head * 0.8);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(bx, by);
  ctx.lineTo(bx - ux * head - uy * head * 0.45, by - uy * head + ux * head * 0.45);
  ctx.lineTo(bx - ux * head + uy * head * 0.45, by - uy * head - ux * head * 0.45);
  ctx.closePath();
  ctx.fill();
}

export type Axes = { x: string; y: string };

/** The velocity plane (u, v): each current's path from (1, 0) up to t, its marker at t. */
export function drawVelocity(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fs: number,
  o: { currents: readonly Current[]; t: number; box: Box; axes: Axes; arrows: boolean },
): void {
  const p = frame(ctx, w, h, fs, o.box, { xLabel: o.axes.x, yLabel: o.axes.y, equal: true });
  const ts = sampleTimes(o.t);
  for (const c of o.currents) {
    polyline(p, ts.map((t) => { const s = currentAt(c, t); return [s.u, s.v] as const; }), TONE_COLOR[c.tone], fs * 0.2);
  }
  if (o.arrows) {
    // The initial direction (u′(0), v′(0)) = (−k, −f), drawn as the change over 1.5 h.
    for (const c of o.currents) {
      const f = currentFacts(c);
      arrow(p, 1, 0, 1 + 1.5 * f.du0, 1.5 * f.dv0, TONE_COLOR[c.tone]);
    }
  }
  drawStart(p, 1, 0);
  if (o.t > 0) drawMarkers(p, o.currents.map((c) => { const s = currentAt(c, o.t); return { x: s.u, y: s.v, tone: c.tone }; }));
  endFrame(p);
}

/** The complex plane: each current's eigenvalues −k ± i|f| (they do not change with time). */
export function drawEigen(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fs: number,
  o: { currents: readonly Current[]; box: Box; axes: Axes },
): void {
  const p = frame(ctx, w, h, fs, o.box, { xLabel: o.axes.x, yLabel: o.axes.y });
  const pts: { x: number; y: number; tone: Tone }[] = [];
  for (const sign of [1, -1]) {
    for (const c of o.currents) {
      const f = currentFacts(c);
      pts.push({ x: f.re, y: sign * f.im, tone: c.tone });
    }
  }
  drawMarkers(p, pts);
  endFrame(p);
}

/** u(t) = e^{−kt} cos(ft) over the timeline, drawn up to t, with a thin line at t. */
export function drawTime(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fs: number,
  o: { currents: readonly Current[]; t: number; box: Box; axes: Axes },
): void {
  const p = frame(ctx, w, h, fs, o.box, { xLabel: o.axes.x, yLabel: o.axes.y });
  const ts = sampleTimes(o.t);
  for (const c of o.currents) {
    polyline(p, ts.map((t) => [t, currentAt(c, t).u] as const), TONE_COLOR[c.tone], fs * 0.2);
  }
  // The time line and the markers sit on the box's left and right edges at t = 0 and t = end:
  // drawn outside the clip so they are not cut in half (|u| <= 1 < 1.1 keeps them inside vertically).
  endFrame(p);
  if (o.t > 0) {
    const x = Math.round(p.X(o.t)) + 0.5;
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(x, p.top);
    ctx.lineTo(x, p.top + p.height);
    ctx.stroke();
    drawMarkers(p, o.currents.map((c) => ({ x: o.t, y: currentAt(c, o.t).u, tone: c.tone })));
  } else {
    drawStart(p, 0, 1);
  }
}

/** The buoy's displacement in km from its start (0, 0), up to t. */
export function drawPosition(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  fs: number,
  o: { currents: readonly Current[]; t: number; box: Box; axes: Axes },
): void {
  const p = frame(ctx, w, h, fs, o.box, { xLabel: o.axes.x, yLabel: o.axes.y, equal: true });
  const ts = sampleTimes(o.t);
  for (const c of o.currents) {
    polyline(p, ts.map((t) => { const s = currentAt(c, t); return [s.x, s.y] as const; }), TONE_COLOR[c.tone], fs * 0.2);
  }
  drawStart(p, 0, 0);
  if (o.t > 0) drawMarkers(p, o.currents.map((c) => { const s = currentAt(c, o.t); return { x: s.x, y: s.y, tone: c.tone }; }));
  endFrame(p);
}
