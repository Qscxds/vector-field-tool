"use client";
/**
 * Round 17 (AF): slide 11, the wind stops. A layer of depth H with still water below starts from the
 * current the wind left; its modes cos(μ_n z) e^{λ_n t} all turn at the rate f and fade at (2n+1)² k.
 * The column in 3D at the clock's time (dashed: the start) with the modes' sizes under it, the
 * eigenvalues on the line Im λ = −f, and the slowest mode handed to the simulator's explore experiment. The column
 * always shows the top 200 m (still water below H) and the eigenvalues have fixed axes per hour, so
 * H, A, the latitude and the wind visibly move what is drawn.
 */
import { useCallback, useMemo, type Dispatch } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import { cmText, hoursText, lambdaHourText, lambdaName, metresText, oneLayerText, windText } from "@/lib/labels-ekman";
import { latitudeText } from "@/lib/labels-ocean";
import { coriolisSI, ekmanDepth } from "@/lib/ocean/ekman";
import { CAMERA_3D, CAMERA_ABOVE, COLUMN_DEPTH, exploreFromStops, RANGES, STOPS_END, stopsModel, type EkmanAction, type EkmanState } from "@/lib/ocean/ekman-lab";
import type { Controls } from "@/lib/ocean/experiments";
import { fixed, trimFixed } from "@/lib/ocean/format";
import { drawColumn, drawModes } from "./draw3d";
import { noFocus, PlotCanvas, releaseFocus, Slider, type Draw } from "./ui";

const DEG_PER_PX = 0.4;

