/**
 * Round 14 (AC): the simulator's HTML panels (equation, classification, readouts, legend,
 * comparison table, timeline, question card, help). Display only: every value is passed in.
 */
import type { ReactNode } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import { eigenPairText, eigenText, fixed, headingName, latitudeParts, signedFixed, trimFixed } from "@/lib/ocean/format";
import type { LectureAnswer, LectureFocus, QaStage, RunFacts } from "@/lib/ocean/lecture";
import { classifyFlow, type FlowKind, type FlowParams, type Rotation } from "@/lib/ocean/physics";
import type { BuoyState } from "@/lib/ocean/run";
import { SCENES, type QuestionId, type SceneDef, type SceneId } from "@/lib/ocean/scenes";

export type OL = LabelTable["ocean"];

export function latitudeText(L: OL, lat: number): string {
  const p = latitudeParts(lat);
  return p.kind === "equator" ? L.latEquator : fill(p.kind === "north" ? L.latNorth : L.latSouth, { v: p.value });
}

const KIND_KEYS: Record<FlowKind, [keyof OL, keyof OL]> = {
  spiralSink: ["kindSpiralSink", "detailSpiralSink"],
  spiralSource: ["kindSpiralSource", "detailSpiralSource"],
  center: ["kindCenter", "detailCenter"],
  starSink: ["kindStarSink", "detailStarSink"],
  starSource: ["kindStarSource", "detailStarSource"],
  frozen: ["kindFrozen", "detailFrozen"],
};
const ROTATION_KEYS: Record<Rotation, keyof OL> = {
  clockwise: "rotClockwise",
  counterclockwise: "rotCounterclockwise",
  none: "rotNone",
};

export function kindName(L: OL, p: FlowParams): string {
  return L[KIND_KEYS[classifyFlow(p).kind][0]];
}
export function rotationName(L: OL, p: FlowParams): string {
  return L[ROTATION_KEYS[classifyFlow(p).rotation]];
}

export const SCENE_KEYS: Record<SceneId, [keyof OL, keyof OL, keyof OL]> = {
  before: ["sceneBefore", "sceneBeforeSub", "shortBefore"],
  during: ["sceneDuring", "sceneDuringSub", "shortDuring"],
  after: ["sceneAfter", "sceneAfterSub", "shortAfter"],
  noFriction: ["sceneNoFriction", "sceneNoFrictionSub", "shortNoFriction"],
  friction: ["sceneFriction", "sceneFrictionSub", "shortFriction"],
  hemispheres: ["sceneHemispheres", "sceneHemispheresSub", "shortHemispheres"],
  latitudes: ["sceneLatitudes", "sceneLatitudesSub", "shortLatitudes"],
  eigen: ["sceneEigen", "sceneEigenSub", "shortEigen"],
  frictionCompare: ["sceneFrictionCompare", "sceneFrictionCompareSub", "shortFrictionCompare"],
};

const QUESTION_KEYS: Record<QuestionId, [keyof OL, keyof OL]> = {
  velocityPosition: ["qVelocityPosition", "aVelocityPosition"],
  sameEigenvalues: ["qSameEigenvalues", "aSameEigenvalues"],
  loops: ["qLoops", "aLoops"],
};

