/**
 * Round 18 (AG): the rigid column. Derived by hand for an 800 × 600 canvas with 20 px at the sides, 30 px
 * on top and 10 px at the bottom: the ball around the body has the radius √(0.8² + 1) = 1.2806248, the
 * room is 380 px to each side and 280 px up and down, so the scale is 280 / 1.2806248 = 218.6433 px.
 */
import { describe, expect, it } from "vitest";
import {
  CAMERA_3D,
  CAMERA_ABOVE,
  COLUMN_DEPTH,
  COLUMN_HEIGHT,
  columnFrame,
  depthStep,
  DISC_SPEED,
  isAbove,
  orbitBy,
  place,
  project,
  tipName,
  wheelZoom,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  zoomBy,
  type Camera,
  type Point,
} from "./column";

const PAD = { x: 20, top: 30, bottom: 10 };

describe("the camera", () => {
  it("looks from above with north up and east to the right", () => {
    expect(project(CAMERA_ABOVE, 1, 0, 0)).toEqual({ x: 1, y: expect.closeTo(0, 15), depth: expect.closeTo(0, 15) });
    expect(project(CAMERA_ABOVE, 0, 1, 0)).toEqual({ x: 0, y: 1, depth: expect.closeTo(0, 15) });
    // Higher points are nearer the eye from above.
    expect(project(CAMERA_ABOVE, 0, 0, 1).depth).toBeCloseTo(-1, 15);
    expect(isAbove(CAMERA_ABOVE)).toBe(true);
    expect(isAbove({ ...CAMERA_ABOVE, zoom: 0.4 })).toBe(true);
    expect(isAbove(CAMERA_3D)).toBe(false);
  });

  it("keeps horizontal lengths from the side and never mirrors", () => {
    const side = { yaw: 40, pitch: 0 };
    const e = project(side, 1, 0, 0);
    expect(Math.hypot(e.x, e.depth)).toBeCloseTo(1, 15);
    expect(project(side, 0, 0, 1)).toEqual({ x: 0, y: 1, depth: expect.closeTo(0, 15) });
    // In screen terms (x right, y up, toward the eye = −depth) east, north, up stay a right-handed
    // frame: det[E; N; U] = +1 for every camera (a mirror image would give −1).
    const det = (cam: { yaw: number; pitch: number }) => {
      const [a, b, c] = [project(cam, 1, 0, 0), project(cam, 0, 1, 0), project(cam, 0, 0, 1)].map((p) => [p.x, p.y, -p.depth]);
      return a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    };
    for (const cam of [side, CAMERA_3D, CAMERA_ABOVE, { yaw: 135, pitch: 60 }]) expect(det(cam)).toBeCloseTo(1, 12);
  });

  it("turns with the pointer holding the near side: right goes right, down goes down", () => {
    // The near side of the disc for the yaw ψ is (east, north) = (−sin ψ, −cos ψ): x = 0 on the screen,
    // toward the eye. 10 px to the right turn it by 4°: x = sin 4°. 10 px down raise the eye by 4°: from
    // y = −sin 22° to −sin 26°.
    const psi = (CAMERA_3D.yaw * Math.PI) / 180;
    const near: [number, number, number] = [-Math.sin(psi), -Math.cos(psi), 0];
    expect(project(CAMERA_3D, ...near).x).toBeCloseTo(0, 15);
    expect(project(CAMERA_3D, ...near).depth).toBeLessThan(0);
    expect(project(orbitBy(CAMERA_3D, 10, 0), ...near).x).toBeCloseTo(Math.sin((4 * Math.PI) / 180), 12);
    expect(project(orbitBy(CAMERA_3D, -10, 0), ...near).x).toBeCloseTo(-Math.sin((4 * Math.PI) / 180), 12);
    expect(project(orbitBy(CAMERA_3D, 0, 10), ...near).y).toBeCloseTo(-Math.sin((26 * Math.PI) / 180), 12);
  });

  it("stays within 0° to 90° of pitch, wraps the yaw and keeps the zoom", () => {
    expect(orbitBy(CAMERA_3D, 0, 500)).toEqual({ yaw: -32, pitch: 90, zoom: 1 });
    expect(orbitBy(CAMERA_3D, 0, -500)).toEqual({ yaw: -32, pitch: 0, zoom: 1 });
    expect(orbitBy({ yaw: 170, pitch: 10, zoom: 2 }, 50, 0)).toEqual({ yaw: -170, pitch: 10, zoom: 2 });
  });
});

