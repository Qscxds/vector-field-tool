/**
 * Round 17 (AF), round 18 (AG): the words and numbers of the Ekman views. Every sentence is a lib/labels
 * `ekman` template; every number comes from lib/ocean/ekman-lab and lib/ocean/worlds.
 */
import { fill, type LabelTable } from "./labels";
import { DISC_FLOW, DISC_SPEED, DISC_WIND } from "./ocean/column";
import { windStressFromSpeed, type DepthRow, type SpiralModel, type StopsModel } from "./ocean/ekman-lab";
import { fixed, trimFixed } from "./ocean/format";
import { cAbs, type C } from "./ocean/physics";
import { windForSamePull, WORLDS, type WorldId } from "./ocean/worlds";

/** A speed in cm/s to two significant digits (3.6, 1.3, 0.49, 0.16, 4.0; 13 and 120 whole). */
export function cmText(speedMs: number): string {
  const v = speedMs * 100;
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  if (Math.abs(v) < 0.01) {
    // Deep water: 1.2 × 10⁻⁵, never "1.2e-5".
    const [mant, exp] = v.toExponential(1).split("e");
    const sup = exp.replace("+", "").replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
    return `${mant.replace("-", "−")} × 10${sup}`;
  }
  return (Math.abs(v) >= 9.95 ? String(Math.round(v)) : v.toPrecision(2)).replace("-", "−");
}

/**
 * A number to three significant digits with a true minus (0.0998, 0.00156, 1.34, −1.34, 374, 10200): the
 * stress, the total flow, f and k, which run over many decades from the Earth to the Moon. From 1000 on
 * it is written out, never "1.02e+4".
 */
export function sigText(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  return (Math.abs(v) >= 999.5 ? String(Number(v.toPrecision(3))) : v.toPrecision(3)).replace("-", "−");
}

/** The size of the stress a wind of U m/s makes, under the wind slider. */
export function stressText(L: LabelTable, U: number): string {
  return fill(L.ekman.stressNote, { tau: sigText(windStressFromSpeed(U)) });
}

const WORLD_KEY: Record<WorldId, keyof LabelTable["ekman"]> = { earth: "worldEarth", mars: "worldMars", moon: "worldMoon" };
export function worldName(L: LabelTable, id: WorldId): string {
  return L.ekman[WORLD_KEY[id]];
}

/** A direction in whole degrees from 0 to 359: deep water has turned round more than once (1024° is 304°). */
function directionText(angle: number): string {
  return String(Math.round(Math.abs(angle)) % 360);
}

const join = (L: LabelTable, parts: readonly string[]): string => parts.reduce((a, b) => fill(L.ocean.twoSentences, { a, b }));

/**
 * What a world changes: its turn and, where the sea can be tilted, its gravity (the steady wind's sea is
 * flat and gravity plays no part); for an imagined ocean also what the wind speed on the slider means there.
 */
export function worldFactsText(L: LabelTable, id: WorldId, U: number, flat: boolean): string {
  const e = L.ekman;
  const w = WORLDS[id];
  const day = fixed(w.dayHours, 1);
  const parts = [
    id === "earth" ? fill(e.worldTurnEarth, { day }) : id === "mars" ? fill(e.worldTurnMars, { day }) : fill(e.worldTurnMoon, { day, days: fixed(w.dayHours / 24, 1) }),
    flat ? e.worldFlat : fill(e.worldGravity, { g: fixed(w.g, 1) }),
  ];
  if (id !== "earth") {
    const wind = windForSamePull(U, w);
    // The Martian air density is known to about a third, so this wind to about a fifth: to the next ten.
    parts.push(wind === null ? e.worldAirMoon : fill(e.worldAirMars, { U: String(wind < 10 ? Math.round(wind) : 10 * Math.round(wind / 10)) }));
  }
  return join(L, parts);
}

/** Under the spiral: what an arrow's length means (the disc's rim, lib/ocean/column). */
export function spiralNoteText(L: LabelTable): string {
  return fill(L.ekman.note3d, { speed: String(DISC_SPEED * 100), wind: String(DISC_WIND), flow: String(DISC_FLOW) });
}

/** Under the wind-stop column: the same scale, and the dashed curve. */
export function stopsNoteText(L: LabelTable): string {
  return fill(L.ekman.noteStops3d, { speed: String(DISC_SPEED * 100), wind: String(DISC_WIND) });
}

/** Under the wind-stop title: what is at the depth H and what the wind did before the clock starts. */
export function stopsSubText(L: LabelTable, finite: boolean, tilted: boolean): string {
  const e = L.ekman;
  return join(L, [tilted ? e.stopsBottomFloor : e.stopsBottomStill, !finite ? e.stopsWindEndless : tilted ? e.stopsWindFinite : e.stopsWindFromRest]);
}

/** The duration slider's value: "for 12 h", or "until steady" at its right end. */
export function blowText(L: LabelTable, hours: number): string {
  return Number.isFinite(hours) ? fill(L.ekman.valueBlow, { v: String(hours) }) : L.ekman.blowForever;
}

/**
 * What the duration did to the slowest mode: |1 − e^{λ₀T}| of its steady size, in percent. It can pass 100%,
 * because the mode turns while it grows, and then the note says so.
 */