/** The buoy's equation, with the push terms fading away as the push dies out. */
export function EquationCard({
  L,
  params,
  lat,
  force,
  forced,
  atRest,
  compare,
}: {
  L: OL;
  params: FlowParams;
  lat: number;
  force: { fx: number; fy: number };
  /** The push is part of this run at all (storm runs). */
  forced: boolean;
  atRest: boolean;
  compare: boolean;
}) {
  const mag = Math.hypot(force.fx, force.fy);
  const active = forced && mag > 0;
  const opacity = active ? Math.min(1, 0.3 + mag / 0.08) : 0;
  const k = fixed(params.k, 3);
  const f = fixed(params.f, 4);
  const status = compare ? L.eqCompareTitle : atRest ? L.eqRest : active ? L.eqNonhomogeneous : L.eqHomogeneous;
  const F = (axis: string) => (
    <span className={`hs-F${active ? "" : " hs-gone"}`} style={{ opacity }}>
      &nbsp;+&nbsp;<i>F</i>
      <sub>{axis}</sub>(<i>t</i>)
    </span>
  );
  return (
    <div className="hs-card">
      <h3>
        <span>{L.eqTitle}</span>
        <span className={`hs-tag ${active ? "hs-nh" : "hs-h"}`}>{status}</span>
      </h3>
      <div className="hs-eq-wrap">
        <div className="hs-eq">
          <div>
            <i>u</i>′ = <i>f</i>&thinsp;<i>v</i> − <i>k</i>&thinsp;<i>u</i>
            {F("x")}
          </div>
          <div>
            <i>v</i>′ = −<i>f</i>&thinsp;<i>u</i> − <i>k</i>&thinsp;<i>v</i>
            {F("y")}
          </div>
        </div>
        <div className="hs-eq-side">
          {!compare && (
            <>
              <div>
                <i>f</i> = 2Ω sin φ = <span className="hs-num">{f}</span> h⁻¹ ({latitudeText(L, lat)})
              </div>
              <div>
                <i>k</i> = <span className="hs-num">{k}</span> h⁻¹
              </div>
            </>
          )}
          {!compare && active && (
            <div style={{ color: "#ff9aa8" }}>
              <i>F</i>(<i>t</i>) = (<span className="hs-num">{fixed(force.fx, 3)}</span>, <span className="hs-num">{fixed(force.fy, 3)}</span>) (m/s)/h
            </div>
          )}
          {!compare && (
            <div className="hs-matrix" title={L.eqMatrix}>
              <span>A =</span>
              <span className="hs-m">
                <span>{fixed(-params.k, 3)}</span>
                <span>{fixed(params.f, 3)}</span>
                <span>{fixed(-params.f, 3)}</span>
                <span>{fixed(-params.k, 3)}</span>
              </span>
            </div>
          )}
        </div>
      </div>
      <div className="hs-canvas-card">
        <div className="hs-foot">{L.eqUnits}</div>
      </div>
    </div>
  );
}

export function ClassificationCard({ L, params }: { L: OL; params: FlowParams }) {
  const c = classifyFlow(params);
  const [kindKey, detailKey] = KIND_KEYS[c.kind];
  return (
    <div className="hs-card">
      <h3>
        <span>{L.classTitle}</span>
        <span>λ = −k ± f i = {eigenText(params.k, params.f)}</span>
      </h3>
      <div className="hs-class">
        <b>{L[kindKey]}</b>
        <span className="hs-chip">{L[ROTATION_KEYS[c.rotation]]}</span>
        <span className="hs-chip">
          {c.period === null ? L.noPeriod : <strong>{fill(L.periodText, { T: fixed(c.period, 2) })}</strong>}
        </span>
        <span className="hs-chip">
          {c.halfLife === null ? (params.k === 0 ? L.constantSpeed : "") : <strong>{fill(L.halfLifeText, { h: fixed(c.halfLife, 1) })}</strong>}
        </span>
      </div>
      <div className="hs-canvas-card">
        <div className="hs-foot">{L[detailKey]}</div>
      </div>
    </div>
  );
}

export type CompareRow = { color: string; label: string; params: FlowParams; lat: number };

