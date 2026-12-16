"use client";
/**
 * Round 17 (AF): the steady wind of the final slides (2-10). The title is slide 2's question; the
 * water column in 3D (slide 7, turned by dragging, or seen from above as slide 8's hodograph); the
 * surface current and the total flow as slide 10's two numbers; slide 8's table; Q shows the two
 * answers (slides 6 and 9) under the picture, whose canvas gives them the room. Latitude, friction A or a friction profile A(z), the wind and a depth to
 * look at are the variables. The column always shows the top 200 m and the slides' case stays dashed
 * at the same scale, so every slider visibly stretches, turns or scales the spiral.
 */
import { useCallback, useMemo, type Dispatch } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import { cmText, metresText, probeText, rowAngleText, rowDepthText, spiralAnswers, surfaceCardText, totalCardText, windText } from "@/lib/labels-ekman";
import { latitudeText } from "@/lib/labels-ocean";
import { PROFILE_ORDER, type ProfileId } from "@/lib/ocean/ekman";
import { CAMERA_3D, CAMERA_ABOVE, COLUMN_DEPTH, isReference, RANGES, REFERENCE, spiralModel, type EkmanAction, type EkmanState } from "@/lib/ocean/ekman-lab";
import { fixed } from "@/lib/ocean/format";
import { drawColumn } from "./draw3d";
import { noFocus, PlotCanvas, Slider, type Draw } from "./ui";

const PROFILE_KEY: Record<ProfileId, keyof LabelTable["ekman"]> = { constant: "profileConstant", weaker: "profileWeaker", stronger: "profileStronger" };
/** Slide 8's spiral, drawn dashed beside any other case. */
const REFERENCE_MODEL = spiralModel(REFERENCE);
/** Degrees the column turns per pixel dragged. */
const DEG_PER_PX = 0.4;

