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
  DISC_FLOW,
  DISC_SPEED,
  DISC_WIND,
  handStep,
  isAbove,
  NO_HAND,
  orbitBy,
  place,
  project,
  scaleMarks,
  sharedLine,
  tipName,
  wheelZoom,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  zoomBy,
  type Camera,
  type HandEvent,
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
    // Straight above but with north turned away from the top is not the slides' hodograph.
    expect(isAbove({ ...CAMERA_ABOVE, yaw: 10 })).toBe(false);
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
    // One event never jumps by more than three notches; a page (mode 2) is one notch.
    expect(wheelZoom(-5000, 0)).toBeCloseTo(1.953125, 12);
    expect(wheelZoom(1, 2)).toBeCloseTo(0.8, 15);
  });

  it("follows two fingers on a touchpad: they move apart by s, the picture grows by s", () => {
    // Browsers send −100 ln s pixels with Ctrl: −100 ln 1.02 = −1.980263 for 2%, and 35 of them make
    // 1.02³⁵ = 1.999890.
    expect(wheelZoom(-1.980263, 0, true)).toBeCloseTo(1.02, 8);
    expect(wheelZoom(-1.980263, 0, true) ** 35).toBeCloseTo(1.99989, 5);
    expect(wheelZoom(1.980263, 0, true)).toBeCloseTo(1 / 1.02, 8);
    // A mouse wheel with Ctrl held sends 100 pixels at once: still one step.
    expect([wheelZoom(-100, 0, true), wheelZoom(100, 0, true)]).toEqual([1.25, 0.8]);
    expect(wheelZoom(3, 1, true)).toBeCloseTo(0.8, 15);
  });
});

