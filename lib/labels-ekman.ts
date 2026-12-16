/**
 * Round 17 (AF), round 18 (AG): the words and numbers of the Ekman views. Every sentence is a lib/labels
 * `ekman` template; every number comes from lib/ocean/ekman-lab and lib/ocean/worlds.
 */
import { fill, type LabelTable } from "./labels";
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
 * A number to three significant digits with a true minus (0.0998, 0.00156, 1.34, −1.34, 374): the
 * stress and the total flow, which run over three decades as the sliders move.
 */
export function sigText(v: number): string {
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  return v.toPrecision(3).replace("-", "−");
}

/** The size of the stress a wind of U m/s makes, under the wind slider. */
export function stressText(L: LabelTable, U: number): string {
  return fill(L.ekman.stressNote, { tau: sigText(windStressFromSpeed(U)) });
}

const WORLD_KEY: Record<WorldId, keyof LabelTable["ekman"]> = { earth: "worldEarth", mars: "worldMars", moon: "worldMoon" };
export function worldName(L: LabelTable, id: WorldId): string {
  return L.ekman[WORLD_KEY[id]];
}

/** What a world changes: its turn, its gravity and, for an imagined ocean, what the wind's pull takes there. */
export function worldFactsText(L: LabelTable, id: WorldId, U: number): string {
  const w = WORLDS[id];
  const day = fixed(w.dayHours, 1);
  const g = fixed(w.g, 1);
  if (id === "earth") return fill(L.ekman.worldFactsEarth, { day, g });
  const wind = windForSamePull(U, w);
  if (w.air === null || wind === null) return fill(L.ekman.worldFactsMoon, { day, days: fixed(w.dayHours / 24, 1), g });
  // The Martian air density is known to about a third, so the wind is given to two digits, "about".
  return fill(L.ekman.worldFactsMars, { day, g, U: String(Number(wind.toPrecision(2))) });
}

/** The duration slider's value: "12 h", or "until steady" at its right end. */
export function blowText(L: LabelTable, hours: number): string {
  return Number.isFinite(hours) ? fill(L.ekman.valueBlow, { v: String(hours) }) : L.ekman.blowForever;
}

/** What the duration did to the slowest mode: |1 − e^{λ₀T}| of its steady size, in percent. */
export function blowNoteText(L: LabelTable, m: StopsModel): string {
  return m.share === null ? L.ekman.blowNoteForever : fill(L.ekman.blowNote, { p: fixed(m.share * 100, 0) });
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
  const v = String(Math.round(Math.abs(r.angle)));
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
  return fill(L.ekman.probeLine, { z: metresText(depth), speed: cmText(cAbs(m.at(depth))), angle: String(Math.round(Math.abs(angle))), side: sideText(L, angle) });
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

/** λ_n per hour as "−0.089 − 0.263i" (the imaginary part is −f). */
export function lambdaHourText(L: LabelTable, l: C): string {
  const re = fixed(l.re, 3);
  const im = fixed(Math.abs(l.im), 3);
  // On the equator f = 0 and λ is real: no "+ 0.000i".
  if (im === fixed(0, 3)) return re;
  return fill(l.im < 0 ? L.ekman.lambdaMinus : L.ekman.lambdaPlus, { re, im });
}

/** Hours to 3 significant digits: 11.3, 1.25, 0.450. */
export function hoursText(L: LabelTable, h: number): string {
  const digits = h >= 100 ? 0 : h >= 10 ? 1 : h >= 1 ? 2 : 3;
  return fill(L.ekman.hoursValue, { v: fixed(h, digits) });
}

/** The line that ties the slowest mode to the simulator. */
export function oneLayerText(L: LabelTable, m: StopsModel): string {
  const k = trimFixed(m.kh, 3);
  if (m.period === null) return fill(L.ekman.oneLayerEquator, { k });
  // f keeps its sign: south of the equator it is negative and the mode turns the other way.
  return fill(L.ekman.oneLayerLine, { k, f: fixed(m.fh, 3), T: fixed(m.period, 2) });
}

const SUB = "₀₁₂₃₄₅₆₇₈₉";
/** λ₀, λ₁, λ₂. */
export function lambdaName(L: LabelTable, n: number): string {
  return fill(L.ekman.lambdaN, { n: String(n).replace(/\d/g, (d) => SUB[Number(d)]) });
}
