/**
 * Round 18 (AG): the 3D water column of the Ekman views, as geometry. It is one rigid body: the sea
 * surface is a disc, the column under it is always 200 m deep, and neither a slider nor turning the
 * picture changes their size on the screen; only the zoom, which the person uses, does.
 *
 * Round 19 (AH): a current faster than 5 cm/s used to run off the disc. The sea now shows as much speed as
 * the settings need: a dark disc in its middle is always 5 cm/s, and when a current is faster the numbered
 * rings (one every 5 cm/s) draw in together and new ones enter at the rim, so that the fastest current
 * just reaches it (`rimSpeed`, `speedRings`). Currents stay proportional to each other and to the rings.
 *
 * Why the rings slide instead of the rim stepping through 5, 10, 20, 50: with steps a faster current is
 * often drawn SHORTER (at a wind of 9 m/s an arrow of 91% of the disc, at 10 m/s one of 56%), in 31% of
 * all pairs of wind settings. Sliding, the fastest current of the settings is never drawn shorter when it
 * gets faster. (On a tilted sea the rim is the sum of the wind's and the tilt's fastest, a bound the current
 * may stay well under, so there a faster one can be drawn shorter.)
 *
 * Model units: the disc's radius is 1, x east, y north, z up, the surface centre at the origin. The
 * camera is orthographic. Pure: components/ocean/draw3d only draws.
 */

// ---------------------------------------------------------------------------------------------
// The scale.

/** The dark disc in the middle of the sea: always 5 cm/s (the slides' surface current is 3.6). */
export const DISC_SPEED = 0.05;

/**
 * What the rim of the sea stands for, m/s: 5 cm/s, or the fastest current of the settings (`strongest`)
 * when that is faster. It depends on the settings only, never on the clock or the camera, and a slow
 * current is never enlarged: it looks slow.
 */
export function rimSpeed(strongest: number): number {
  return Number.isFinite(strongest) ? Math.max(DISC_SPEED, strongest) : DISC_SPEED;
}

/** 0 up to `from`, 1 from `to` on, straight in between: how the marks fade in and out. */
export function ramp(v: number, from: number, to: number): number {
  return Math.min(1, Math.max(0, (v - from) / (to - from)));
}

export type Ring = {
  /** cm/s. */
  speed: number;
  /** Its radius, in radii of the sea. */
  r: number;
  /** How strongly the ring shows, 0 to 1. */
  alpha: number;
  /** How strongly its number shows, 0 to 1. */
  number: number;
};

/**
 * The spacings of the rings in tenths of a cm/s: 0.1, 0.5, 1, 5, 10, 50, 100, 500, 1000, 2000 cm/s. Each is
 * a multiple of the one before, so a ring of a wider spacing is also one of every narrower spacing: none
 * ever moves off its number when a spacing comes or goes. (After 1000 comes 2000, not 5000: four digits
 * need more room. The sliders' fastest current is 5962 cm/s, next to the equator and almost without rotation.)
 */
const RING_STEPS: readonly number[] = [1, 5, 10, 50, 100, 500, 1000, 5000, 10000, 20000];
const DISC_TENTHS = 50;
/** The width of one digit of a ring's number, em. */
const DIGIT = 0.53;

/**
 * The rings on the sea when its rim is `rim` (m/s) and its radius `radiusEm` em on the screen, the dark
 * disc's edge (5 cm/s) first among them. Rings 2.1 em apart show fully and fade out until they are 1.4 em
 * apart, where the next spacing is left: every 5 cm/s, then every 10, 50, 100. Spacings under 5 cm/s are
 * for a closer look with the zoom and need twice the room. A ring enters at the rim and reaches its full
 * strength in the outer tenth; a number goes earlier than its ring where it would touch its neighbour.
 */
export function speedRings(rim: number, radiusEm: number): Ring[] {
  const perEm = (rim * 1000) / radiusEm;
  const apart = (step: number) => step / perEm;
  const shown = RING_STEPS.map((step) => (step < DISC_TENTHS ? ramp(apart(step), 2.8, 4.2) : ramp(apart(step), 1.4, 2.1)));
  // The dark disc's edge is always there; its number stays until the next one, 10, or the centre is near.
  const rings: Ring[] = [{ speed: DISC_TENTHS / 10, r: Math.min(1, DISC_TENTHS / (rim * 1000)), alpha: 1, number: ramp(apart(DISC_TENTHS), 0.95, 1.25) }];
  const finest = shown.findIndex((a) => a > 0);
  if (finest < 0) return rings;
  for (let i = 1; ; i++) {
    const v = i * RING_STEPS[finest];
    const r = v / (rim * 1000);
    if (!(r < 1)) break;
    if (v === DISC_TENTHS) continue;
    let k = finest;
    while (k + 1 < RING_STEPS.length && v % RING_STEPS[k + 1] === 0) k++;
    const alpha = shown[k] * ramp(1 - r, 0, 0.1);
    if (alpha <= 0) continue;
    const room = RING_STEPS[k] < DISC_TENTHS ? 1 : ramp(apart(RING_STEPS[k]) - String(v / 10).length * DIGIT, 0.25, 0.6);
    rings.push({ speed: v / 10, r, alpha, number: alpha * room });
  }
  return rings;
}

