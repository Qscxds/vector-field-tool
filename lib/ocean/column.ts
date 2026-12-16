/**
 * Round 18 (AG): the 3D water column of the Ekman views, as geometry. It is one rigid body at one fixed
 * scale: the sea surface is a disc whose rim is always 5 cm/s, the column under it is always 200 m deep,
 * and neither a slider nor turning the picture changes their size, so an arrow's length is always
 * proportional to the speed it shows. Only the zoom, which the person uses, changes the scale; an arrow
 * too long for the picture runs off its edge and keeps its name inside (`tipName`).
 *
 * Model units: the disc's radius is 1, x east, y north, z up, the surface centre at the origin. The
 * camera is orthographic. Pure: components/ocean/draw3d only draws.
 */

// ---------------------------------------------------------------------------------------------
// The scale.

/** What the disc's radius stands for: a current of 5 cm/s… */
export const DISC_SPEED = 0.05;
/** …a total flow of 1.6 m²/s… */
export const DISC_FLOW = 1.6;
/** …and a wind of 8 m/s (the slides' wind reaches the rim). */
export const DISC_WIND = 8;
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
 * (side 1) or to its left (−1). `beside` asks for that from 0 (no) to 1 (level with the tip), for an arrow
 * that shares its line with another one. The name moves without a jump, whatever is dragged.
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
  const want = beyond - beside * (gap + along);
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
 * 12° apart, 0: 24° or more). Their names then stand beside them, one on each side, instead of
 * beyond the tips, where the longer arrow runs through the shorter one's name. On a slowly
 * turning world, on the equator and in a wind's first hours the current runs straight downwind.
 */
export function sharedLine(degreesApart: number): number {
  return Math.min(1, Math.max(0, (24 - Math.abs(degreesApart)) / 12));
}

/** The speeds the scale line can mark, cm/s: the rim and, for a closer look, some nearer the centre. */
const SCALE_SPEEDS: readonly number[] = [DISC_SPEED * 100, 2, 1, 0.5];

/**
 * The marks on the line from the surface centre to the rim: speed in cm/s, distance from the centre in px,
 * and how strongly it shows. The rim's 5 cm/s is the only one while it is in the picture (`room` px from
 * the centre). Zoomed in past that, the largest speed still inside takes over, each fading over `fade` px
 * at the edge: there is always a length to measure by, and every mark keeps its place on the disc.
 */
export function scaleMarks(pxPerRadius: number, room: number, fade: number): { speed: number; x: number; alpha: number }[] {
  const marks: { speed: number; x: number; alpha: number }[] = [];
  let left = 1;
  for (const speed of SCALE_SPEEDS) {
    const x = (speed / SCALE_SPEEDS[0]) * pxPerRadius;
    const inside = Math.min(1, Math.max(0, (room - x) / fade));
    if (left * inside > 0) marks.push({ speed, x, alpha: left * inside });
    left *= 1 - inside;
  }
  return marks;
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