describe("the hand on the picture", () => {
  const at = (x: number, y = 0): Point => ({ x, y });
  const play = (events: HandEvent[]) => {
    let hand = NO_HAND;
    const out: string[] = [];
    for (const e of events) {
      const r = handStep(hand, e);
      hand = r.hand;
      if (r.turn) out.push(`turn ${r.turn.dx} ${r.turn.dy}`);
      if (r.zoom !== undefined) out.push(`zoom ${r.zoom}`);
    }
    return { out, hand };
  };

  it("turns at once with a mouse, and only while it is held", () => {
    const { out, hand } = play([
      { type: "move", id: 1, at: at(5) },
      { type: "down", id: 1, at: at(10), finger: false },
      { type: "move", id: 1, at: at(11) },
      { type: "move", id: 1, at: at(11) },
      { type: "move", id: 1, at: at(14, 2) },
      { type: "up", id: 1 },
      { type: "move", id: 1, at: at(50) },
    ]);
    expect(out).toEqual(["turn 1 0", "turn 3 2"]);
    expect(hand).toBe(NO_HAND);
  });

  it("waits for a finger to slide 6 px and turns from there, without a jump", () => {
    const { out } = play([
      { type: "down", id: 1, at: at(0), finger: true },
      { type: "move", id: 1, at: at(3) },
      { type: "move", id: 1, at: at(5) },
      { type: "move", id: 1, at: at(7) },
      { type: "move", id: 1, at: at(8) },
    ]);
    expect(out).toEqual(["turn 1 0"]);
  });

  it("zooms with two fingers and turns nothing until both are lifted", () => {
    const pinch: HandEvent[] = [
      { type: "down", id: 1, at: at(0), finger: true },
      { type: "move", id: 1, at: at(2) },
      { type: "down", id: 2, at: at(100), finger: true },
      // From 100 px apart (0 … 100) to 150, then to 300.
      { type: "move", id: 2, at: at(150) },
      { type: "move", id: 1, at: at(-150) },
      // One finger goes; the other slides on.
      { type: "up", id: 2 },
      { type: "move", id: 1, at: at(-170, 30) },
    ];
    expect(play(pinch).out).toEqual(["zoom 1.5", "zoom 2"]);
    // Put back on, it zooms again from where the two are now: 170 + 30 = 200 px apart, then 100.
    expect(
      play([...pinch.slice(0, 6), { type: "move", id: 1, at: at(-170) }, { type: "down", id: 3, at: at(30), finger: true }, { type: "move", id: 3, at: at(-70) }]).out,
    ).toEqual(["zoom 1.5", "zoom 2", "zoom 0.5"]);
    // Lifted, a new finger turns the picture as before.
    const after = play([...pinch, { type: "up", id: 1 }, { type: "down", id: 4, at: at(0), finger: true }, { type: "move", id: 4, at: at(10) }, { type: "move", id: 4, at: at(10, 4) }]);
    expect(after.out).toEqual(["zoom 1.5", "zoom 2", "turn 0 4"]);
  });

  it("does nothing with three fingers, and an unknown pointer changes nothing", () => {
    const { out, hand } = play([
      { type: "down", id: 1, at: at(0), finger: true },
      { type: "down", id: 2, at: at(100), finger: true },
      { type: "down", id: 3, at: at(50, 80), finger: true },
      { type: "move", id: 3, at: at(50, 160) },
    ]);
    expect(out).toEqual([]);
    expect(handStep(hand, { type: "up", id: 9 }).hand).toBe(hand);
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

  it("gives the slides' own arrows room on the disc", () => {
    // The wind of 8 m/s reaches the rim; |W(0)| = 3.60707 cm/s is 0.7214 of it, M = 1.335759 m²/s 0.8348.
    expect([DISC_SPEED, DISC_FLOW, DISC_WIND]).toEqual([0.05, 1.6, 8]);
    expect(0.0360707 / DISC_SPEED).toBeCloseTo(0.7214, 4);
    expect(1.335759 / DISC_FLOW).toBeCloseTo(0.8348, 4);
  });

  it("keeps a length to measure by when the rim has left the picture", () => {
    // 200 px per radius in a picture that reaches 300 px from the centre: the rim's 5 cm/s.
    expect(scaleMarks(200, 300, 20)).toEqual([{ speed: 5, x: 200, alpha: 1 }]);
    // Twice as large the rim is at 400 px: 2 cm/s, at 2/5 of it; eight times as large 0.5 cm/s at 160 px.
    expect(scaleMarks(400, 300, 20)).toEqual([{ speed: 2, x: 160, alpha: 1 }]);
    expect(scaleMarks(1600, 300, 20)).toEqual([{ speed: 0.5, x: 160, alpha: 1 }]);
    // 10 px from the edge, half of the fade: both at half strength.
    expect(scaleMarks(290, 300, 20)).toEqual([
      { speed: 5, x: 290, alpha: 0.5 },
      { speed: 2, x: 116, alpha: 0.5 },
    ]);
  });

  it("marks the depths by the zoom alone", () => {
    // 218.6 px per radius: 1.6 · 218.6 / 200 = 1.749 px per metre. Marks 38 px apart: 20 m (35 px) are
    // too close, 50 m are not; at half the zoom 100 m; far out only the bottom.
    expect(depthStep(1.749, 38)).toBe(50);
    expect(depthStep(0.8745, 45)).toBe(100);
    expect(depthStep(0.1, 38)).toBe(COLUMN_DEPTH);
    expect(depthStep(14, 38)).toBe(10);
    expect(depthStep(2, 38)).toBe(20);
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

  it("is clear of the shaft by the time its near edge is level with the tip", () => {
    // Gap 4, to the right: the name's centre may go to x = 380. With the tip at 360 it is pushed back by the
    // gap: it spans x = 360 to 400, and y = 100 to 110 under the shaft at y = 100.
    expect(tipName(from, { x: 360, y: 100 }, box, name, 4, 1)).toEqual({ x: 380, y: 105 });
    // Half of that push, half the way; twice the push, and it keeps the gap: 5 + 4 px.
    expect(tipName(from, { x: 358, y: 100 }, box, name, 4, 1)).toEqual({ x: 380, y: 102.5 });
    expect(tipName(from, { x: 364, y: 100 }, box, name, 4, 1)).toEqual({ x: 380, y: 109 });
    // Upward the centre may go to y = 5; the tip at y = 10 pushes it back by the gap: x = 100 to 140.
    expect(tipName(from, { x: 100, y: 10 }, box, name, 4, 1)).toEqual({ x: 120, y: 5 });
  });

  it("stands beside its tip when it is asked to, so two arrows on one line keep their names apart", () => {
    // Level with the tip and half its height plus the gap away, 10 px, to the left (up) or right (down).
    expect(tipName(from, { x: 200, y: 100 }, box, name, 5, -1, 1)).toEqual({ x: 200, y: 90 });
    expect(tipName(from, { x: 210, y: 100 }, box, name, 5, 1, 1)).toEqual({ x: 210, y: 110 });
    // A tenth of the way: back by 2.5 of the 25 px beyond the tip, and 2.5 px aside.
    expect(tipName(from, { x: 200, y: 100 }, box, name, 5, -1, 0.1)).toEqual({ x: 222.5, y: 97.5 });
    // Within 12° the two share a line, from 24° on they do not.
    expect([0, 12, -12, 18, -18, 24, 45, 180].map(sharedLine)).toEqual([1, 1, 1, 0.5, 0.5, 0, 0, 0]);
  });

  it("never jumps while an arrow grows past the edge or goes round", () => {
    const step = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
    // Growing by 0.5 px: the name moves along by at most as much, and aside by across / gap = 5/5 of it.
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
    // 20 |sin| − 5 |cos| = 2.3, so the push is 34.4 px per radian and the step aside across / gap =
    // 11.7 / 5 times that, 80.5: along the circle 85.5 + 80.5 = 166.0, across it 32.0, together 169.1 px
    // per radian.
    expect(round(from)).toBeLessThan((170 * 0.1 * Math.PI) / 180);
  });
});
