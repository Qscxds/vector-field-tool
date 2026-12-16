"use client";
/**
 * Round 17 (AF), round 18 (AG), round 19 (AH): the steady wind of the final slides (2-10), in three
 * columns: the variables, the water column in 3D (slide 7, turned by dragging, or seen from above as
 * slide 8's hodograph), the numbers. The title is slide 2's question; the surface current and the total
 * flow are slide 10's two numbers; under them slide 8's table; Q shows the two answers (slides 6 and 9).
 * The rotation (with the three worlds as presets), the latitude, the wind, the friction A or a friction
 * profile A(z) and a depth to look at are the variables.
 *
 * What the picture shows of a change: a faster current draws the rings on the sea in (the dark disc stays
 * 5 cm/s), the Ekman depth d moves the edge of the darker water, the mark on the ruler and the arrows
 * themselves, which stand at every fifth of d; the slides' case stays dashed for comparison.
 */
import { useCallback, useEffect, useMemo, useRef, type Dispatch } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import {
  cmText,
  metresText,
  probeText,
  rowAngleText,
  rowDepthText,
  sigText,
  spiralAnswers,
  stressText,
  surfaceCardText,
  timesText,
  totalCardText,
} from "@/lib/labels-ekman";
import { latitudeText } from "@/lib/labels-ocean";
import { COLUMN_DEPTH, DISC_SPEED, rimSpeed } from "@/lib/ocean/column";
import { PROFILE_ORDER, type ProfileId } from "@/lib/ocean/ekman";
import { isReference, RANGES, REFERENCE_MODEL, spiralModel, type EkmanAction, type EkmanState } from "@/lib/ocean/ekman-lab";
import { fixed } from "@/lib/ocean/format";
import { cAbs } from "@/lib/ocean/physics";
import { drawColumn } from "./draw3d";
import { Choice, ColumnBar, RotationControl, useGlide } from "./EkmanParts";
import { Hold, noFocus, PlotCanvas, Slider, type Draw } from "./ui";

const PROFILE_KEY: Record<ProfileId, keyof LabelTable["ekman"]> = { constant: "profileConstant", weaker: "profileWeaker", stronger: "profileStronger" };

