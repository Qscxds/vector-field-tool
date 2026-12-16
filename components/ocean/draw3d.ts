/**
 * Round 17 (AF): the Ekman views' pictures on a canvas, in the style of the final slides (slide 7's
 * column, slide 11's eigenvalues): white ground, the sea surface as a light teal disc, the wind navy,
 * the currents teal, the total flow rust. Browser only; every number comes from lib/ocean/ekman-lab.
 *
 * The column is orthographic (lib/ocean/ekman-lab `project`): x east, y north, z up in model units
 * where the surface ring is radius 1 and the column is COLUMN_MIN to COLUMN_MAX deep.
 */
import { modesFrame, project, type Camera, type ModeRow } from "@/lib/ocean/ekman-lab";
import { chooseTicks } from "@/lib/render/ticks";
import { cAbs, type C } from "@/lib/ocean/physics";
import { INK, TONE_COLOR } from "./charts";

const FONT = 'Arial, "Helvetica Neue", Helvetica, "PingFang SC", "Microsoft YaHei", sans-serif';
const TEAL = TONE_COLOR.teal;
const RUST = TONE_COLOR.rust;
const NAVY = INK.navy;
/**
 * The column's depth in units of the ring's radius: it fills the picture's height between these
 * (slide 7 draws it about twice as tall as wide). Depth and speed have different units, so only the
 * speeds are to scale with each other, and the depths with each other.
 */
const COLUMN_MIN = 1.3;
const COLUMN_MAX = 2.8;
/** Arrows drawn down the column. */
const ARROWS = 14;

export type ColumnLabels = {
  wind: string;
  surface: string;
  total: string;
  north: string;
  east: string;
  ring: string;
  /** Under the column when it ends on still water (the wind-stop layer). */
  still: string | null;
  depthTick: (metres: number) => string;
  /** "d = 52 m" beside the axis, or null. */
  d: string | null;
  /** Centred in the picture when there is no current to draw (the equator). */
  empty: string | null;
};

export type ColumnOptions = {
  camera: Camera;
  /** Metres shown down the axis. */
  axisDepth: number;
  /** The ring's radius, m/s. */
  ring: number;
  /** The current at a depth (m, ≥ 0), m/s; null draws the empty column. */
  at: ((depth: number) => C) | null;
  /** The current is drawn down to here (m): the wind-stop layer's bottom H, still water below it. */
  bottom: number;
  /** A dashed curve and surface arrow at the same scale: the slides' case, or the layer's start. */
  ghost?: ((depth: number) => C) | null;
  /** A depth to highlight, m. */
  probe?: number | null;
  /** The Ekman depth for a tick, m. */
  d?: number | null;
  wind: "steady" | "stopped";
  /** The direction of the total flow (any length), or null. */
  total?: C | null;
  labels: ColumnLabels;
};

type P2 = { x: number; y: number };

function nice(range: number, target: number): number {
  const raw = range / Math.max(1, target);
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  for (const m of [1, 2, 2.5, 5, 10]) if (m * p >= raw) return m * p;
  return 10 * p;
}

function arrowHead(ctx: CanvasRenderingContext2D, a: P2, b: P2, head: number, color: string, width: number): void {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 1.5) return;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const hd = Math.min(head, len * 0.45);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x - ux * hd * 0.7, b.y - uy * hd * 0.7);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - ux * hd - uy * hd * 0.42, b.y - uy * hd + ux * hd * 0.42);
  ctx.lineTo(b.x - ux * hd + uy * hd * 0.42, b.y - uy * hd - ux * hd * 0.42);
  ctx.closePath();
  ctx.fill();
}

function label(ctx: CanvasRenderingContext2D, text: string, p: P2, fs: number, color: string, align: CanvasTextAlign, baseline: CanvasTextBaseline, weight = 700): void {
  ctx.font = `${weight} ${0.85 * fs}px ${FONT}`;
  // Kept inside the canvas: a label near the edge slides in rather than being cut off.
  const width = ctx.measureText(text).width;
  const canvasW = ctx.canvas.width / (ctx.getTransform().a || 1);
  const x0 = align === "center" ? p.x - width / 2 : align === "right" || align === "end" ? p.x - width : p.x;
  const shift = Math.max(0, 3 - x0) - Math.max(0, x0 + width - (canvasW - 3));
  p = { x: p.x + shift, y: p.y };
  ctx.textAlign = align;
  ctx.textBaseline = baseline;
  ctx.lineWidth = Math.max(2, fs * 0.28);
  ctx.strokeStyle = "rgba(255,255,255,0.9)";
  ctx.lineJoin = "round";
  ctx.strokeText(text, p.x, p.y);
  ctx.fillStyle = color;
  ctx.fillText(text, p.x, p.y);
}