export function WindStops({
  L,
  s,
  dispatch,
  fs,
  onOpenSimulator,
}: {
  L: LabelTable;
  s: EkmanState;
  dispatch: Dispatch<EkmanAction>;
  fs: number;
  onOpenSimulator: (c: Controls) => void;
}) {
  const e = L.ekman;
  const o = L.ocean;
  const { lat, A, wind, H } = s.controls;
  const model = useMemo(() => stopsModel({ lat, A, wind, H, profile: "constant", probe: 0 }), [lat, A, wind, H]);
  const t = s.t;
  const f = coriolisSI(lat);
  const d = f === 0 ? null : ekmanDepth(A, f);
  const simulator = exploreFromStops(s.controls);
  const above = s.camera.pitch === CAMERA_ABOVE.pitch && s.camera.yaw === CAMERA_ABOVE.yaw;

  const drawCol = useCallback<Draw>(
    (ctx, w, h) =>
      drawColumn(ctx, w, h, fs, {
        camera: s.camera,
        axisDepth: COLUMN_DEPTH,
        ring: model.ring,
        at: (depth) => model.at(depth, t),
        bottom: H,
        ghost: t > 0 ? (depth) => model.at(depth, 0) : null,
        d,
        wind: "stopped",
        total: null,
        labels: {
          wind: e.canvasWindStopped,
          surface: e.canvasSurface,
          total: e.canvasTotal,
          north: e.canvasNorth,
          east: e.canvasEast,
          ring: fill(e.canvasRing, { v: cmText(model.ring) }),
          still: e.canvasStill,
          depthTick: (m) => fill(e.canvasDepthTick, { v: fixed(m, 0) }),
          d: d !== null ? fill(e.canvasD, { v: metresText(d) }) : null,
          empty: null,
        },
      }),
    [fs, s.camera, H, model, t, d, e],
  );
  const drawRight = useCallback<Draw>(
    (ctx, w, h) =>
      drawModes(ctx, w, h, fs, {
        modes: model.modes,
        fh: model.fh,
        kh: model.kh,
        labels: {
          stable: e.canvasStable,
          grows: e.canvasGrows,
          re: e.canvasReLambda,
          im: e.canvasImLambda,
          minusF: e.canvasMinusF,
          lambda: (n) => lambdaName(L, n),
          tick: (m) => (m === 1 ? e.tickK : fill(e.tickMk, { m: String(m) })),
        },
      }),
    [fs, model, e, L],
  );
  const onDrag = useCallback((dx: number, dy: number) => dispatch({ type: "orbit", dYaw: -dx * DEG_PER_PX, dPitch: dy * DEG_PER_PX }), [dispatch]);
  const atEnd = t >= STOPS_END;

  return (
    <>
      <section className="oc-head oc-head-top">
        <div className="oc-headmain">
          <h1>{e.titleStops}</h1>
          <p className="oc-sub">{e.subStops}</p>
        </div>
        <div className="oc-model oc-wide">
          <small>{e.stopsLead}</small>
          <span className="oc-math">{e.stopsEquation}</span>
          <span className="oc-math">{e.stopsConditions}</span>
          <span className="oc-math">{e.stopsEigen}</span>
          <span className="oc-symbols">{e.stopsSymbols}</span>
        </div>
      </section>

      <main className="oc-main oc-main-3d">
        <div className="oc-controls oc-area-ctl">
          <Slider label={e.sliderLatitude} value={lat} {...RANGES.lat} output={latitudeText(L, lat)} onChange={(v) => dispatch({ type: "controls", patch: { lat: v } })} />
          <Slider label={e.sliderA} value={A} {...RANGES.A} output={fill(e.valueA, { v: fixed(A, 2) })} onChange={(v) => dispatch({ type: "controls", patch: { A: v } })} />
          <Slider label={e.sliderH} value={H} {...RANGES.H} output={fill(e.valueDepth, { v: String(H) })} onChange={(v) => dispatch({ type: "controls", patch: { H: v } })} />
          <Slider
            label={e.sliderWind}
            value={wind}
            {...RANGES.wind}
            output={windText(L, wind)}
            onChange={(v) => dispatch({ type: "controls", patch: { wind: v } })}
          />
        </div>

        <figure className="oc-fig oc-area-fig">
          <div className="oc-figbar">
            <div className="oc-cap">{e.viewStops}</div>
            {/* The camera is shared with the spiral view: "from above" there must be undoable here. */}
            <div className="oc-switch" role="group" aria-label={e.cameraAria}>
              <button onMouseDown={noFocus} type="button" aria-pressed={!above} onClick={() => dispatch({ type: "camera", camera: CAMERA_3D })}>
                {e.view3d}
              </button>
              <button onMouseDown={noFocus} type="button" aria-pressed={above} onClick={() => dispatch({ type: "camera", camera: CAMERA_ABOVE })}>
                {e.viewAbove}
              </button>
            </div>
          </div>
          <PlotCanvas draw={drawCol} label={e.viewStops} onDrag={onDrag} />
          <p className="oc-note">{fill(o.twoSentences, { a: e.noteStops3d, b: e.dragHint })}</p>
          <table className="oc-table">
            <caption>{fill(e.modeTableCaption, { t: fixed(t, 1) })}</caption>
            <thead>
              <tr>
                <th scope="col">{e.colMode}</th>
                <th scope="col">{e.colLambdaHour}</th>
                <th scope="col">{e.colFades}</th>
                <th scope="col">{e.colSize}</th>
              </tr>
            </thead>
            <tbody>
              {model.modes.map((m) => (
                <tr key={m.n}>
                  <th scope="row">{fill(e.modeName, { n: String(m.n) })}</th>
                  <td>{lambdaHourText(L, m.lambda)}</td>
                  <td>{hoursText(L, m.efold)}</td>
                  <td>{cmText(model.amplitude(m.n, t))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </figure>

        <div className="oc-right oc-area-read">
          <figure className="oc-fig">
            <div className="oc-cap">{e.chartModes}</div>
            <PlotCanvas draw={drawRight} label={e.chartModes} />
            <p className="oc-note">{e.noteModes}</p>
          </figure>
          <p className="oc-line">{oneLayerText(L, model)}</p>
          {simulator ? (
            <p className="oc-line">
              <button onMouseDown={noFocus} type="button" className="oc-btn" onClick={() => onOpenSimulator(simulator)}>
                {e.openSimulator}
              </button>
            </p>
          ) : (
            <p className="oc-note">{e.simulatorOutOfRange}</p>
          )}
        </div>
      </main>

      <footer className="oc-bar">
        <button onMouseDown={noFocus} type="button" className="oc-play" onClick={() => dispatch({ type: "togglePlay" })}>
          {s.playing ? o.pause : atEnd ? o.replay : o.play}
        </button>
        <span className="oc-time">{fill(o.clock, { t: fixed(t, 1) })}</span>
        <div className="oc-track">
          <input type="range" onPointerUp={releaseFocus} min={0} max={STOPS_END} step={0.1} value={t} aria-label={o.timelineAria} onChange={(ev) => dispatch({ type: "seek", t: Number(ev.target.value) })} />
        </div>
        <span className="oc-end">{fill(o.hoursValue, { v: String(STOPS_END) })}</span>
        <span className="oc-rate">
          <button onMouseDown={noFocus} type="button" className="oc-btn oc-step" aria-label={o.slower} title={o.slower} onClick={() => dispatch({ type: "rate", faster: false })}>
            −
          </button>
          {fill(o.rate, { r: trimFixed(s.rate, 2) })}
          <button onMouseDown={noFocus} type="button" className="oc-btn oc-step" aria-label={o.faster} title={o.faster} onClick={() => dispatch({ type: "rate", faster: true })}>
            +
          </button>
        </span>
        <button onMouseDown={noFocus} type="button" className="oc-btn" onClick={() => dispatch({ type: "restart" })}>
          {o.restart}
        </button>
      </footer>
    </>
  );
}