export function EkmanSpiral({ L, s, dispatch, fs }: { L: LabelTable; s: EkmanState; dispatch: Dispatch<EkmanAction>; fs: number }) {
  const e = L.ekman;
  const o = L.ocean;
  const { lat, A, wind, spin, profile } = s.controls;
  const model = useMemo(() => spiralModel({ lat, A, wind, profile, spin }), [lat, A, wind, profile, spin]);
  const probe = Math.min(s.controls.probe, COLUMN_DEPTH);
  // The picture glides to new settings; its own words say what it shows on the way.
  const drawn = useGlide(s.controls);
  const shown = useMemo(
    () => (drawn.wind === wind && drawn.spin === spin ? model : spiralModel({ lat, A, wind: drawn.wind, profile, spin: drawn.spin })),
    [drawn.wind, drawn.spin, lat, A, wind, profile, spin, model],
  );
  // The slides' case stays dashed until the picture has arrived on it, not only until the click.
  const dashed = shown && !isReference(drawn) ? REFERENCE_MODEL.at : null;

  const draw = useCallback<Draw>(
    (ctx, w, h) =>
      drawColumn(ctx, w, h, fs, {
        camera: s.camera,
        rim: shown ? rimSpeed(shown.surfaceSpeed) : DISC_SPEED,
        at: shown ? shown.at : null,
        bottom: COLUMN_DEPTH,
        dashed,
        probe,
        d:
          shown && shown.d !== null
            ? {
                depth: shown.d,
                name: fill(e.canvasD, { v: metresText(shown.d) }),
                left: e.canvasDLeft,
                beyond: fill(e.canvasDBeyond, { v: metresText(shown.d) }),
              }
            : null,
        wind: { speed: drawn.wind, blows: true },
        total: shown?.M ?? null,
        turn: lat < 0 ? -1 : 1,
        labels: {
          wind: fill(e.canvasWind, { v: fixed(drawn.wind, 0) }),
          surface: fill(e.canvasSurface, { v: shown ? cmText(shown.surfaceSpeed) : "" }),
          total: fill(e.canvasTotal, { v: shown ? sigText(cAbs(shown.M)) : "" }),
          north: e.canvasNorth,
          east: e.canvasEast,
          unit: e.canvasUnit,
          below: null,
          depthTick: (m) => fill(e.canvasDepthTick, { v: fixed(m, 0) }),
          empty: shown ? null : e.canvasNoSolution,
        },
      }),
    [fs, s.camera, shown, dashed, probe, drawn.wind, lat, e],
  );
  const onDrag = useCallback((dx: number, dy: number) => dispatch({ type: "orbit", dx, dy }), [dispatch]);
  const onZoom = useCallback((factor: number) => dispatch({ type: "zoom", factor }), [dispatch]);
  const answers = model && s.answer ? spiralAnswers(L, model) : null;
  const left = model !== null && model.surfaceAngle < 0;
  // The answers stand at the end of a column that may scroll: opened, they come into view.
  const answerRef = useRef<HTMLDivElement>(null);
  const answered = answers !== null;
  useEffect(() => {
    if (answered) answerRef.current?.scrollIntoView({ block: "nearest" });
  }, [answered]);

  const equation = (constant: boolean) => (
    <>
      <small>{e.steadyLead}</small>
      <span className="oc-math">{constant ? e.steadyEquation : e.steadyEquationProfile}</span>
      <span className="oc-math">{e.steadyConditions}</span>
      {constant ? <span className="oc-math">{e.steadyDepth}</span> : null}
    </>
  );
  const note = (beside: boolean) => (
    <p className="oc-note">{fill(o.twoSentences, { a: beside ? fill(o.twoSentences, { a: e.note3d, b: e.ghostNote }) : e.note3d, b: e.dragHint })}</p>
  );

  return (
    <>
      <section className="oc-headstack">
        <h1>{e.titleSpiral}</h1>
        <ol className="oc-questions">
          <li>
            <b>{fill(e.questionNumber, { n: "1" })}</b> {e.question1}
          </li>
          <li>
            <b>{fill(e.questionNumber, { n: "2" })}</b> {e.question2}
          </li>
        </ol>
        <div className="oc-model oc-row">
          <Hold variants={[equation(true), equation(false)]}>{equation(profile === "constant")}</Hold>
          <span className="oc-symbols oc-wide">{e.steadySymbols}</span>
        </div>
      </section>

      <main className="oc-main oc-main-3d">
        <div className="oc-controls oc-area-ctl">
          <RotationControl L={L} c={s.controls} dispatch={dispatch} per="second" />
          <Slider label={o.sliderLat} value={lat} {...RANGES.lat} output={latitudeText(L, lat)} onChange={(v) => dispatch({ type: "controls", patch: { lat: v } })} />
          <Slider
            label={e.sliderWind}
            value={wind}
            {...RANGES.wind}
            output={fill(e.valueWind, { v: String(wind) })}
            note={stressText(L, wind)}
            onChange={(v) => dispatch({ type: "controls", patch: { wind: v } })}
          />
          <Choice label={e.profileAria} note={profile === "constant" ? null : profile === "weaker" ? e.profileFormulaWeaker : e.profileFormulaStronger}>
            {PROFILE_ORDER.map((p) => (
              <button onMouseDown={noFocus} key={p} type="button" aria-pressed={p === profile} onClick={() => dispatch({ type: "controls", patch: { profile: p } })}>
                {e[PROFILE_KEY[p]]}
              </button>
            ))}
          </Choice>
          {profile === "constant" ? (
            <Slider label={e.sliderA} value={A} {...RANGES.A} output={fill(e.valueA, { v: fixed(A, 2) })} onChange={(v) => dispatch({ type: "controls", patch: { A: v } })} />
          ) : null}
          <Slider
            label={e.sliderDepth}
            value={probe}
            min={0}
            max={COLUMN_DEPTH}
            step={1}
            output={fill(e.valueDepth, { v: String(probe) })}
            onChange={(v) => dispatch({ type: "controls", patch: { probe: v } })}
          />
        </div>

        <figure className="oc-fig oc-area-fig">
          <ColumnBar L={L} camera={s.camera} dispatch={dispatch} />
          <PlotCanvas draw={draw} label={e.viewSpiral} onDrag={onDrag} onZoom={onZoom} />
          <Hold variants={[note(true)]}>{model ? note(dashed !== null) : <p className="oc-note">{e.dragHint}</p>}</Hold>
        </figure>

        <div className="oc-right oc-area-read">
          {model ? (
            <>
              <div className="oc-cards">
                <div className="oc-card oc-teal">
                  <small>{e.cardSurface}</small>
                  <b>{fill(e.angleDeg, { v: fixed(Math.abs(model.surfaceAngle), 1) })}</b>
                  <span>{surfaceCardText(L, model)}</span>
                  <span>{timesText(L, s.controls, model)}</span>
                </div>
                <div className="oc-card oc-rust">
                  <small>{e.cardTotal}</small>
                  <b>{fill(e.angleDeg, { v: fixed(Math.abs(model.transportAngle), 1) })}</b>
                  <span>{totalCardText(L, model)}</span>
                </div>
              </div>
              {model.d !== null ? <p className="oc-line">{fill(e.depthLine, { d: metresText(model.d) })}</p> : null}
              <p className="oc-line oc-probe">{probeText(L, model, probe)}</p>
              <table className="oc-table">
                <caption>{e.tableCaption}</caption>
                <thead>
                  <tr>
                    <th scope="col">{e.colDepth}</th>
                    <th scope="col">{e.colSpeedCm}</th>
                    <th scope="col">{left ? e.colAngleLeft : e.colAngleRight}</th>
                  </tr>
                </thead>
                <tbody>
                  {model.rows.map((r, i) => (
                    <tr key={i}>
                      <th scope="row">{rowDepthText(L, r)}</th>
                      <td>{cmText(r.speed)}</td>
                      <td>{rowAngleText(L, r)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {answers ? (
                <div ref={answerRef} className="oc-answer" aria-live="polite">
                  <h2>{e.answerHeading}</h2>
                  {answers.map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
                </div>
              ) : model.d !== null ? (
                <p className="oc-note">{e.tableNoteConstant}</p>
              ) : null}
            </>
          ) : (
            <p className="oc-line">{e.equatorNote}</p>
          )}
        </div>
      </main>
      <p className="oc-symbols oc-narrow">{e.steadySymbols}</p>

      <footer className="oc-bar">
        <button onMouseDown={noFocus} type="button" className="oc-play" aria-pressed={s.answer} disabled={!model} onClick={() => dispatch({ type: "toggleAnswer" })}>
          {s.answer ? e.answerHide : e.answerShow}
        </button>
        <span className="oc-barnote">{e.tauNote}</span>
      </footer>
    </>
  );
}
