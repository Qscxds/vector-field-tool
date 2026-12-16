"use client";
/**
 * Round 17 (AF), round 18 (AG): slide 11, the wind stops. A layer of depth H with still water below (or the
 * sea floor, when the sea is tilted) starts from the current the wind left; its modes cos(μ_n z) e^{λ_n t}
 * all turn at the rate f and fade at (2n+1)² k. In three columns: the variables; the water column in 3D at
 * the clock's time (dashed: the current at the stop); the eigenvalues on the line Im λ = −f, the modes'
 * sizes and the slowest mode handed to the simulator's explore experiment.
 *
 * Round 18's variables: the world (its spin is f), how long the wind blew before it stopped (then the
 * clock starts with the wind, at −T) and a tilted sea, the one place where gravity acts: it keeps a
 * current going (dotted) to which the modes fade.
 */
import { useCallback, useMemo, type Dispatch } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import {
  blowNoteText,
  blowText,
  cmText,
  hoursText,
  lambdaHourText,
  lambdaName,
  metresText,
  oneLayerText,
  stopsNoteText,
  stopsSubText,
  stressText,
  tiltNoteText,
  tiltText,
} from "@/lib/labels-ekman";
import { latitudeText } from "@/lib/labels-ocean";
import { ekmanDepth } from "@/lib/ocean/ekman";
import { BLOW_SLIDER, blowFromSlider, blowToSlider, exploreFromStops, RANGES, STOPS_END, stopsModel, type EkmanAction, type EkmanState } from "@/lib/ocean/ekman-lab";
import type { Controls } from "@/lib/ocean/experiments";
import { fixed, trimFixed } from "@/lib/ocean/format";
import { cAbs } from "@/lib/ocean/physics";
import { drawColumn, drawModes } from "./draw3d";
import { ColumnBar, WorldControl } from "./EkmanParts";
import { Hold, noFocus, PlotCanvas, releaseFocus, Slider, type Draw } from "./ui";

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
  const { lat, A, wind, H, world, blow, tilt } = s.controls;
  const model = useMemo(() => stopsModel({ lat, A, wind, H, world, blow, tilt }), [lat, A, wind, H, world, blow, tilt]);
  const t = s.t;
  const { f } = model.params;
  const d = f === 0 ? null : ekmanDepth(A, f);
  const simulator = exploreFromStops(s.controls);
  const blows = t < 0;

  const drawCol = useCallback<Draw>(
    (ctx, w, h) =>
      drawColumn(ctx, w, h, fs, {
        camera: s.camera,
        at: (depth) => model.at(depth, t),
        bottom: H,
        floor: tilt > 0,
        dashed: t !== 0 ? (depth) => model.at(depth, 0) : null,
        dotted: model.slope ? model.slope.at : null,
        tilt,
        d,
        wind: { speed: wind, blows },
        total: null,
        turn: lat < 0 ? -1 : 1,
        labels: {
          wind: blows ? fill(e.canvasWind, { v: String(wind) }) : e.canvasWindStopped,
          surface: fill(e.canvasSurface, { v: cmText(cAbs(model.at(0, t))) }),
          total: "",
          north: e.canvasNorth,
          east: e.canvasEast,
          scale: (v) => fill(e.canvasScale, { v: String(v) }),
          below: tilt > 0 ? e.canvasFloor : e.canvasStill,
          depthTick: (m) => fill(e.canvasDepthTick, { v: fixed(m, 0) }),
          d: d !== null ? fill(e.canvasD, { v: metresText(d) }) : null,
          empty: null,
        },
      }),
    [fs, s.camera, H, model, t, blows, wind, tilt, lat, d, e],
  );
  const drawRight = useCallback<Draw>(
    (ctx, w, h) =>
      drawModes(ctx, w, h, fs, {
        modes: model.modes,
        fh: model.fh,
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
  const onDrag = useCallback((dx: number, dy: number) => dispatch({ type: "orbit", dx, dy }), [dispatch]);
  const onZoom = useCallback((factor: number) => dispatch({ type: "zoom", factor }), [dispatch]);
  const atEnd = t >= STOPS_END;
  const finite = Number.isFinite(blow);
  const symbols = (tilted: boolean) => (tilted ? fill(e.stopsSymbolsTilt, { base: e.stopsSymbols }) : e.stopsSymbols);
  const head = (wind: boolean, tilted: boolean) => (
    <>
      <p className="oc-sub">{stopsSubText(L, wind, tilted)}</p>
      <div className="oc-model oc-row">
        <small>{wind ? e.stopsLeadWind : e.stopsLead}</small>
        <span className="oc-math">{tilted ? e.stopsEquationTilt : e.stopsEquation}</span>
        <span className="oc-math">{wind ? e.stopsConditionsWind : e.stopsConditions}</span>
        <span className="oc-math">{e.stopsEigen}</span>
        <span className="oc-symbols oc-wide">{symbols(tilted)}</span>
      </div>
    </>
  );

  return (
    <>
      <section className="oc-headstack">
        <h1>{e.titleStops}</h1>
        <Hold variants={[head(false, false), head(true, false), head(false, true), head(true, true)]}>{head(finite, tilt > 0)}</Hold>
      </section>

      <main className="oc-main oc-main-3d">
        <div className="oc-controls oc-area-ctl">
          <WorldControl L={L} c={s.controls} dispatch={dispatch} flat={false} />
          <Slider label={e.sliderLatitude} value={lat} {...RANGES.lat} output={latitudeText(L, lat)} onChange={(v) => dispatch({ type: "controls", patch: { lat: v } })} />
          <Slider label={e.sliderA} value={A} {...RANGES.A} output={fill(e.valueA, { v: fixed(A, 2) })} onChange={(v) => dispatch({ type: "controls", patch: { A: v } })} />
          <Slider label={e.sliderH} value={H} {...RANGES.H} output={fill(e.valueDepth, { v: String(H) })} onChange={(v) => dispatch({ type: "controls", patch: { H: v } })} />
          <Slider
            label={e.sliderWindSpeed}
            value={wind}
            {...RANGES.wind}
            output={fill(e.valueWind, { v: String(wind) })}
            note={stressText(L, wind)}
            onChange={(v) => dispatch({ type: "controls", patch: { wind: v } })}
          />
          <Slider
            label={e.sliderBlow}
            value={blowToSlider(blow)}
            {...BLOW_SLIDER}
            output={blowText(L, blow)}
            note={blowNoteText(L, model)}
            onChange={(v) => dispatch({ type: "controls", patch: { blow: blowFromSlider(v) } })}
          />
          <Slider
            label={e.sliderTilt}
            value={tilt}
            {...RANGES.tilt}
            output={tiltText(L, tilt)}
            note={tiltNoteText(L, model)}
            onChange={(v) => dispatch({ type: "controls", patch: { tilt: v } })}
          />
        </div>

        <figure className="oc-fig oc-area-fig">
          <ColumnBar L={L} camera={s.camera} dispatch={dispatch} />
          <PlotCanvas draw={drawCol} label={e.viewStops} onDrag={onDrag} onZoom={onZoom} />
          <p className="oc-note">{fill(o.twoSentences, { a: stopsNoteText(L), b: e.dragHint })}</p>
        </figure>

        <div className="oc-right oc-area-read">
          <figure className="oc-fig">
            <div className="oc-cap oc-plain">{e.chartModes}</div>
            <PlotCanvas draw={drawRight} label={e.chartModes} />
            <p className="oc-note">{e.noteModes}</p>
          </figure>
          <table className="oc-table">
            <caption>{fill(o.tableAt, { t: fixed(t, 1) })}</caption>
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
              {model.slope ? (
                <tr>
                  <th scope="row">{e.rowTilt}</th>
                  <td>—</td>
                  <td>{e.fadesNever}</td>
                  <td>{cmText(model.slope.surfaceSpeed)}</td>
                </tr>
              ) : null}
            </tbody>
          </table>
          <p className="oc-line">{oneLayerText(L, model)}</p>
          {simulator ? (
            <p className="oc-line">
              <button onMouseDown={noFocus} type="button" className="oc-btn" onClick={() => onOpenSimulator(simulator)}>
                {e.openSimulator}
              </button>
            </p>
          ) : (
            <p className="oc-note">{world === "earth" ? e.simulatorOutOfRange : e.simulatorEarthOnly}</p>
          )}
        </div>
      </main>
      <p className="oc-symbols oc-narrow">{symbols(tilt > 0)}</p>

      <footer className="oc-bar">
        <button onMouseDown={noFocus} type="button" className="oc-play" onClick={() => dispatch({ type: "togglePlay" })}>
          {s.playing ? o.pause : atEnd ? o.replay : o.play}
        </button>
        <span className="oc-time">{fill(o.clock, { t: fixed(t, 1) })}</span>
        <div className="oc-track">
          {finite ? (
            <span className="oc-mark" style={{ left: `calc(8px + (100% - 16px) * ${-model.start / (STOPS_END - model.start)})` }}>
              {e.markStop}
            </span>
          ) : null}
          <input
            type="range"
            onPointerUp={releaseFocus}
            min={model.start}
            max={STOPS_END}
            step={0.1}
            value={t}
            aria-label={o.timelineAria}
            onChange={(ev) => dispatch({ type: "seek", t: Number(ev.target.value) })}
          />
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