export type DepthArrow = {
  /** m, ≥ 0. */
  depth: number;
  /** How strongly it shows, 0 to 1. */
  alpha: number;
};

/**
 * The depths of the spiral's arrows: every fifth of the Ekman depth d, down to 3d (there 5% of the speed
 * is left) or to `bottom`. So five arrows are always one d, and they spread out as d grows. Where d is
 * long their halves come in between (full from 10.4 m apart, gone at 8 m), where it is short every
 * second one goes (full from 5 m apart, gone at 3 m). The deeper the fainter.
 */
export function spiralArrows(d: number, bottom: number): DepthArrow[] {
  if (!(d > 0) || !Number.isFinite(d)) return [];
  const shown = (level: number) => {
    const apart = d / 5 / Math.pow(2, level);
    return level <= 0 ? ramp(apart, 3, 5) : ramp(apart, 8, 10.4);
  };
  let finest = -8;
  while (shown(finest + 1) > 0) finest++;
  const apart = d / 5 / Math.pow(2, finest);
  const arrows: DepthArrow[] = [];
  const n = Math.floor(Math.min(3 * d, bottom) / apart + 1e-9);
  for (let i = 1; i <= n; i++) {
    // An odd multiple belongs to the finest level, 2 · odd to the one above it, and so on.
    let level = finest;
    for (let m = i; m % 2 === 0; m /= 2) level--;
    const alpha = shown(level) * Math.max(0.35, 1 - (i * apart) / (3.6 * d));
    if (alpha > 0) arrows.push({ depth: i * apart, alpha });
  }
  return arrows;
}

/**
 * The column shows the top 200 m of the ocean, whatever the sliders say (slide 8's deepest row,
 * πd = 165 m, fits). A column fitted to the current would hide what the sliders do: the spiral's
 * shape depends on z/d only, so a column of a few d looks the same for every A and latitude.
 */
export const COLUMN_DEPTH = 200;
/** Those 200 m in disc radii. Depth and speed have different units, so this ratio is only for the eye. */
export const COLUMN_HEIGHT = 1.6;

// ---------------------------------------------------------------------------------------------
// The camera: degrees; yaw turns the column about the vertical, pitch is the height of the eye.

export type Camera = { yaw: number; pitch: number; zoom: number };
export const CAMERA_3D: Camera = { yaw: -32, pitch: 22, zoom: 1 };
export const CAMERA_ABOVE: Camera = { yaw: 0, pitch: 90, zoom: 1 };
export const ZOOM_MIN = 0.1;
export const ZOOM_MAX = 8;
/** One press of − or +, and one notch of a mouse wheel. */
export const ZOOM_STEP = 1.25;
/** Degrees the column turns per pixel dragged. */
export const DEG_PER_PX = 0.4;

/**
 * A drag of (dx, dy) pixels takes hold of the near side of the column: it follows the pointer, to the
 * right with a drag to the right and down with a drag down.
 */
export function orbitBy(cam: Camera, dx: number, dy: number): Camera {
  const yaw = ((((cam.yaw + dx * DEG_PER_PX + 180) % 360) + 360) % 360) - 180;
  const pitch = Math.min(90, Math.max(0, cam.pitch + dy * DEG_PER_PX));
  return { ...cam, yaw, pitch };
}

export function zoomBy(cam: Camera, factor: number): Camera {
  if (!(factor > 0) || !Number.isFinite(factor)) return cam;
  // Steps up and back down meet again at 1, not at 0.9999999999999999.
  const zoom = Number(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, cam.zoom * factor)).toPrecision(12));
  return zoom === cam.zoom ? cam : { ...cam, zoom };
}