export function CompareTable({ L, rows }: { L: OL; rows: CompareRow[] }) {
  return (
    <div className="hs-card">
      <h3>
        <span>{L.classTitle}</span>
      </h3>
      <table className="hs-cmp">
        <thead>
          <tr>
            <th />
            <th>φ</th>
            <th>k</th>
            <th>λ</th>
            <th />
            <th>T</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const c = classifyFlow(r.params);
            return (
              <tr key={i}>
                <td>
                  <span style={{ display: "inline-block", width: "0.8em", height: "0.8em", borderRadius: "50%", background: r.color }} />
                </td>
                <td>{latitudeText(L, r.lat)}</td>
                <td>{fixed(r.params.k, 3)}</td>
                <td>{eigenText(r.params.k, r.params.f)}</td>
                <td>
                  {kindName(L, r.params)} · {L[ROTATION_KEYS[c.rotation]]}
                </td>
                <td>{c.period === null ? "—" : `${fixed(c.period, 2)} h`}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function Readout({
  L,
  buoy,
  release,
  dispKey,
  forced,
}: {
  L: OL;
  buoy: BuoyState;
  release: { x: number; y: number };
  dispKey: "readDispSinceStop" | "readDispSinceArrive" | "readDispFree";
  forced: boolean;
}) {
  const speed = Math.hypot(buoy.u, buoy.v);
  const h = headingName(buoy.u, buoy.v, L.compass);
  const F = Math.hypot(buoy.fx, buoy.fy);
  return (
    <div className="hs-readout">
      <table>
        <tbody>
          <tr>
            <td>{L.readEast}</td>
            <td className="hs-u">{fixed(buoy.u, 3)} m/s</td>
          </tr>
          <tr>
            <td>{L.readNorth}</td>
            <td className="hs-v">{fixed(buoy.v, 3)} m/s</td>
          </tr>
          <tr>
            <td>{L.readSpeed}</td>
            <td className="hs-s">
              {fixed(speed, 3)} m/s · {fixed(speed * 3.6, 2)} km/h
            </td>
          </tr>
          <tr>
            <td>{L.readHeading}</td>
            <td>{h ? fill(L.toward, { dir: h.name, deg: h.degrees }) : L.calm}</td>
          </tr>
          {forced && (
            <tr>
              <td>{L.readForce}</td>
              <td className="hs-f">{F > 0 ? `${fixed(F, 3)} (m/s)/h` : L.readForceNone}</td>
            </tr>
          )}
          <tr>
            <td colSpan={2} className="hs-sub">
              {L[dispKey]}
            </td>
          </tr>
          <tr>
            <td>{L.readEastDisp}</td>
            <td>{fixed(buoy.x - release.x, 2)} km</td>
          </tr>
          <tr>
            <td>{L.readNorthDisp}</td>
            <td>{fixed(buoy.y - release.y, 2)} km</td>
          </tr>
        </tbody>
      </table>
    </div>
  );
}

export function Legend({ L, boost, forced }: { L: OL; boost: number; forced: boolean }) {
  return (
    <div className="hs-legend">
      <div>{L.legendSpeed}</div>
      <div className="hs-ramp" />
      <div className="hs-ramp-ticks">
        <span>0</span>
        <span>0.4</span>
        <span>0.8</span>
        <span>1.2</span>
        <span>1.6</span>
      </div>
      <div style={{ color: "#8fb3d1", marginTop: "0.2em" }}>{boost > 1.05 ? fill(L.legendBoost, { b: fixed(boost, 1) }) : L.legendTrue}</div>
      <div className="hs-legend-row">
        <span className="hs-swatch" style={{ background: "#ff9f1c", height: "0.3em" }} />
        {L.legendVelocity}
      </div>
      {forced && (
        <div className="hs-legend-row">
          <span className="hs-swatch" style={{ background: "#ff5d73" }} />
          {L.legendForce}
        </div>
      )}
      <div className="hs-legend-row">
        <span className="hs-swatch" style={{ background: "#3fd0e8" }} />
        {L.legendTrack}
      </div>
    </div>
  );
}

export function QuestionCard({ L, id, answer, onReveal, onClose }: { L: OL; id: QuestionId; answer: boolean; onReveal: () => void; onClose: () => void }) {
  const [q, a] = QUESTION_KEYS[id];
  return (
    <div className="hs-overlay hs-question" role="dialog" aria-label={L.qLabel}>
      <small>{L.qLabel}</small>
      <p>{L[q]}</p>
      {answer && <div className="hs-answer">{L[a]}</div>}
      <div className="hs-q-actions">
        {!answer && (
          <button type="button" className="hs-btn hs-primary" onMouseDown={(e) => e.preventDefault()} onClick={onReveal}>
            {L.qReveal}
          </button>
        )}
        <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={onClose}>
          {L.qHide}
        </button>
      </div>
    </div>
  );
}

export function HelpPanel({ L, onClose }: { L: OL; onClose: () => void }) {
  const row = (keys: ReactNode, text: string) => (
    <tr>
      <td style={{ whiteSpace: "nowrap" }}>{keys}</td>
      <td>{text}</td>
    </tr>
  );
  return (
    <div className="hs-overlay hs-help" role="dialog" aria-label={L.helpTitle}>
      <h2>{L.helpTitle}</h2>
      <table>
        <tbody>
          {SCENES.map((s: SceneDef) => row(<kbd>{s.key}</kbd>, `${L[SCENE_KEYS[s.id][0]]} — ${L[SCENE_KEYS[s.id][1]]}`))}
          {row(<kbd>Space</kbd>, L.helpSpace)}
          {row(<kbd>R</kbd>, L.helpReset)}
          {row(<kbd>F</kbd>, L.helpFull)}
          {row(<kbd>H</kbd>, L.helpHide)}
          {row(<kbd>Q</kbd>, L.helpQuestion)}
          {row(<kbd>Z</kbd>, L.helpZoom)}
          {row(<kbd>N</kbd>, L.helpFlip)}
          {row(<kbd>K</kbd>, L.helpSweep)}
          {row(
            <>
              <kbd>←</kbd> <kbd>→</kbd>
            </>,
            L.helpStep,
          )}
          {row(
            <>
              <kbd>[</kbd> <kbd>]</kbd>
            </>,
            L.helpRate,
          )}
          {row(<kbd>Esc</kbd>, L.helpEsc)}
        </tbody>
      </table>
      <p>{L.modelNote}</p>
      <button type="button" className="hs-btn" onClick={onClose}>
        {L.qHide}
      </button>
    </div>
  );
}

export type TimelineMark = { t: number; label: string };
export type TimelineSeg = { from: number; to: number; color: string };

export function Timeline({
  from,
  to,
  t,
  segs,
  marks,
  onScrub,
  onScrubEnd,
}: {
  from: number;
  to: number;
  t: number;
  segs: TimelineSeg[];
  marks: TimelineMark[];
  onScrub: (t: number) => void;
  onScrubEnd: () => void;
}) {
  const pct = (x: number) => `${(((x - from) / (to - from)) * 100).toFixed(3)}%`;
  const toT = (el: HTMLElement, clientX: number) => {
    const r = el.getBoundingClientRect();
    const s = Math.min(1, Math.max(0, (clientX - r.left) / r.width));
    return from + s * (to - from);
  };
  const step = to - from > 60 ? 12 : 6;
  const ticks: number[] = [];
  for (let x = Math.ceil(from / step) * step; x <= to; x += step) ticks.push(x);
  return (
    <div
      className="hs-track"
      onPointerDown={(e) => {
        (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
        onScrub(toT(e.currentTarget as HTMLElement, e.clientX));
      }}
      onPointerMove={(e) => {
        if ((e.currentTarget as HTMLElement).hasPointerCapture(e.pointerId)) onScrub(toT(e.currentTarget as HTMLElement, e.clientX));
      }}
      onPointerUp={(e) => {
        (e.currentTarget as HTMLElement).releasePointerCapture(e.pointerId);
        onScrubEnd();
      }}
      onPointerCancel={onScrubEnd}
      onLostPointerCapture={onScrubEnd}
    >
      <div className="hs-track-bar">
        {segs.map((s, i) => (
          <div key={i} className="hs-track-seg" style={{ left: pct(Math.max(from, s.from)), width: `calc(${pct(Math.min(to, s.to))} - ${pct(Math.max(from, s.from))})`, background: s.color }} />
        ))}
      </div>
      {marks.map((m) => (
        <div key={m.label} className="hs-track-mark" style={{ left: pct(m.t) }}>
          {m.label}
        </div>
      ))}
      <div className="hs-track-ticks">
        {ticks.map((x) => (
          <span key={x} style={{ left: pct(x) }}>
            {x.toString().replace("-", "−")}
          </span>
        ))}
      </div>
      <div className="hs-track-head" style={{ left: pct(Math.min(to, Math.max(from, t))) }} />
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
// Round 15 (AD): the lecture mode's panels. Display only; every number is passed in (lib/ocean).

/** A run's line style as a small picture: colour, dash pattern and width of its curve. */
export function LineSwatch({ color, dash }: { color: string; dash: readonly number[] }) {
  return (
    <svg className="hs-lec-swatch" viewBox="0 0 36 10" aria-hidden="true">
      <line x1="2" y1="5" x2="34" y2="5" stroke={color} strokeWidth="3.4" strokeLinecap="round" strokeDasharray={dash.length ? dash.map((d) => d * 0.75).join(" ") : undefined} />
    </svg>
  );
}

export type LectureRow = {
  color: string;
  dash: readonly number[];
  label: string;
  facts: RunFacts;
  /** At the current time: speed R = |w|, velocity, turns made. */
  speed: number;
  u: number;
  v: number;
  turns: number;
};

/**
 * The scene's key formula, large, over a table of every run's numbers now, with the units. The
 * column the scene is about is highlighted: R = U e^(−kt) (9), T = 2π/|f| (7), v′(0) = −f U (6).
 */
export function LectureNumbers({ L, focus, rows, t }: { L: OL; focus: LectureFocus; rows: LectureRow[]; t: number }) {
  const head =
    focus === "decay" ? (
      <>
        Re&thinsp;λ = −<i>k</i> &nbsp;⇒&nbsp; <i>R</i>(<i>t</i>) = <i>U</i>&thinsp;<i>e</i>
        <sup>−<i>kt</i></sup>
      </>
    ) : focus === "period" ? (
      <>
        |Im&thinsp;λ| = |<i>f</i>|, &nbsp;<i>f</i> = 2Ω sin&thinsp;φ &nbsp;⇒&nbsp; <i>T</i> = 2π&thinsp;/&thinsp;|<i>f</i>|
      </>
    ) : (
      <>
        <i>u</i>′(0) = −<i>k</i>&thinsp;<i>U</i>, &nbsp;<i>v</i>′(0) = −<i>f</i>&thinsp;<i>U</i>
      </>
    );
  const hl = "hs-lec-hl";
  return (
    <div className="hs-card hs-lec-numbers">
      <h3>
        <span>{L.lecFormulaTitle}</span>
        <span>
          <i>U</i> = 1 m/s · {fill(L.lecTableTitle, { t: fixed(t, 2) })}
        </span>
      </h3>
      <div className="hs-lec-head">{head}</div>
      <table>
        <thead>
          <tr>
            <th />
            <th className={hl}>{L.lecColLambda}</th>
            {focus === "direction" ? (
              <>
                <th>{L.lecColPeriod}</th>
                <th>{L.lecColSpeed}</th>
                <th>
                  <i>f</i> (1/h)
                </th>
                <th className={hl}>
                  <i>v</i>′(0) ((m/s)/h)
                </th>
              </>
            ) : (
              <>
                <th className={focus === "period" ? hl : undefined}>{L.lecColPeriod}</th>
                <th className={focus === "decay" ? hl : undefined}>{L.lecColSpeed}</th>
              </>
            )}
            {focus === "period" ? <th>{L.lecColTurns}</th> : <th>{L.lecColVelocity}</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              <td style={{ color: r.color }}>
                <LineSwatch color={r.color} dash={r.dash} />
                <b>{r.label}</b>
              </td>
              <td className={hl}>{eigenPairText(r.facts.re, r.facts.im)}</td>
              {focus === "direction" ? (
                <>
                  <td>{r.facts.period === null ? "—" : fixed(r.facts.period, 2)}</td>
                  <td>{fixed(r.speed, 3)}</td>
                  <td>{signedFixed(r.facts.params.f, 4)}</td>
                  <td className={hl}>{signedFixed(r.facts.dv0, 4)}</td>
                </>
              ) : (
                <>
                  <td className={focus === "period" ? hl : undefined}>{r.facts.period === null ? "—" : fixed(r.facts.period, 2)}</td>
                  <td className={focus === "decay" ? hl : undefined}>
                    {focus === "decay" && r.facts.params.k > 0 ? (
                      <>
                        <i>e</i>
                        <sup>{fixed(-r.facts.params.k * t, 3)}</sup> = {fixed(r.speed, 3)}
                      </>
                    ) : (
                      fixed(r.speed, 3)
                    )}
                  </td>
                </>
              )}
              {focus === "period" ? (
                <td>{fixed(r.turns, 2)}</td>
              ) : (
                <td>
                  ({fixed(r.u, 3)}, {fixed(r.v, 3)})
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const LECTURE_QUESTION_KEYS = {
  slowsDown: "lecQ9",
  turnsFastest: "lecQ7",
  sameDirection: "lecQ6",
} as const;

/**
 * One question per scene; the conclusion stays hidden until it is revealed. The answer gives the
 * conclusion, the formula and the numbers at the scene's mark (lectureAnswer).
 */
export function LectureQuestion({
  L,
  stage,
  answer,
  labelOf,
  onReveal,
  onClose,
}: {
  L: OL;
  stage: QaStage;
  answer: LectureAnswer;
  /** A run's name (its friction or its latitude). */
  labelOf: (i: number) => string;
  onReveal: () => void;
  onClose: () => void;
}) {
  if (stage === "hidden") return null;
  const rows = answer.rows;
  const tm = fixed(answer.t, 0);
  let body: ReactNode = null;
  if (stage === "answer") {
    if (answer.question === "slowsDown") {
      const slow = rows[answer.named[0] ?? 0];
      const still = rows.find((r) => r.params.k === 0) ?? rows[0];
      body = (
        <>
          <p className="hs-lec-concl">{fill(L.lecA9, { k: trimFixed(slow.params.k, 3), u: fixed(still.speed, 3) })}</p>
          <div className="hs-lec-math">
            Re&thinsp;λ = −<i>k</i> &nbsp;⇒&nbsp; <i>R</i>(<i>t</i>) = <i>U</i>&thinsp;<i>e</i>
            <sup>−<i>kt</i></sup>
          </div>
          {rows.map((r, i) => (
            <div key={i} className="hs-lec-math">
              {labelOf(i)}: &nbsp;<i>R</i>({tm} h) ={" "}
              {r.params.k === 0 ? (
                <>
                  <i>U</i> = <strong>{fixed(r.speed, 3)}</strong> m/s
                </>
              ) : (
                <>
                  <i>e</i>
                  <sup>−{trimFixed(r.kt, 3)}</sup> = <strong>{fixed(r.speed, 3)}</strong> m/s
                </>
              )}
            </div>
          ))}
          <p className="hs-lec-note">{fill(L.lecA9Note, { T: rows[0].period === null ? "—" : fixed(rows[0].period, 2) })}</p>
        </>
      );
    } else if (answer.question === "turnsFastest") {
      const fast = answer.named[0] ?? 0;
      body = (
        <>
          <p className="hs-lec-concl">{fill(L.lecA7, { lat: labelOf(fast) })}</p>
          <div className="hs-lec-math">
            <i>T</i> = 2π&thinsp;/&thinsp;|<i>f</i>|, &nbsp;<i>f</i> = 2Ω sin&thinsp;φ
          </div>
          {rows.map((r, i) => (
            <div key={i} className="hs-lec-math">
              {labelOf(i)}: &nbsp;|<i>f</i>| = {fixed(r.im, 4)} h⁻¹, &nbsp;<i>T</i> = <strong>{r.period === null ? "—" : fixed(r.period, 2)}</strong> h
            </div>
          ))}
          <p className="hs-lec-note">{fill(L.lecA7Note, { re: trimFixed(rows[0].re, 3), t: tm, r: fixed(rows[0].speed, 3) })}</p>
        </>
      );
    } else {
      body = (
        <>
          <p className="hs-lec-concl">{fill(L.lecA6, { lam: eigenPairText(rows[0].re, rows[0].im) })}</p>
          <div className="hs-lec-math">
            <i>v</i>′(0) = −<i>f</i>&thinsp;<i>U</i>
          </div>
          {rows.map((r, i) => (
            <div key={i} className="hs-lec-math">
              {labelOf(i)}: &nbsp;<i>f</i> = {signedFixed(r.params.f, 4)} h⁻¹, &nbsp;<i>v</i>′(0) = <strong>{signedFixed(r.dv0, 4)}</strong> (m/s)/h · {L[r.rotation === "clockwise" ? "rotClockwise" : r.rotation === "counterclockwise" ? "rotCounterclockwise" : "rotNone"]} · <i>v</i>({tm} h) ={" "}
              <strong>{signedFixed(r.v, 3)}</strong> m/s
            </div>
          ))}
          <p className="hs-lec-note">{L.lecA6Note}</p>
        </>
      );
    }
  }
  return (
    <div className="hs-lec-question" role="dialog" aria-label={L.qLabel}>
      <small>{L.qLabel}</small>
      <p className="hs-lec-q">{L[LECTURE_QUESTION_KEYS[answer.question]]}</p>
      {body}
      <div className="hs-q-actions">
        {stage === "question" && (
          <button type="button" className="hs-btn hs-primary" onMouseDown={(e) => e.preventDefault()} onClick={onReveal}>
            {L.lecRevealBtn}
          </button>
        )}
        {/* Not "Close (Esc)": in full screen the browser spends Esc on leaving full screen. */}
        <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={onClose}>
          {L.lecCloseBtn}
        </button>
      </div>
    </div>
  );
}