export function EkmanSpiral({ L, s, dispatch, fs }: { L: LabelTable; s: EkmanState; dispatch: Dispatch<EkmanAction>; fs: number }) {
  const e = L.ekman;
  const o = L.ocean;
  const c = s.controls;
  const { lat, A, wind, profile } = c;
  const model = useMemo(() => spiralModel({ lat, A, wind, profile, probe: 0, H: 100 }), [lat, A, wind, profile]);
  const axisDepth = COLUMN_DEPTH;
  const probe = Math.min(c.probe, axisDepth);
  const ghost = model && REFERENCE_MODEL && !isReference({ lat, A, wind, profile, probe: 0, H: 100 }) ? REFERENCE_MODEL.at : null;
  const above = s.camera.pitch === CAMERA_ABOVE.pitch && s.camera.yaw === CAMERA_ABOVE.yaw;

  const draw = useCallback<Draw>(
    (ctx, w, h) =>
      drawColumn(ctx, w, h, fs, {
        camera: s.camera,
        axisDepth,
        ring: model?.ring ?? 0.05,
        at: model ? model.at : null,
        bottom: axisDepth,
        ghost,
        probe,
        d: model?.d ?? null,
        wind: "steady",
        total: model?.M ?? null,
        labels: {
          wind: e.canvasWind,
          surface: e.canvasSurface,
          total: e.canvasTotal,
          north: e.canvasNorth,
          east: e.canvasEast,
          ring: fill(e.canvasRing, { v: cmText(model?.ring ?? 0.05) }),
          still: null,
          depthTick: (m) => fill(e.canvasDepthTick, { v: fixed(m, 0) }),
          d: model?.d != null ? fill(e.canvasD, { v: metresText(model.d) }) : null,
          empty: model ? null : e.canvasNoSolution,
        },
      }),
    [fs, s.camera, axisDepth, model, ghost, probe, e],
  );
  const onDrag = useCallback((dx: number, dy: number) => dispatch({ type: "orbit", dYaw: -dx * DEG_PER_PX, dPitch: dy * DEG_PER_PX }), [dispatch]);
  const answers = model && s.answer ? spiralAnswers(L, model) : null;
  const left = model !== null && model.surfaceAngle < 0;

  return (
    <>
      <section className="oc-head oc-head-top">
        <div className="oc-headmain">
          <h1>{e.titleSpiral}</h1>
          <ol className="oc-questions">
            <li>
              <b>{fill(e.questionNumber, { n: "1" })}</b> {e.question1}
            </li>
            <li>
              <b>{fill(e.questionNumber, { n: "2" })}</b> {e.question2}
            </li>
          </ol>
        </div>
        <div className="oc-model oc-wide">
          <small>{e.steadyLead}</small>
          <span className="oc-math">{profile === "constant" ? e.steadyEquation : e.steadyEquationProfile}</span>
          <span className="oc-math">{e.steadyConditions}</span>
          {profile === "constant" ? <span className="oc-math">{e.steadyDepth}</span> : null}
          <span className="oc-symbols">{e.steadySymbols}</span>
        </div>
      </section>

      <main className="oc-main oc-main-3d">
        <div className="oc-controls oc-area-ctl">
          <Slider label={o.sliderLat} value={lat} {...RANGES.lat} output={latitudeText(L, lat)} onChange={(v) => dispatch({ type: "controls", patch: { lat: v } })} />
          <Slider
            label={e.sliderWind}
            value={wind}
            {...RANGES.wind}
            output={windText(L, wind)}
            onChange={(v) => dispatch({ type: "controls", patch: { wind: v } })}
          />
          <div className="oc-switch oc-inline" role="group" aria-label={e.profileAria}>
            {PROFILE_ORDER.map((p) => (
              <button onMouseDown={noFocus} key={p} type="button" aria-pressed={p === profile} onClick={() => dispatch({ type: "controls", patch: { profile: p } })}>
                {e[PROFILE_KEY[p]]}
              </button>
            ))}
          </div>
          {profile === "constant" ? (
            <Slider label={e.sliderA} value={A} {...RANGES.A} output={fill(e.valueA, { v: fixed(A, 2) })} onChange={(v) => dispatch({ type: "controls", patch: { A: v } })} />
          ) : (
            <span className="oc-formula">{profile === "weaker" ? e.profileFormulaWeaker : e.profileFormulaStronger}</span>
          )}
        </div>

        <figure className="oc-fig oc-area-fig">
          <div className="oc-figbar">
            <div className="oc-switch" role="group" aria-label={e.cameraAria}>
              <button onMouseDown={noFocus} type="button" aria-pressed={!above} onClick={() => dispatch({ type: "camera", camera: CAMERA_3D })}>
                {e.view3d}
              </button>
              <button onMouseDown={noFocus} type="button" aria-pressed={above} onClick={() => dispatch({ type: "camera", camera: CAMERA_ABOVE })}>
                {e.viewAbove}
              </button>
            </div>
            <Slider
              label={e.sliderDepth}
              value={probe}
              min={0}
              max={axisDepth}
              step={1}
              output={fill(e.valueDepth, { v: String(probe) })}
              onChange={(v) => dispatch({ type: "controls", patch: { probe: v } })}
            />
          </div>
          <PlotCanvas draw={draw} label={e.viewSpiral} onDrag={onDrag} />
          <p className="oc-note">{fill(o.twoSentences, { a: e.note3d, b: e.dragHint })}</p>
          {ghost ? <p className="oc-note">{e.ghostNote}</p> : null}
          {answers ? (
            <div className="oc-answer" aria-live="polite">
              <h2>{e.answerHeading}</h2>
              {answers.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          ) : null}
        </figure>

        <div className="oc-right oc-area-read">
          {model ? (
            <>
              <div className="oc-cards">
                <div className="oc-card oc-teal">
                  <small>{e.cardSurface}</small>
                  <b>{fill(e.angleDeg, { v: fixed(Math.abs(model.surfaceAngle), 1) })}</b>
                  <span>{surfaceCardText(L, model)}</span>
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
              {model.d !== null ? <p className="oc-note">{e.tableNoteConstant}</p> : null}
            </>
          ) : (
            <p className="oc-line">{e.equatorNote}</p>
          )}
        </div>
      </main>

      <footer className="oc-bar">
        <button onMouseDown={noFocus} type="button" className="oc-play" aria-pressed={s.answer} disabled={!model} onClick={() => dispatch({ type: "toggleAnswer" })}>
          {s.answer ? e.answerHide : e.answerShow}
        </button>
        <span className="oc-barnote">{e.tauNote}</span>
      </footer>
    </>
  );
}