/**
 * The zoom factor of one wheel event: a notch of a mouse wheel (100 pixels, or 3 lines in Firefox) is
 * one ZOOM_STEP, away from the person enlarges, and a touchpad's small steps add up to the same.
 *
 * `pinch` is a wheel event with Ctrl, which is how browsers report two fingers on a touchpad: they send
 * −100 ln s pixels for fingers that move apart by the factor s, so the picture grows by the same s.
 * A mouse wheel turned with Ctrl held sends 100 pixels at once and stays at one ZOOM_STEP.
 */
export function wheelZoom(deltaY: number, deltaMode: number, pinch = false): number {
  if (pinch && deltaMode === 0) return Math.min(ZOOM_STEP, Math.max(1 / ZOOM_STEP, Math.exp(-deltaY / 100)));
  const notches = deltaMode === 1 ? deltaY / 3 : deltaMode === 2 ? deltaY : deltaY / 100;
  return Math.pow(ZOOM_STEP, -Math.min(3, Math.max(-3, notches)));
}

/** Seen from straight above with north up (the slides' hodograph). */
export function isAbove(cam: Camera): boolean {
  return cam.pitch === CAMERA_ABOVE.pitch && cam.yaw === CAMERA_ABOVE.yaw;
}

/**
 * A point (east, north, up) seen by the camera: x to the right, y up on the screen, `depth` away from
 * the eye. From above (pitch 90°, yaw 0°) north is up and east right; from the side (pitch 0°) up is up.
 * Orthographic, and never a mirror image.
 */
export function project(cam: Pick<Camera, "yaw" | "pitch">, east: number, north: number, up: number): { x: number; y: number; depth: number } {
  const psi = (cam.yaw * Math.PI) / 180;
  const theta = (cam.pitch * Math.PI) / 180;
  const u = east * Math.cos(psi) - north * Math.sin(psi);
  const w = east * Math.sin(psi) + north * Math.cos(psi);
  return { x: u, y: up * Math.cos(theta) + w * Math.sin(theta), depth: w * Math.cos(theta) - up * Math.sin(theta) };
}

// ---------------------------------------------------------------------------------------------
// The hand on the picture: one pointer turns it, two fingers zoom it.

export type Point = { x: number; y: number };

/** How far a finger may slide, px, before it turns the picture: the first of two fingers lands early. */
export const FINGER_SLACK = 6;

export type Hand = {
  /** Where every pointer held down was last seen. */
  held: ReadonlyMap<number, Point>;
  /** Two fingers have been down since the picture was last let go: the one that stays turns nothing. */
  pinched: boolean;
  /** The single pointer is turning the picture. */
  turning: boolean;
};
export const NO_HAND: Hand = { held: new Map(), pinched: false, turning: false };

export type HandEvent = { type: "down"; id: number; at: Point; finger: boolean } | { type: "move"; id: number; at: Point } | { type: "up"; id: number };
export type HandResult = { hand: Hand; turn?: { dx: number; dy: number }; zoom?: number };

/**
 * One pointer event. A mouse or a pen turns the picture at once, a finger after FINGER_SLACK px (from
 * there on, so nothing jumps). Two fingers zoom by how far they move apart, and from the moment the second
 * one lands until all are lifted nothing turns: they never lift together, and the last one would tilt
 * the picture seen from above.
 */
export function handStep(h: Hand, e: HandEvent): HandResult {
  if (e.type === "up") {
    if (!h.held.has(e.id)) return { hand: h };
    const held = new Map(h.held);
    held.delete(e.id);
    return { hand: held.size === 0 ? NO_HAND : { ...h, held, turning: false } };
  }
  const held = new Map(h.held);
  if (e.type === "down") {
    held.set(e.id, e.at);
    return { hand: { held, pinched: h.pinched || held.size > 1, turning: held.size === 1 && !e.finger } };
  }
  const p = held.get(e.id);
  const q = e.at;
  if (!p || (q.x === p.x && q.y === p.y)) return { hand: h };
  if (held.size === 1 && !h.pinched && !h.turning && Math.hypot(q.x - p.x, q.y - p.y) < FINGER_SLACK) return { hand: h };
  held.set(e.id, q);
  const hand = { ...h, held };
  if (held.size === 1) {
    if (h.pinched) return { hand };
    return h.turning ? { hand, turn: { dx: q.x - p.x, dy: q.y - p.y } } : { hand: { ...hand, turning: true } };
  }
  if (held.size !== 2) return { hand };
  let zoom: number | undefined;
  for (const [id, other] of held) {
    if (id === e.id) continue;
    const before = Math.hypot(p.x - other.x, p.y - other.y);
    const after = Math.hypot(q.x - other.x, q.y - other.y);
    if (before > 0 && after > 0) zoom = after / before;
  }
  return zoom === undefined ? { hand } : { hand, zoom };
}

