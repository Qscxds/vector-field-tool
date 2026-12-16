/**
 * Round 17 (AF), redrawn in rounds 18 (AG) and 19 (AH): the Ekman views' pictures on a canvas, in the
 * style of the final slides (slide 7's column, slide 11's eigenvalues): white ground, the sea surface light
 * teal, the wind navy, the currents teal, the total flow rust. Browser only; every number comes from
 * lib/ocean/ekman-lab, the body's scale and place and the rings on the sea from lib/ocean/column.
 *
 * The column is a rigid body, 200 m deep, whose size no slider and no camera changes. The currents are read
 * on the numbered rings: the dark disc in the middle is always 5 cm/s, and for a faster current the rings
 * draw in and new ones are added outside, so no current leaves the sea. The wind and the total flow are not
 * speeds of the water: they reach a little past the rim whatever their size, with an open head, and only
 * show a direction. What turns, zooms or slides moves without a jump: the names go round with their
 * arrows, the axis fades as it is looked at end-on.
 */
import {
  COLUMN_DEPTH,
  COLUMN_HEIGHT,
  columnFrame,
  depthStep,
  place,
  ramp,
  sharedLine,
  speedRings,
  spiralArrows,
  tipName,
  type Camera,
  type Point,
} from "@/lib/ocean/column";
import { modesFrame, type ModeRow } from "@/lib/ocean/ekman-lab";
import { chooseTicks } from "@/lib/render/ticks";
import type { C } from "@/lib/ocean/physics";
import { INK, TONE_COLOR } from "./charts";

const FONT = 'Arial, "Helvetica Neue", Helvetica, "PingFang SC", "Microsoft YaHei", sans-serif';
const TEAL = TONE_COLOR.teal;
const RUST = TONE_COLOR.rust;
const NAVY = INK.navy;
/** Arrows drawn down a layer, and down the column where no Ekman depth sets them. */
const ARROWS = 14;
/** The length of the wind's and the total flow's arrows, disc radii. */
const POINTER = 1.1;
/** The sea: its dark disc (5 cm/s) and the rest, the disc's edge, the other rings, the rim. */
const SEA = { disc: "#D0E6E6", open: "#EDF6F6", edge: "#4F9196", ring: "#7FB0B4", rim: "#A9CBCE" };
/** How far the tilted sea's rim drops, disc radii per cm per 100 km: far too steep, to be seen at all. */
const TILT_DROP = 0.06;

export type ColumnLabels = {
  wind: string;
  surface: string;
  total: string;
  north: string;
  east: string;
  /** The unit of the rings' numbers, written once beside the rim. */
  unit: string;
  /** Written below the wind-stop layer (still water, or the sea floor); null where there is no layer. */
  below: string | null;
  depthTick: (metres: number) => string;
  /** Centred in the picture when there is no current to draw (f = 0). */
  empty: string | null;
};

/** Words on the picture: the centre and the size of their box, px. */
type Box = { x: number; y: number; w: number; h: number };
type Name = Box & { text: string; alpha: number };

/** The Ekman depth as the spiral's picture marks it. */
export type EkmanDepthMark = {
  /** m. */
  depth: number;
  /** "d = 52 m", on the depth ruler. */
  name: string;
  /** "37% remains", at the arrow that deep. */
  left: string;
  /** "d = 274 m, deeper than shown", at the foot of the column. */
  beyond: string;
};

export type ColumnOptions = {
  camera: Camera;
  /** What the rim of the sea stands for, m/s (lib/ocean/column `rimSpeed`). */
  rim: number;
  /** The current at a depth (m, ≥ 0), m/s; null draws a sea without current or rings. */
  at: ((depth: number) => C) | null;
  /** The current is drawn down to here (m): the wind-stop layer's bottom H, where it vanishes. */
  bottom: number;
  /** What is below the layer is solid ground, not still water: a tilted sea would push water there too. */
  floor?: boolean;
  /** A dashed curve and surface arrow at the same scale: the slides' case, or the current at the stop. */
  dashed?: ((depth: number) => C) | null;
  /** A dotted curve and surface arrow: the current that gravity keeps going on a tilted sea. */
  dotted?: ((depth: number) => C) | null;
  /** The sea's fall toward the north, cm per 100 km. */
  tilt?: number;
  /** A depth to highlight, m. */
  probe?: number | null;
  /** The Ekman depth, where it describes the current that is drawn: it also sets the arrows' depths. */
  d?: EkmanDepthMark | null;
  /** The wind's speed, m/s, and whether it still blows (a stopped wind is dashed). */
  wind: { speed: number; blows: boolean };
  /** The total flow, m²/s, or null. */
  total?: C | null;
  /** 1 where the currents turn right of the wind (the north), −1 where they turn left. */
  turn: 1 | -1;
  labels: ColumnLabels;
};