export function blowNoteText(L: LabelTable, m: StopsModel): string {
  if (m.share === null) return L.ekman.blowNoteForever;
  const percent = m.share * 100;
  const p = percent < 9.95 ? percent.toPrecision(2) : fixed(percent, 0);
  return fill(Number(p) > 100 ? L.ekman.blowNoteOver : L.ekman.blowNote, { p });
}

export function tiltText(L: LabelTable, tilt: number): string {
  return tilt === 0 ? L.ekman.tiltFlat : fill(L.ekman.valueTilt, { v: trimFixed(tilt, 1) });
}

/** Under the tilt slider: why a flat sea has no gravity in its equation, or where the tilt drives the water. */
export function tiltNoteText(L: LabelTable, m: StopsModel): string {
  if (!m.slope) return L.ekman.tiltNoteFlat;
  const angle = fixed(Math.abs(m.slope.surfaceAngle), 0);
  if (angle === "0") return L.ekman.tiltNoteEquator;
  return fill(L.ekman.tiltNote, { angle, side: sideText(L, m.slope.surfaceAngle) });
}

/** "right" when the angle is to the right of the wind or of downhill (both north), "left" otherwise. */
export function sideText(L: LabelTable, angle: number): string {
  return angle < 0 ? L.ekman.sideLeft : L.ekman.sideRight;
}

/** A depth in whole metres, never "−0". */
export function metresText(depth: number): string {
  return fixed(Math.round(depth), 0);
}

const TAG: Record<NonNullable<DepthRow["tag"]>, keyof LabelTable["ekman"] | null> = { surface: null, d: "tagD", "2d": "tag2d", pid: "tagPid" };

export function rowDepthText(L: LabelTable, r: DepthRow): string {
  const key = r.tag ? TAG[r.tag] : null;
  const v = metresText(r.depth);
  return key ? fill(L.ekman.rowDepthTag, { v, tag: L.ekman[key] }) : fill(L.ekman.rowDepth, { v });
}

/** The table's angle in whole degrees (absolute: the column header says right or left), "(opposite)" at πd. */
export function rowAngleText(L: LabelTable, r: DepthRow): string {
  const v = directionText(r.angle);
  return r.tag === "pid" ? fill(L.ekman.angleOpposite, { v }) : fill(L.ekman.angleDeg, { v });
}

export function surfaceCardText(L: LabelTable, m: SpiralModel): string {
  return fill(L.ekman.cardSurfaceValue, { speed: cmText(m.surfaceSpeed), angle: fixed(Math.abs(m.surfaceAngle), 1), side: sideText(L, m.surfaceAngle) });
}

export function totalCardText(L: LabelTable, m: SpiralModel): string {
  return fill(L.ekman.cardTotalValue, { M: sigText(cAbs(m.M)), angle: fixed(Math.abs(m.transportAngle), 1), side: sideText(L, m.transportAngle) });
}

export function probeText(L: LabelTable, m: SpiralModel, depth: number): string {
  const angle = m.angleAt(depth);
  return fill(L.ekman.probeLine, { z: metresText(depth), speed: cmText(cAbs(m.at(depth))), angle: directionText(angle), side: sideText(L, angle) });
}

/** The spiral view's two answers for the model on screen. */
export function spiralAnswers(L: LabelTable, m: SpiralModel): [string, string] {
  const e = L.ekman;
  const side = sideText(L, m.surfaceAngle);
  const first =
    m.profile === "constant"
      ? fill(e.answer1Constant, { side, root: m.f > 0 ? e.rootNorth : e.rootSouth })
      : fill(e.answer1Profile, { side, angle: fixed(Math.abs(m.surfaceAngle), 1) });
  // The wind blows north, τ = i|τ|: M = τ/(iρf) = |τ|/(ρf) is real, east in the north, west in the south.
  const M = m.M.re;
  return [first, fill(e.answer2, { side: sideText(L, m.transportAngle), M: sigText(M), dir: M >= 0 ? e.dirEast : e.dirWest })];
}

/** λ_n per hour as "−0.0888 − 0.263i" (the imaginary part is −f); on the equator f = 0 and λ is real. */
export function lambdaHourText(L: LabelTable, l: C): string {
  const re = sigText(l.re);
  if (l.im === 0) return re;
  return fill(l.im < 0 ? L.ekman.lambdaMinus : L.ekman.lambdaPlus, { re, im: sigText(Math.abs(l.im)) });
}

/** Hours to 3 significant digits: 11.3, 1.25, 0.450. */
export function hoursText(L: LabelTable, h: number): string {
  const digits = h >= 100 ? 0 : h >= 10 ? 1 : h >= 1 ? 2 : 3;
  return fill(L.ekman.hoursValue, { v: fixed(h, digits) });
}

/** The line that ties the slowest mode to the simulator's model. */
export function oneLayerText(L: LabelTable, m: StopsModel): string {
  const k = sigText(m.kh);
  if (m.period === null) return fill(L.ekman.oneLayerEquator, { k });
  // f keeps its sign: south of the equator it is negative and the mode turns the other way. One turn is
  // 23.93 h at 30° N and 656 h there on the Moon.
  return fill(L.ekman.oneLayerLine, { k, f: sigText(m.fh), T: fixed(m.period, m.period >= 100 ? 0 : 2) });
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
/** λ₀, λ₁, λ₂. */
export function lambdaName(L: LabelTable, n: number): string {
  return fill(L.ekman.lambdaN, { n: String(n).replace(/\d/g, (d) => SUB[Number(d)]) });
}