describe("the zoom", () => {
  it("steps up and back to exactly 1 and stops at its ends", () => {
    let cam: Camera = CAMERA_3D;
    for (let i = 0; i < 7; i++) cam = zoomBy(cam, ZOOM_STEP);
    expect(cam.zoom).toBeCloseTo(1.25 ** 7, 9);
    for (let i = 0; i < 7; i++) cam = zoomBy(cam, 1 / ZOOM_STEP);
    expect(cam.zoom).toBe(1);
    expect(zoomBy(cam, 1e6).zoom).toBe(ZOOM_MAX);
    expect(zoomBy(cam, 1e-6).zoom).toBe(ZOOM_MIN);
    for (const bad of [0, -2, Number.NaN, Infinity]) expect(zoomBy(cam, bad)).toBe(cam);
  });

  it("reads a wheel notch as one step, in pixels or lines, away from the person as larger", () => {
    expect(wheelZoom(-100, 0)).toBeCloseTo(1.25, 15);
    expect(wheelZoom(3, 1)).toBeCloseTo(0.8, 15);
    // A touchpad's small steps add up to the same: ten of −10 px make one notch.
    expect(wheelZoom(-10, 0) ** 10).toBeCloseTo(1.25, 12);
    // One event never jumps by more than three notches.
    expect(wheelZoom(-5000, 0)).toBeCloseTo(1.953125, 12);
  });
});

describe("the body", () => {
  it("has one size for every camera, inside the canvas", () => {
    const ball = Math.hypot(COLUMN_HEIGHT / 2, 1);
    let highest = Infinity;
    let lowest = -Infinity;
    for (let pitch = 0; pitch <= 90; pitch += 0.25) {
      for (const yaw of [-32, 0, 75, 180]) {
        const cam = { yaw, pitch, zoom: 1 };
        const f = columnFrame(800, 600, cam, PAD);
        expect(f.scale).toBeCloseTo(280 / ball, 9);
        for (let i = 0; i < 72; i++) {
          const a = (i / 72) * 2 * Math.PI;
          for (const up of [0, -COLUMN_HEIGHT]) {
            const p = place(f, cam, Math.cos(a), Math.sin(a), up);
            expect(p.x).toBeGreaterThanOrEqual(20);
            expect(p.x).toBeLessThanOrEqual(780);
            highest = Math.min(highest, p.y);
            lowest = Math.max(lowest, p.y);
          }
        }
      }
    }
    // The ball touches both pads where tan θ = 1 / 0.8, and nowhere passes them.
    expect(highest).toBeGreaterThanOrEqual(30 - 1e-9);
    expect(highest).toBeLessThan(30.1);
    expect(lowest).toBeLessThanOrEqual(590 + 1e-9);
    expect(lowest).toBeGreaterThan(589.9);
  });

  it("stands where the hand calculation puts it, and the zoom grows it about the surface centre", () => {
    // The middle of the column at y = 30 + 280 = 310; the surface 0.8 cos 22° · 218.6433 = 162.178 px higher.
    const f = columnFrame(800, 600, CAMERA_3D, PAD);
    expect(f.cx).toBe(400);
    expect(f.cy).toBeCloseTo(147.822, 3);
    const z = columnFrame(800, 600, { ...CAMERA_3D, zoom: 0.5 }, PAD);
    expect([z.cx, z.cy]).toEqual([f.cx, f.cy]);
    expect(z.scale).toBeCloseTo(f.scale / 2, 12);
    // A narrow canvas is held by its width: 130 px to each side.
    expect(columnFrame(300, 600, CAMERA_3D, PAD).scale).toBe(130);
  });

  it("draws a speed at one length whatever is turned: 5 cm/s reach the rim", () => {
    // Seen from above a current keeps its length on the screen: 3.6 cm/s are 0.72 of the radius.
    const f = columnFrame(800, 600, CAMERA_ABOVE, PAD);
    const tip = place(f, CAMERA_ABOVE, 0.036 / DISC_SPEED, 0, 0);
    expect((tip.x - f.cx) / f.scale).toBeCloseTo(0.72, 12);
  });

  it("marks the depths by the zoom alone", () => {
    // 218.6 px per radius: 1.6 · 218.6 / 200 = 1.749 px per metre. Marks 38 px apart: 20 m (35 px) are
    // too close, 50 m are not; at half the zoom 100 m; far out only the bottom.
    expect(depthStep(1.749, 38)).toBe(50);
    expect(depthStep(0.8745, 45)).toBe(100);
    expect(depthStep(0.1, 38)).toBe(COLUMN_DEPTH);
    expect(depthStep(14, 38)).toBe(10);
  });
});