/** An arrow; with an `open` head it shows a direction only, not a speed on the rings. */
function arrow(ctx: CanvasRenderingContext2D, a: Point, b: Point, head: number, color: string, width: number, { dash = [], open = false }: { dash?: number[]; open?: boolean } = {}): void {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  if (len < 1.5) return;
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const hd = Math.min(head, len * 0.45);
  const shaft = open ? hd : hd * 0.7;
  ctx.strokeStyle = color;
  ctx.fillStyle = open ? "#ffffff" : color;
  ctx.lineWidth = width;
  ctx.setLineDash(dash);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x - ux * shaft, b.y - uy * shaft);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(b.x, b.y);
  ctx.lineTo(b.x - ux * hd - uy * hd * 0.42, b.y - uy * hd + ux * hd * 0.42);
  ctx.lineTo(b.x - ux * hd + uy * hd * 0.42, b.y - uy * hd - ux * hd * 0.42);
  ctx.closePath();
  ctx.fill();
  if (open) {
    ctx.lineWidth = head * 0.14;
    ctx.lineJoin = "round";
    ctx.stroke();
  }
}

function label(ctx: CanvasRenderingContext2D, text: string, p: Point, fs: number, color: string, align: CanvasTextAlign, baseline: CanvasTextBaseline, weight = 700): void {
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

/** The water column: surface disc, depth ruler, an arrow per depth, the spiral of their tips. */
export function drawColumn(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, o: ColumnOptions): void {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, w, h);
  const cam = o.camera;
  const frame = columnFrame(w, h, cam, { x: fs * 1.2, top: fs * 1.5, bottom: fs * 0.6 });
  const at3 = (east: number, north: number, up: number): Point => place(frame, cam, east, north, up);
  const zOf = (depth: number) => -(depth / COLUMN_DEPTH) * COLUMN_HEIGHT;
  const cosPitch = Math.cos((cam.pitch * Math.PI) / 180);
  const sinPitch = Math.sin((cam.pitch * Math.PI) / 180);
  // The ruler and the axis shrink to a point seen from above: they fade out on the way there.
  const upright = ramp(cosPitch, 0.08, 0.33);
  const tipAt = (W: C, depth: number): Point => at3(W.re / o.rim, W.im / o.rim, zOf(depth));
  const ring = (up: number, r: number, drop = 0): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * 2 * Math.PI;
      pts.push(at3(r * Math.cos(a), r * Math.sin(a), up - drop * r * Math.sin(a)));
    }
    return pts;
  };
  const path = (pts: readonly Point[]) => {
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  };
  const line = (a: Point, b: Point) => {
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  };
  const layer = o.labels.below !== null;
  const shown = Math.min(o.bottom, COLUMN_DEPTH);
  const restBelow = layer && shown < COLUMN_DEPTH;
  // The body's outline: the sides stand one radius left and right of the axis for every camera.
  const xL = frame.cx - frame.scale;
  const xR = frame.cx + frame.scale;
  const yAt = (up: number) => frame.cy - up * cosPitch * frame.scale;
  const zEnd = zOf(COLUMN_DEPTH);
  const water = (from: number, to: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(xL, yAt(from), xR - xL, yAt(to) - yAt(from));
    path(ring(to, 1));
    ctx.fill();
  };

  // The water: a light body from the surface to 200 m (dashed below: the ocean goes on). Down to the Ekman
  // depth, where most of the current is, it is darker.
  const at = o.at;
  const d = at && o.d ? o.d : null;
  water(0, zEnd, d ? "#F6FAFA" : "#F3F8F8");
  if (d) water(0, zOf(Math.min(d.depth, COLUMN_DEPTH)), "#E3F0F0");
  if (restBelow) water(zOf(shown), zEnd, o.floor ? "#EBE6DC" : "#E4ECEE");
  ctx.strokeStyle = "#C9DEE1";
  ctx.lineWidth = 1;
  ctx.setLineDash(layer && !restBelow ? [] : [4, 4]);
  path(ring(zEnd, 1));
  ctx.stroke();
  ctx.setLineDash([]);
  line({ x: xL, y: yAt(0) }, { x: xL, y: yAt(zEnd) });
  line({ x: xR, y: yAt(0) }, { x: xR, y: yAt(zEnd) });
  if (layer) {
    // The layer's bottom, where the current vanishes.
    ctx.strokeStyle = "#93AAB3";
    ctx.lineWidth = 1.2;
    path(ring(zOf(shown), 1));
    ctx.stroke();
  }
  if (d && d.depth < COLUMN_DEPTH && upright > 0) {
    ctx.globalAlpha = upright;
    ctx.strokeStyle = TEAL;
    ctx.lineWidth = fs * 0.1;
    path(ring(zOf(d.depth), 1));
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // The sea surface: the level disc that carries the scale, and the sea itself when it is tilted. The rim's
  // own line comes in once the dark disc's edge has moved away from it.
  const tilt = o.tilt ?? 0;
  const radius = frame.scale / fs;
  const rings = at ? speedRings(o.rim, radius) : [];
  const circle = (r: number, color: string, width: number, alpha: number) => {
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    path(ring(0, r));
    ctx.stroke();
    ctx.globalAlpha = 1;
  };
  ctx.fillStyle = SEA.open;
  path(ring(0, 1));
  ctx.fill();
  if (rings.length > 0) {
    ctx.fillStyle = SEA.disc;
    path(ring(0, rings[0].r));
    ctx.fill();
  }
  circle(1, SEA.rim, fs * 0.085, rings.length > 0 ? ramp((1 - rings[0].r) * radius, 0.1, 0.5) : 1);
  for (const r of rings.slice(1)) circle(r.r, SEA.ring, fs * 0.075, r.alpha);
  if (rings.length > 0) circle(rings[0].r, SEA.edge, fs * 0.12, 1);
  if (tilt > 0) {
    path(ring(0, 1, tilt * TILT_DROP));
    ctx.fillStyle = "rgba(0,121,118,0.16)";
    ctx.fill();
    ctx.strokeStyle = TEAL;
    ctx.stroke();
  }
  const origin = at3(0, 0, 0);
  const tips = (f: (depth: number) => C, n: number): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i <= n; i++) {
      const depth = (i / n) * shown;
      pts.push(tipAt(f(depth), depth));
    }
    return pts;
  };
  const compare = (f: (depth: number) => C, dash: number[], color: string, width: number) => {
    const pts = tips(f, 160);
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    path(pts);
    ctx.stroke();
    line(origin, pts[0]);
    ctx.setLineDash([]);
  };
  // The case to compare with, behind everything that is written on the picture.
  if (at && o.dashed) compare(o.dashed, [5, 4], INK.muted, 1.2);

  const names = fs * 0.92;
  const widthOf = (text: string, weight: number, size: number) => {
    ctx.font = `${weight} ${0.85 * size}px ${FONT}`;
    return ctx.measureText(text).width;
  };
  // The surface arrows and where their names go: beyond the tips. Seen from the side the arrows lie on one
  // line: the wind's name rises above it and the total flow's sinks below it. The wind's arrow is the longest;
  // a current that runs along it, whatever the camera does, has its own name beside its arrow instead.
  const W0 = at ? at(0) : null;
  const windTip = at3(0, POINTER, 0);
  const flow = at && o.total ? Math.hypot(o.total.re, o.total.im) : 0;
  const totalTip = o.total && flow > 0 ? at3((o.total.re / flow) * POINTER, (o.total.im / flow) * POINTER, 0) : null;
  // A current that has not begun to move yet will start downwind.
  const still = W0 !== null && W0.re === 0 && W0.im === 0;
  const surfaceTip = !W0 || still ? at3(0, 1e-4, 0) : tipAt(W0, 0);
  const edgeOn = 1 - ramp(sinPitch, 0, 0.3);
  const shared = W0 && !totalTip ? sharedLine((Math.atan2(W0.re, W0.im) * 180) / Math.PI) : 0;
  const nameOf = (text: string, tip: Point, side: 1 | -1, beside: number, dy: number, from = origin, size = fs): Name => {
    const box = { w: widthOf(text, 700, size) + 6, h: size * 1.05 };
    const p = tipName(from, tip, { w, h }, box, fs * 0.35, side, beside);
    return { text, x: p.x, y: p.y + dy, w: box.w, h: box.h, alpha: 1 };
  };
  const windName = nameOf(o.labels.wind, windTip, o.turn === 1 ? -1 : 1, 0, -edgeOn * fs * 1.15);
  const totalName = totalTip ? nameOf(o.labels.total, totalTip, o.turn, 0, edgeOn * fs * 1.15) : null;
  const surfaceName = W0 ? nameOf(o.labels.surface, surfaceTip, o.turn, shared, 0) : null;
  // Exactly from the side the order top to bottom is wind, surface, total: names that would still touch move
  // apart. At the few other angles where two names meet, the wind's and the total flow's fade.
  const over = (upper: Name | null, lower: Name | null, moved: Name | null) => {
    if (!upper || !lower || !moved) return;
    const meet = ramp(((upper.w + lower.w) / 2 - Math.abs(upper.x - lower.x)) / fs, -0.4, 0);
    const short = Math.max(0, upper.y + (upper.h + lower.h) / 2 - lower.y) * meet * edgeOn;
    moved.y += moved === upper ? -short : short;
  };
  over(windName, surfaceName, windName);
  over(surfaceName, totalName, totalName);
  over(windName, totalName, totalName);
  // The space between two boxes, em; negative where they overlap. A name's own box is a little larger than it.
  const space = (n: Box, m: Box): number => Math.max(Math.abs(n.x - m.x) - (n.w + m.w) / 2, Math.abs(n.y - m.y) - (n.h + m.h) / 2) / fs;
  const apart = (n: Name, m: Name | null): number => (m ? ramp(space(n, m), -0.5, -0.15) : 1);
  windName.alpha = apart(windName, surfaceName);
  if (totalName) totalName.alpha = Math.min(apart(totalName, surfaceName), 1 - windName.alpha * (1 - apart(totalName, windName)));

  // Whatever else is written gives way to what is more important: to these names first, then each mark to the
  // ones placed before it. `clear` is how visible a mark may be there, 0 where the two touch.
  const taken: (Box & { alpha: number })[] = [windName, totalName, surfaceName].filter((n) => n !== null);
  const clear = (mark: Box): number => taken.reduce((least, n) => Math.min(least, 1 - n.alpha * (1 - ramp(space(mark, n), -0.25, 0.05))), 1);

  // The rings' numbers stand on the radius that points away from the total flow, left in the north and right
  // in the south, with the unit once outside the rim (at the picture's edge when the rim is beyond it).
  if (rings.length > 0) {
    const out = -o.turn;
    const room = (out < 0 ? origin.x : w - origin.x) - 3;
    const unitWidth = widthOf(o.labels.unit, 400, names);
    const unit = Math.min(frame.scale + fs * 0.85, room - unitWidth);
    ctx.strokeStyle = INK.muted;
    ctx.lineWidth = fs * 0.07;
    line(origin, { x: origin.x + out * frame.scale, y: origin.y });
    const yNumber = origin.y - fs * 0.25;
    const numbers: typeof taken = [];
    for (const r of rings) {
      const x = r.r * frame.scale;
      const disc = r.speed === rings[0].speed;
      const weight = disc ? 700 : 400;
      const text = String(r.speed);
      const size = fs * 1.1;
      const width = widthOf(text, weight, size);
      ctx.globalAlpha = r.alpha;
      ctx.strokeStyle = disc ? SEA.edge : INK.muted;
      ctx.lineWidth = fs * (disc ? 0.12 : 0.07);
      line({ x: origin.x + out * x, y: origin.y - fs * 0.26 }, { x: origin.x + out * x, y: origin.y + fs * 0.26 });
      // A number outside the picture, or under the unit at its edge, goes.
      const box = { x: origin.x + out * x, y: yNumber - size * 0.43, w: width, h: size * 0.85 };
      const alpha = r.number * ramp((unit - x - width / 2) / fs, 0.05, 0.3) * clear(box);
      if (alpha <= 0) continue;
      ctx.globalAlpha = alpha;
      label(ctx, text, { x: box.x, y: yNumber }, size, disc ? NAVY : INK.muted, "center", "bottom", weight);
      numbers.push({ ...box, alpha });
    }
    taken.push(...numbers);
    ctx.globalAlpha = clear({ x: origin.x + out * (unit + unitWidth / 2), y: yNumber - names * 0.43, w: unitWidth, h: names * 0.85 });
    label(ctx, o.labels.unit, { x: origin.x + out * unit, y: yNumber }, names, INK.muted, out < 0 ? "right" : "left", "bottom", 400);
    ctx.globalAlpha = 1;
  }

  // The Ekman depth's name on the ruler (where `label` writes it: slid in from the picture's edge); the words at
  // that depth's arrow, under the surface's own; and the sentence where there is no current, in the middle of
  // the column, or from above, where that is the surface centre, below it.
  const xRuler = Math.max(xL, fs * 4);
  const deep = d && d.depth <= COLUMN_DEPTH ? { from: at3(0, 0, zOf(d.depth)), tip: tipAt(at!(d.depth), d.depth) } : null;
  const nameWidth = d ? widthOf(d.name, 700, fs) : 0;
  const dName: Name | null = d && deep ? { text: d.name, x: Math.max(xRuler - fs * 0.55 - nameWidth / 2, 3 + nameWidth / 2), y: deep.from.y, w: nameWidth, h: fs * 0.85, alpha: 1 } : null;
  if (dName) {
    dName.alpha = upright * clear(dName);
    taken.push(dName);
  }
  const left = d && deep ? nameOf(d.left, deep.tip, o.turn, 0, 0, deep.from, names) : null;
  if (left && deep) {
    left.alpha = upright * ramp((deep.from.y - origin.y) / fs, 1.5, 2.5) * clear(left);
    taken.push(left);
  }
  const empty: Name | null = !at && o.labels.empty ? { text: o.labels.empty, x: w / 2, y: yAt(zEnd / 2) + fs * 1.5 * (1 - upright), w: widthOf(o.labels.empty, 700, fs), h: fs, alpha: 1 } : null;
  if (empty) taken.push(empty);

  // North and east, inside the rim and off their axes, where the wind and the total flow run. A disc too
  // small for them, or so nearly edge-on that the arrows would strike them through, goes without.
  const open = ramp((frame.scale * sinPitch) / fs, 1.2, 2.2) * ramp(radius, 4, 5);
  const marks = () => {
    for (const [text, p] of [[o.labels.north, at3(-0.27, 0.85, 0)], [o.labels.east, at3(0.85, -0.27, 0)]] as const) {
      ctx.globalAlpha = open * clear({ ...p, w: widthOf(text, 400, names), h: names * 0.85 });
      label(ctx, text, p, names, INK.muted, "center", "middle", 400);
    }
    ctx.globalAlpha = 1;
  };

  // The axis, and the depths along the column's left side (inside the picture when zoomed in).
  ctx.globalAlpha = upright;
  if (upright > 0) {
    ctx.strokeStyle = INK.axis;
    ctx.lineWidth = 1.2;
    line(origin, at3(0, 0, zEnd));
    const step = depthStep((COLUMN_HEIGHT / COLUMN_DEPTH) * frame.scale, fs * 1.9);
    for (let m = step; m <= COLUMN_DEPTH; m += step) {
      const y = yAt(zOf(m));
      // Set for every mark: the number's white halo leaves its own stroke behind.
      ctx.strokeStyle = INK.muted;
      ctx.lineWidth = 1;
      line({ x: xRuler - fs * 0.35, y }, { x: xRuler, y });
      // A depth's number gives way to the Ekman depth's when the two would touch.
      if (dName && Math.abs(y - dName.y) < fs * 1.05) continue;
      const text = o.labels.depthTick(-m);
      const width = widthOf(text, 400, names);
      ctx.globalAlpha = upright * clear({ x: xRuler - fs * 0.55 - width / 2, y, w: width, h: names * 0.85 });
      label(ctx, text, { x: xRuler - fs * 0.55, y }, names, INK.muted, "right", "middle", 400);
      ctx.globalAlpha = upright;
    }
    if (dName) {
      const y = dName.y;
      ctx.strokeStyle = NAVY;
      ctx.lineWidth = 1.2;
      line({ x: xRuler - fs * 0.45, y }, { x: xRuler + fs * 0.45, y });
      ctx.setLineDash([2, 5]);
      line({ x: xRuler + fs * 0.45, y }, { x: frame.cx, y });
      ctx.setLineDash([]);
      ctx.globalAlpha = dName.alpha;
      label(ctx, dName.text, dName, fs, NAVY, "center", "middle");
      ctx.globalAlpha = upright;
    } else if (d) {
      // Inside the near edge of the column's foot; under it when the column is seen from the side.
      label(ctx, d.beyond, { x: frame.cx, y: yAt(zEnd) + Math.max(sinPitch * frame.scale - fs * 0.9, fs * 0.9) }, fs, NAVY, "center", "middle");
    }
    if (restBelow && o.labels.below) {
      // On the near side of the column, halfway between the layer's bottom and 200 m: half a radius to
      // the right the near edge of a ring is √(1 − 1/4) of a radius in front of the axis.
      const front = Math.sqrt(0.75) * sinPitch * frame.scale;
      const p = { x: frame.cx + frame.scale / 2, y: yAt((zOf(shown) + zEnd) / 2) + front };
      ctx.globalAlpha = upright * clear({ ...p, w: widthOf(o.labels.below, 400, fs), h: fs * 0.85 });
      label(ctx, o.labels.below, p, fs, INK.muted, "center", "middle", 400);
    }
  }
  ctx.globalAlpha = 1;

  const write = (n: Name | null, color: string, size = fs) => {
    if (!n || n.alpha <= 0) return;
    ctx.globalAlpha = n.alpha;
    label(ctx, n.text, n, size, color, "center", "middle");
    ctx.globalAlpha = 1;
  };
  // The wind's line grows with its speed, the only thing about it that is not a direction.
  const windWidth = fs * (0.09 + 0.011 * o.wind.speed);
  const drawWind = () => arrow(ctx, origin, windTip, fs * 0.8 + windWidth, NAVY, windWidth, { open: true, dash: o.wind.blows ? [] : [fs * 0.42, fs * 0.28] });

  if (!at) {
    marks();
    drawWind();
    write(windName, NAVY);
    write(empty, INK.muted);
    return;
  }

  // One arrow per depth, deepest first, fading with depth.
  const arrows = d ? spiralArrows(d.depth, shown) : Array.from({ length: ARROWS }, (_, j) => ({ depth: ((j + 1) / ARROWS) * shown, alpha: 1 - (0.7 * (j + 1)) / ARROWS }));
  for (const { depth, alpha } of arrows.reverse()) {
    ctx.globalAlpha = alpha;
    arrow(ctx, at3(0, 0, zOf(depth)), tipAt(at(depth), depth), fs * 0.5, TEAL, fs * 0.11);
  }
  ctx.globalAlpha = 1;

  // The tips: the Ekman spiral.
  ctx.strokeStyle = TEAL;
  ctx.lineWidth = fs * 0.105;
  path(tips(at, 240));
  ctx.stroke();
  if (o.dotted) {
    ctx.lineCap = "round";
    compare(o.dotted, [0.1, 5], RUST, 2.4);
    ctx.lineCap = "butt";
  }

  // Over the deeper arrows, which would strike the letters through.
  marks();

  // The current at the Ekman depth: 37% of the surface's, one radian further round.
  if (deep && upright > 0) {
    ctx.globalAlpha = upright;
    arrow(ctx, deep.from, deep.tip, fs * 0.65, TEAL, fs * 0.19);
    ctx.globalAlpha = 1;
    write(left, TEAL, names);
  }

  // The depth looked at.
  if (o.probe != null && o.probe > 0 && o.probe <= COLUMN_DEPTH) {
    const z = zOf(o.probe);
    ctx.strokeStyle = NAVY;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    path(ring(z, 0.35));
    ctx.stroke();
    ctx.setLineDash([]);
    arrow(ctx, at3(0, 0, z), tipAt(at(o.probe), o.probe), fs * 0.65, NAVY, fs * 0.17);
  }

  // The surface: wind, surface current, total flow, each with its number.
  if (totalTip) arrow(ctx, origin, totalTip, fs * 0.9, RUST, fs * 0.16, { open: true });
  // The longer one first: where both run along one line the shorter one stays in sight.
  const length = (tip: Point) => Math.hypot(tip.x - origin.x, tip.y - origin.y);
  const drawSurface = () => arrow(ctx, origin, surfaceTip, fs * 0.8, TEAL, fs * 0.22);
  for (const draw of length(windTip) >= length(surfaceTip) ? [drawWind, drawSurface] : [drawSurface, drawWind]) draw();
  // A current too slow for an arrow is a dot.
  ctx.globalAlpha = 1 - ramp(length(surfaceTip) / fs, 0.4, 0.9);
  ctx.fillStyle = TEAL;
  ctx.beginPath();
  ctx.arc(origin.x, origin.y, fs * 0.22, 0, 2 * Math.PI);
  ctx.fill();
  ctx.globalAlpha = 1;
  write(windName, NAVY);
  write(totalName, RUST);
  write(surfaceName, TEAL);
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
 * is lib/ocean/ekman-lab `modesFrame` (Im ±0.7 for every f of the Earth, Re in steps), so the sliders move
 * the points.
 * λ₀ (the simulator's mode) is rust as on the slide.
 */
export function drawModes(ctx: CanvasRenderingContext2D, w: number, h: number, fs: number, o: { modes: readonly ModeRow[]; fh: number; labels: ModesLabels }): void {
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
