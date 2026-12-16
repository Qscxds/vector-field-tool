/**
 * Round 17 (AF), round 18 (AG), round 19 (AH): the words and numbers of the Ekman views. Every sentence is
 * a lib/labels `ekman` template; every number comes from lib/ocean/ekman-lab and lib/ocean/worlds.
 */
import { fill, type LabelTable } from "./labels";
import { coriolisOf, isReference, presetOf, REFERENCE_MODEL, windStressFromSpeed, type DepthRow, type EkmanControls, type SpiralControls, type SpiralModel, type StopsModel } from "./ocean/ekman-lab";
import { fixed, trimFixed } from "./ocean/format";
import { cAbs, type C } from "./ocean/physics";
import { EARTH_DAY_HOURS, WORLDS, type WorldId } from "./ocean/worlds";

/** "7.29 × 10⁻⁵", never "7.29e-5". */
function powerText(v: number, digits: number): string {
  const [mant, exp] = v.toExponential(digits - 1).split("e");
  const sup = exp.replace("+", "").replace("-", "⁻").replace(/\d/g, (d) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(d)]);
  return `${mant.replace("-", "−")} × 10${sup}`;
}

/** A speed in cm/s to two significant digits (3.6, 1.3, 0.49, 0.16, 4.0; 13 and 120 whole). */
export function cmText(speedMs: number): string {
  const v = speedMs * 100;
  if (!Number.isFinite(v)) return "—";
  if (v === 0) return "0";
  // Deep water.
  if (Math.abs(v) < 0.01) return powerText(v, 2);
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
 * The rotation slider's value: "0.50 × Earth". A preset's own rotation lies between two steps and shows
 * three digits (0.972, 0.0365): Mars's is not the slider's 0.97, and 0.037 would not give the Moon's 27.3 days.
 */
export function spinText(L: LabelTable, spin: number): string {
  if (spin === 0) return L.ekman.spinNone;
  const v = fixed(spin, 2);
  return fill(L.ekman.valueSpin, { v: Number(v) === spin ? v : spin.toPrecision(3) });
}

/**
 * Under the rotation slider: how long one turn takes, the f it makes at this latitude (per second on the
 * spiral's page, per hour beside the wind-stop clock), and that Mars's or the Moon's ocean is imagined.
 */
export function spinNoteText(L: LabelTable, c: Pick<EkmanControls, "lat" | "spin" | "world">, per: "second" | "hour"): string {
  const e = L.ekman;
  if (c.spin === 0) return e.spinNoteNone;
  const h = EARTH_DAY_HOURS / c.spin;
  const turn = h >= 100 ? fill(e.turnDays, { h: fixed(h, 1), days: fixed(h / 24, 1) }) : fill(e.hoursValue, { v: fixed(h, 1) });
  const f = coriolisOf(c);
  const note = per === "hour" ? fill(e.spinNoteHour, { turn, f: sigText(f * 3600) }) : fill(e.spinNoteSecond, { turn, f: f === 0 ? "0" : powerText(f, 3) });
  const preset = presetOf(c);
  return preset === "mars" || preset === "moon" ? join(L, [note, preset === "mars" ? e.supposeMars : e.supposeMoon]) : note;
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

/** Under the tilt slider: why a flat sea has no gravity in its equation, or whose gravity drives the water where. */
export function tiltNoteText(L: LabelTable, m: StopsModel, id: WorldId): string {
  if (!m.slope) return L.ekman.tiltNoteFlat;
  const gravity = { world: worldName(L, id), g: fixed(WORLDS[id].g, 2) };
  const angle = fixed(Math.abs(m.slope.surfaceAngle), 0);
  if (angle === "0") return fill(L.ekman.tiltNoteEquator, gravity);
  return fill(L.ekman.tiltNote, { ...gravity, angle, side: sideText(L, m.slope.surfaceAngle) });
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

/** The surface current beside the dashed one, the slides' case: "5.2 × the dashed one". */
export function timesText(L: LabelTable, c: SpiralControls, m: SpiralModel): string {
  if (isReference(c)) return L.ekman.cardSlides;
  const n = m.surfaceSpeed / REFERENCE_MODEL.surfaceSpeed;
  return fill(L.ekman.cardTimes, { n: n >= 9.95 ? String(Math.round(n)) : n.toPrecision(2) });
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