describe("an arrow's name", () => {
  const box = { w: 400, h: 200 };
  const name = { w: 40, h: 10 };
  const from: Point = { x: 100, y: 100 };

  it("stands beyond the tip, in the arrow's direction", () => {
    // To the right: gap 5 and half the name's width 20 beyond the tip. Up: gap 5 and half its height 5.
    expect(tipName(from, { x: 200, y: 100 }, box, name, 5, 1)).toEqual({ x: 225, y: 100 });
    expect(tipName(from, { x: 100, y: 50 }, box, name, 5, 1)).toEqual({ x: 100, y: 40 });
    // No arrow at all: above the centre.
    expect(tipName(from, from, box, name, 5, 1)).toEqual({ x: 100, y: 90 });
  });

  it("stays inside and beside the shaft of an arrow that leaves the picture", () => {
    // The centre can go to x = 400 − 20 = 380; aside by half the height and the gap, 10 px: to the right
    // of an arrow pointing right on the screen is down.
    expect(tipName(from, { x: 900, y: 100 }, box, name, 5, 1)).toEqual({ x: 380, y: 110 });
    expect(tipName(from, { x: 900, y: 100 }, box, name, 5, -1)).toEqual({ x: 380, y: 90 });
    // Upward: to y = 5, aside by half the width and the gap, 25 px, to the right (x grows).
    expect(tipName(from, { x: 100, y: -300 }, box, name, 5, 1)).toEqual({ x: 125, y: 5 });
  });

  it("is clear of the arrow's head once it is pushed back by the gap and half its height", () => {
    // The tip at x = 365: wanted 365 + 25 = 390, allowed 380, pushed back 10 px, so 10 px aside: the
    // name's box spans y = 105 to 115, below the shaft at y = 100.
    expect(tipName(from, { x: 365, y: 100 }, box, name, 5, 1)).toEqual({ x: 380, y: 110 });
    // Half of that push, half the way.
    expect(tipName(from, { x: 360, y: 100 }, box, name, 5, 1)).toEqual({ x: 380, y: 105 });
  });

  it("never jumps while an arrow grows past the edge or goes round", () => {
    const step = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
    // Growing by 0.5 px: the name moves along by at most as much, and aside by 10/10 of it (it goes
    // 10 px aside while it is pushed back by gap + half its height = 10 px).
    let last = tipName(from, { x: 250, y: 100 }, box, name, 5, 1);
    for (let x = 250.5; x <= 600; x += 0.5) {
      const next = tipName(from, { x, y: 100 }, box, name, 5, 1);
      expect(step(last, next)).toBeLessThanOrEqual(0.5 * Math.hypot(1, 1) + 1e-9);
      last = next;
    }
    // Going round at a length of 60 px in steps of 0.1° (1.745e-3 rad), far from the edges: the name's
    // centre is at most 60 + 5 + 25 px from the middle and its distance changes by at most 25 px per radian.
    const round = (middle: Point): number => {
      const tip = (deg: number): Point => ({ x: middle.x + 60 * Math.cos((deg * Math.PI) / 180), y: middle.y + 60 * Math.sin((deg * Math.PI) / 180) });
      let most = 0;
      let before = tipName(middle, tip(0), box, name, 5, 1);
      for (let deg = 0.1; deg <= 360; deg += 0.1) {
        const next = tipName(middle, tip(deg), box, name, 5, 1);
        most = Math.max(most, step(before, next));
        before = next;
      }
      return most;
    };
    expect(round({ x: 200, y: 100 })).toBeLessThan(((90 + 25) * 0.1 * Math.PI) / 180);
    // 100 px from the left edge it is pushed back there. That starts where the wanted distance
    // 65 + 20 |cos| + 5 |sin| reaches the allowed one 80 / |cos|: |cos| = 0.936, |sin| = 0.351, 85.5 px.
    // Per radian the allowed one falls by 80 |sin| / cos² = 32.0 px and the wanted one grows by
    // 20 |sin| − 5 |cos| = 2.3, so the push is 34.4 px per radian and the step aside
    // (across + gap) / 10 = (11.7 + 5) / 10 times that, 57.4: along the circle 85.5 + 57.4 = 142.9, across
    // it 32.0, together 146.5 px per radian.
    expect(round(from)).toBeLessThan((147 * 0.1 * Math.PI) / 180);
  });
});