/** The water column: surface disc, axis with depths, an arrow per depth, the spiral of their tips. */
export function drawColumn(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, o: ColumnOptions): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const cam = o.camera;
  const theta = (cam.pitch * Math.PI) / 180;
  const above = cam.pitch > 75;
  // Fit: the ring (plus room for labels) across, the column from its bottom to the surface up.
  const R = 1;
  const reach = 1.32;
  const yTop = reach * Math.sin(theta) + 0.12;
  const padX = fs * 1.2;
  const padTop = fs * 1.4;
  const padBottom = fs * (o.labels.still ? 2.6 : 1.8);
  // The tallest column the width allows, within COLUMN_MIN..COLUMN_MAX.
  const widthScale = (w - 2 * padX) / (2 * reach);
  const room = (h - padTop - padBottom) / widthScale - yTop - R * Math.sin(theta);
  const colH = Math.cos(theta) > 0.05 ? Math.min(COLUMN_MAX, Math.max(COLUMN_MIN, room / Math.cos(theta))) : COLUMN_MIN;
  const yBottom = -colH * Math.cos(theta) - R * Math.sin(theta);
  const scale = Math.min(widthScale, (h - padTop - padBottom) / (yTop - yBottom));
  const cx = w / 2 + (above ? 0 : fs * 1.2);
  const cy = padTop + yTop * scale + Math.max(0, (h - padTop - padBottom - (yTop - yBottom) * scale) / 2);
  const toScreen = (east: number, north: number, up: number): P2 => {
    const p = project(cam, east, north, up);
    return { x: cx + p.x * scale, y: cy - p.y * scale };
  };
  const zOf = (depth: number) => -(depth / o.axisDepth) * colH;
  const vec = (W: C) => ({ e: W.re / o.ring, n: W.im / o.ring });
  const ellipse = (up: number, r: number): P2[] => {
    const pts: P2[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * 2 * Math.PI;
      pts.push(toScreen(r * Math.cos(a), r * Math.sin(a), up));
    }
    return pts;
  };
  const path = (pts: P2[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  const shown = Math.min(o.bottom, o.axisDepth);
  const zLayer = zOf(shown);
  const zEnd = zOf(o.axisDepth);
  // Still water under the wind-stop layer, between its bottom H and the column's end.
  const stillBelow = o.labels.still !== null && shown < o.axisDepth;

  // The water: a light body from the surface to the column's end (dashed: the ocean goes on).
  const top = ellipse(0, R);
  const end = ellipse(zEnd, R);
  const layer = ellipse(zLayer, R);
  const xs = top.map((p) => p.x);
  const iL = xs.indexOf(Math.min(...xs));
  const iR = xs.indexOf(Math.max(...xs));
  const body = (a: P2[], b: P2[]) => {
    ctx.beginPath();
    ctx.moveTo(a[iL].x, a[iL].y);
    ctx.lineTo(b[iL].x, b[iL].y);
    ctx.lineTo(b[iR].x, b[iR].y);
    ctx.lineTo(a[iR].x, a[iR].y);
    ctx.closePath();
  };
  if (!above) {
    ctx.fillStyle = "#F3F8F8";
    path(end);
    ctx.fill();
    body(top, end);
    ctx.fill();
    if (stillBelow) {
      ctx.fillStyle = "rgba(147,170,179,0.20)";
      body(layer, end);
      ctx.fill();
      path(end);
      ctx.fill();
    }
    ctx.strokeStyle = "#C9DEE1";
    ctx.lineWidth = 1;
    ctx.setLineDash(o.labels.still !== null && !stillBelow ? [] : [4, 4]);
    path(end);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.moveTo(top[iL].x, top[iL].y);
    ctx.lineTo(end[iL].x, end[iL].y);
    ctx.moveTo(top[iR].x, top[iR].y);
    ctx.lineTo(end[iR].x, end[iR].y);
    ctx.stroke();
    if (o.labels.still !== null) {
      // The layer's bottom, where W = 0.
      ctx.strokeStyle = "#93AAB3";
      ctx.lineWidth = 1.2;
      path(layer);
      ctx.stroke();
    }
  }
  // The sea surface.
  ctx.fillStyle = "rgba(0,121,118,0.10)";
  path(top);
  ctx.fill();
  ctx.strokeStyle = "#9CC3C6";
  ctx.lineWidth = 1.2;
  path(top);
  ctx.stroke();

  // The axis with its depths.
  if (!above) {
    const a0 = toScreen(0, 0, 0);
    const a1 = toScreen(0, 0, zOf(o.axisDepth));
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(a0.x, a0.y);
    ctx.lineTo(a1.x, a1.y);
    ctx.stroke();
    const step = nice(o.axisDepth, 4);
    // A depth's number gives way to the Ekman depth's label when the two would touch.
    const dY = o.d != null && o.labels.d && o.d <= o.axisDepth ? toScreen(0, 0, zOf(o.d)).y : null;
    ctx.font = `${0.72 * fs}px ${FONT}`;
    const count = Math.floor(o.axisDepth / step + 1e-9);
    for (let i = 1; i <= count; i++) {
      const m = i * step;
      const p = toScreen(0, 0, zOf(m));
      ctx.beginPath();
      ctx.moveTo(p.x - fs * 0.3, p.y);
      ctx.lineTo(p.x + fs * 0.3, p.y);
      ctx.stroke();
      if (dY !== null && Math.abs(p.y - dY) < fs * 1.6) continue;
      ctx.fillStyle = INK.muted;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      ctx.fillText(o.labels.depthTick(-m), p.x - fs * 0.45, p.y);
    }
  }

  if (!o.at) {
    if (o.labels.empty) label(ctx, o.labels.empty, { x: w / 2, y: h / 2 }, fs, INK.muted, "center", "middle");
    return;
  }
  const at = o.at;

  // The ghost (dashed): its spiral and its surface arrow.
  if (o.ghost) {
    const g = o.ghost;
    const pts: P2[] = [];
    for (let i = 0; i <= 160; i++) {
      const depth = (i / 160) * shown;
      const v = vec(g(depth));
      pts.push(toScreen(v.e, v.n, zOf(depth)));
    }
    ctx.strokeStyle = INK.muted;
    ctx.lineWidth = 1.2;
    ctx.setLineDash([5, 4]);
    path(pts);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(toScreen(0, 0, 0).x, toScreen(0, 0, 0).y);
    ctx.lineTo(pts[0].x, pts[0].y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  // One arrow per depth, deepest first, fading with depth.
  for (let j = ARROWS; j >= 1; j--) {
    const depth = (j / ARROWS) * shown;
    const v = vec(at(depth));
    const a = toScreen(0, 0, zOf(depth));
    const b = toScreen(v.e, v.n, zOf(depth));
    ctx.globalAlpha = 0.3 + 0.7 * (1 - j / ARROWS);
    arrowHead(ctx, a, b, fs * 0.5, TEAL, 1.6);
  }
  ctx.globalAlpha = 1;

  // The tips: the Ekman spiral.
  const tips: P2[] = [];
  for (let i = 0; i <= 240; i++) {
    const depth = (i / 240) * shown;
    const v = vec(at(depth));
    tips.push(toScreen(v.e, v.n, zOf(depth)));
  }
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = 1.5;
  path(tips);
  ctx.stroke();

  // The depth looked at.
  if (o.probe != null && o.probe > 0 && o.probe <= o.axisDepth) {
    const z = zOf(o.probe);
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    path(ellipse(z, 0.35));
    ctx.stroke();
    ctx.setLineDash([]);
    const v = vec(at(o.probe));
    arrowHead(ctx, toScreen(0, 0, z), toScreen(v.e, v.n, z), fs * 0.6, NAVY, 2.4);
  }

  // The Ekman depth beside the axis, over the arrows.
  if (!above && o.d != null && o.labels.d && o.d <= o.axisDepth) {
    const p = toScreen(0, 0, zOf(o.d));
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(p.x - fs * 0.45, p.y);
    ctx.lineTo(p.x + fs * 0.45, p.y);
    ctx.stroke();
    label(ctx, o.labels.d, { x: p.x - fs * 0.45, y: p.y }, fs, NAVY, "right", "middle", 400);
  }

  // The surface: wind, surface current, total flow.
  const origin = toScreen(0, 0, 0);
  const W0 = vec(at(0));
  const surfaceTip = toScreen(W0.e, W0.n, 0);
  arrowHead(ctx, origin, surfaceTip, fs * 0.75, TEAL, 3);
  if (o.total && cAbs(o.total) > 0) {
    const m = cAbs(o.total);
    const t = toScreen((0.85 * o.total.re) / m, (0.85 * o.total.im) / m, 0);
    arrowHead(ctx, origin, t, fs * 0.75, RUST, 3);
    label(ctx, o.labels.total, { x: t.x, y: t.y + fs * 0.45 }, fs, RUST, "center", "top");
  }
  const windTip = toScreen(0, 1.05, 0);
  if (o.wind === "stopped") ctx.setLineDash([6, 4]);
  arrowHead(ctx, origin, windTip, fs * 0.8, NAVY, 3);
  ctx.setLineDash([]);
  label(ctx, o.labels.wind, { x: windTip.x - fs * 0.4, y: windTip.y }, fs, NAVY, "right", "bottom");
  if (cAbs(at(0)) / o.ring > 0.15) label(ctx, o.labels.surface, { x: surfaceTip.x + fs * 0.35, y: surfaceTip.y }, fs, TEAL, "left", "bottom");
  label(ctx, o.labels.north, toScreen(0, 1.25, 0), fs, INK.muted, "center", "middle", 400);
  label(ctx, o.labels.east, toScreen(1.22, 0, 0), fs, INK.muted, "center", "middle", 400);

  // What the ring means, and the still water under the layer.
  label(ctx, o.labels.ring, { x: w - fs * 0.4, y: h - fs * 0.4 }, fs, INK.muted, "right", "bottom", 400);
  if (o.labels.still && !above) {
    if (stillBelow) {
      // Inside the still water, halfway between the axis and the column's right side.
      const zMid = (zLayer + zEnd) / 2;
      const c = toScreen(0, 0, zMid);
      const xRight = Math.max(...ellipse(zMid, R).map((p) => p.x));
      label(ctx, o.labels.still, { x: (c.x + xRight) / 2, y: c.y }, fs, INK.muted, "center", "middle", 400);
    } else {
      const b = toScreen(0, 0, zEnd);
      label(ctx, o.labels.still, { x: b.x, y: b.y + R * Math.sin(theta) * scale + fs * 0.5 }, fs, INK.muted, "center", "top", 400);
    }
  }
}

/** A tick number with a true minus and no binary noise (−0.5, −2, −2.5). */
function fmtTick(v: number): string {
  return String(Number(v.toPrecision(6))).replace("-", "−");
}

export type ModesLabels = {
  stable: string;
  grows: string;
  re: string;
  im: string;
  minusF: string;
  lambda: (n: number) => string;
  tick: (m: number) => string;
};

/**
 * Slide 11's picture: the eigenvalues λ_n per hour on the line Im λ = −f, the stable half-plane teal,
 * the growing one rust, −k, −9k, −25k over the points and numbers per hour under the axis. The frame
 * is lib/ocean/ekman-lab `modesFrame` (Im fixed at ±0.7, Re in steps), so the sliders move the points.
 * λ₀ (the simulator's mode) is rust as on the slide.
 */
export function drawModes(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, o: { modes: readonly ModeRow[]; fh: number; kh: number; labels: ModesLabels }): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const { xMin, xMax, yMin, yMax } = modesFrame(o.modes);
  const left = fs * 1;
  const right = fs * 4.6;
  const top = fs * 1.6;
  const bottom = fs * 1.2;
  const pw = w - left - right;
  const ph = h - top - bottom;
  const X = (x: number) => left + ((x - xMin) / (xMax - xMin)) * pw;
  const Y = (y: number) => top + ((yMax - y) / (yMax - yMin)) * ph;
  const x0 = X(0);
  const y0 = Y(0);

  // The points lie on Im λ = −f: below the real axis in the north, above it in the south. Every
  // annotation goes where the points are not, as on slide 11 (which shows the north).
  const south = o.fh < 0;
  const away = south ? 1 : -1; // screen direction from the axis away from the points
  ctx.fillStyle = "#E8F3F3";
  ctx.fillRect(left, top, x0 - left, ph);
  ctx.fillStyle = "#F9EEEB";
  ctx.fillRect(x0, top, left + pw - x0, ph);
  const yNames = south ? top + ph - fs * 0.5 : top + fs * 0.5;
  label(ctx, o.labels.stable, { x: left + fs * 0.6, y: yNames }, fs, TEAL, "left", south ? "bottom" : "top", 400);
  label(ctx, o.labels.grows, { x: x0 + fs * 0.4, y: yNames }, fs, RUST, "left", south ? "bottom" : "top", 400);

  // Axes.
  ctx.strokeStyle = INK.muted;
  ctx.fillStyle = INK.muted;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(left, y0);
  ctx.lineTo(left + pw + fs * 0.8, y0);
  ctx.moveTo(x0, top + ph);
  ctx.lineTo(x0, top - fs * 0.6);
  ctx.stroke();
  for (const [ax, ay, dx, dy] of [
    [left + pw + fs * 0.8, y0, 1, 0],
    [x0, top - fs * 0.6, 0, -1],
  ] as const) {
    const s = fs * 0.5;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - dx * s - dy * s * 0.45, ay - dy * s + dx * s * 0.45);
    ctx.lineTo(ax - dx * s + dy * s * 0.45, ay - dy * s - dx * s * 0.45);
    ctx.closePath();
    ctx.fill();
  }
  label(ctx, o.labels.re, { x: left + pw + fs * 0.9, y: y0 + away * fs * 0.45 }, fs, INK.muted, "left", south ? "top" : "bottom", 400);
  label(ctx, o.labels.im, { x: x0 + fs * 0.45, y: top - fs * 0.6 }, fs, INK.muted, "left", "middle", 400);

  // Numbers per hour on the points' side of the real axis, −k, −9k, −25k on the other.
  ctx.font = `${0.72 * fs}px ${FONT}`;
  ctx.fillStyle = INK.muted;
  ctx.textAlign = "center";
  ctx.textBaseline = south ? "bottom" : "top";
  ctx.lineWidth = 1;
  ctx.strokeStyle = INK.muted;
  for (const v of chooseTicks({ min: xMin, max: 0 }, Math.max(2, Math.round(pw / (fs * 7))))) {
    if (v === 0) continue;
    const x = X(v);
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y0 - away * fs * 0.25);
    ctx.stroke();
    ctx.fillText(fmtTick(v), x, y0 - away * fs * 0.35);
  }
  for (const m of o.modes) {
    const x = X(m.lambda.re);
    ctx.beginPath();
    ctx.moveTo(x, y0 - fs * 0.3);
    ctx.lineTo(x, y0 + fs * 0.3);
    ctx.stroke();
    const mult = (2 * m.n + 1) * (2 * m.n + 1);
    label(ctx, o.labels.tick(mult), { x, y: y0 + away * fs * 0.45 }, fs, INK.muted, "center", south ? "top" : "bottom", 400);
  }

  // The line Im λ = −f (on the real axis at the equator), named at its right end: between the line
  // and the axis when there is room, else beyond the line.
  const yf = Y(-o.fh);
  if (o.fh !== 0) {
    ctx.strokeStyle = INK.muted;
    ctx.lineWidth = 1;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(left, yf);
    ctx.lineTo(left + pw, yf);
    ctx.stroke();
    ctx.setLineDash([]);
    const between = Math.abs(yf - y0) > fs * 1.6;
    const up = between ? !south : south; // the label above the line?
    label(ctx, o.labels.minusF, { x: left + pw - fs * 0.3, y: yf + (up ? -fs * 0.3 : fs * 0.3) }, fs, INK.muted, "right", up ? "bottom" : "top", 400);
  }

  // The eigenvalues, each named beyond its point, clear of the axis's numbers.
  for (const m of o.modes) {
    const x = X(m.lambda.re);
    const y = Y(m.lambda.im);
    const color = m.n === 0 ? RUST : TEAL;
    ctx.beginPath();
    ctx.arc(x, y, fs * (m.n === 0 ? 0.55 : 0.45), 0, 2 * Math.PI);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "#ffffff";
    ctx.stroke();
    const yl = south ? Math.min(y - fs * 0.75, y0 - fs * 1.5) : Math.max(y + fs * 0.75, y0 + fs * 1.5);
    label(ctx, o.labels.lambda(m.n), { x, y: yl }, fs * 1.1, color, "center", south ? "bottom" : "top", 400);
  }
}