// ---------------------------------------------------------------------------------------------
// The body on a canvas.

export type Pads = { x: number; top: number; bottom: number };
/** Pixels per disc radius and where the surface centre is, px. */
export type Frame = { scale: number; cx: number; cy: number };

/**
 * Where the body stands on a w × h canvas. It turns about the middle of the column, and the ball
 * around it (radius √((height/2)² + 1)) fits between the pads, so at zoom 1 every camera sees all of it
 * at the SAME scale: turning it never changes its size. The zoom grows or shrinks it about the surface
 * centre, where the arrows start.
 */
export function columnFrame(w: number, h: number, cam: Camera, pad: Pads): Frame {
  const half = COLUMN_HEIGHT / 2;
  const roomX = Math.max(1, w / 2 - pad.x);
  const roomY = Math.max(1, (h - pad.top - pad.bottom) / 2);
  const base = Math.min(roomX, roomY / Math.hypot(half, 1));
  return { scale: base * cam.zoom, cx: w / 2, cy: pad.top + roomY - half * Math.cos((cam.pitch * Math.PI) / 180) * base };
}

export function place(f: Frame, cam: Camera, east: number, north: number, up: number): Point {
  const p = project(cam, east, north, up);
  return { x: f.cx + p.x * f.scale, y: f.cy - p.y * f.scale };
}

/**
 * The centre of an arrow's name (a box name.w × name.h): `gap` px beyond the tip b, in the arrow's own
 * direction, so it goes round with the arrow. Where the tip comes near the picture's edge or passes it,
 * the name stays inside and moves beside the shaft, to the right of the arrow's direction on the screen
 * (side 1) or to its left (−1). `beside` asks for that from 0 (no) to 1 (beside the arrow, a third of it
 * back from the tip), for an arrow that shares its line with a longer one, whose name stands beyond its own
 * tip close by. The name moves without a jump, whatever is dragged.
 */
export function tipName(a: Point, b: Point, box: { w: number; h: number }, name: { w: number; h: number }, gap: number, side: 1 | -1, beside = 0): Point {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const u = len > 1e-6 ? { x: (b.x - a.x) / len, y: (b.y - a.y) / len } : { x: 0, y: -1 };
  const along = (Math.abs(u.x) * name.w + Math.abs(u.y) * name.h) / 2;
  const across = (Math.abs(u.y) * name.w + Math.abs(u.x) * name.h) / 2;
  // How far from a the name's centre can go along the arrow with its box still inside the picture.
  const reach = (from: number, dir: number, size: number, half: number): number =>
    dir > 1e-9 ? (size - half - from) / dir : dir < -1e-9 ? (half - from) / dir : Infinity;
  const beyond = len + gap + along;
  const want = beyond - beside * (gap + along + len / 3);
  const t = Math.min(want, Math.max(0, Math.min(reach(a.x, u.x, box.w, name.w / 2), reach(a.y, u.y, box.h, name.h / 2))));
  // Pushed back by the gap its near edge is level with the tip: by then it stands clear of the shaft, by
  // half its own extent across. Pushed back further it keeps the gap there too.
  const aside = Math.min(across + gap, ((beyond - t) * across) / gap) * side;
  const keep = (v: number, size: number, half: number) => Math.min(Math.max(v, half), Math.max(half, size - half));
  return {
    x: keep(a.x + u.x * t - u.y * aside, box.w, name.w / 2),
    y: keep(a.y + u.y * t + u.x * aside, box.h, name.h / 2),
  };
}

/**
 * How much two arrows from the surface centre share one line (1: their directions on the disc are at most
 * 12° apart, 0: 24° or more). The shorter one's name then stands beside it instead of beyond its tip, where
 * the longer one runs. On a slowly turning world, on the equator and in a wind's first hours the current
 * runs straight downwind.
 */
export function sharedLine(degreesApart: number): number {
  return Math.min(1, Math.max(0, (24 - Math.abs(degreesApart)) / 12));
}

/**
 * Metres between the marks of the depth ruler: the smallest of 10, 20, 50, 100 and 200 that keeps them
 * `gap` px apart. It follows the zoom only (`pxPerMetre` is not foreshortened), so turning the column
 * never changes the marks.
 */
export function depthStep(pxPerMetre: number, gap: number): number {
  for (const step of [10, 20, 50, 100]) if (step * pxPerMetre >= gap) return step;
  return COLUMN_DEPTH;
}
