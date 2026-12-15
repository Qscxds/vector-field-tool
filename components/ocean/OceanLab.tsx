"use client";
/**
 * Round 16 (AE): the ocean-current lab at /hurricane, laid out like the course's slides. The title
 * is the experiment's question; the velocity plane (u, v) is on the left; on the right a second
 * picture (eigenvalues, u over time or the buoy's position), the numbers at the current time and,
 * on request, the answer. One clock; keys 1-4 (and the slides' 9, 7, 6), Space, Q, R, F, E / T / P,
 * [ ], arrows and a remote's PageUp / PageDown.
 *
 * Everything shown comes from lib/ocean/experiments (closed forms, pure, tested) and the words from
 * lib/labels' `ocean` section through lib/labels-ocean.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type RefObject } from "react";
import { fill, labels, type LabelTable, type Locale } from "@/lib/labels";
import {
  answerText,
  classText,
  currentName,
  experimentName,
  experimentSub,
  experimentTitle,
  kText,
  lambdaText,
  latitudeText,
  periodText,
} from "@/lib/labels-ocean";
import {
  CHART_ORDER,
  complexBox,
  currentAt,
  currentFacts,
  EXPERIMENT_ORDER,
  EXPERIMENTS,
  experimentCurrents,
  initialOceanState,
  K_MAX,
  K_MIN,
  K_STEP,
  LAT_MAX,
  LAT_MIN,
  oceanKeyCommand,
  oceanQuery,
  oceanReducer,
  positionBox,
  timeBox,
  VELOCITY_BOX,
  type ChartId,
  type Current,
  type ExperimentId,
  type KeyTarget,
  type Tone,
} from "@/lib/ocean/experiments";
import { fixed, trimFixed } from "@/lib/ocean/format";
import { drawEigen, drawPosition, drawTime, drawVelocity, TONE_COLOR, TONE_SHAPE } from "./charts";
import { OC_CSS } from "./styles";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

/** A canvas that fills its box at the device's pixel ratio and redraws whenever `draw` changes. */
function PlotCanvas({ draw, label }: { draw: Draw; label: string }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<{ w: number; h: number } | null>(null);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const measure = () => {
      const r = el.getBoundingClientRect();
      const next = { w: Math.round(r.width), h: Math.round(r.height) };
      setSize((s) => (s && s.w === next.w && s.h === next.h ? s : next));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !size || size.w < 2 || size.h < 2) return;
    const dpr = window.devicePixelRatio || 1;
    const W = Math.round(size.w * dpr);
    const H = Math.round(size.h * dpr);
    if (c.width !== W) c.width = W;
    if (c.height !== H) c.height = H;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    draw(ctx, size.w, size.h);
  }, [size, draw]);

  return (
    <div ref={boxRef} className="oc-canvas">
      <canvas ref={canvasRef} role="img" aria-label={label} />
    </div>
  );
}

/** The marker of a current as a small inline picture (the table's legend). */
function Swatch({ tone }: { tone: Tone }) {
  const color = TONE_COLOR[tone];
  const shape = TONE_SHAPE[tone];
  return (
    <svg viewBox="-10 -10 20 20" aria-hidden="true">
      {shape === "circle" ? <circle r="7" fill={color} /> : shape === "diamond" ? <path d="M0 -9 L9 0 L0 9 L-9 0 Z" fill={color} /> : <rect x="-6.5" y="-6.5" width="13" height="13" fill={color} />}
    </svg>
  );
}

/**
 * A mouse click must not leave the focus on a button: Space would then click that button again
 * instead of playing (the browser's rule for a focused button, which keyTargetOf respects). The click
 * itself still fires; keyboard focus with Tab works as usual.
 */
const noFocus = (e: ReactMouseEvent) => e.preventDefault();
/** A slider dragged with the pointer gives the keys back when released (the arrows step the experiments). */
const releaseFocus = (e: ReactPointerEvent<HTMLInputElement>) => e.currentTarget.blur();

/** Where a key press lands: an editable field keeps every key, a slider its arrows, a button Space and Enter. */
function keyTargetOf(target: EventTarget | null): KeyTarget {
  if (!(target instanceof HTMLElement)) return "none";
  if (target instanceof HTMLInputElement && target.type === "range") return "slider";
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return "text";
  if (tag === "BUTTON" || tag === "A" || target.getAttribute("role") === "button") return "control";
  return "none";
}

/** The root font size in px (every canvas size is in these units). */
function useRootFontPx(ref: RefObject<HTMLElement | null>): number {
  const [fs, setFs] = useState(14);
  useLayoutEffect(() => {
    const read = () => {
      const el = ref.current;
      if (!el) return;
      const v = parseFloat(getComputedStyle(el).fontSize);
      if (Number.isFinite(v) && v > 0) setFs(v);
    };
    read();
    window.addEventListener("resize", read);
    return () => window.removeEventListener("resize", read);
  }, [ref]);
  return fs;
}

const CHART_KEY: Record<ChartId, keyof LabelTable["ocean"]> = { eigen: "chartEigen", time: "chartTime", position: "chartPosition" };
const CHART_NOTE: Record<ChartId, keyof LabelTable["ocean"]> = { eigen: "noteEigen", time: "noteTime", position: "notePosition" };

export function OceanLab({ initialLocale, initialExperiment }: { initialLocale: Locale | null; initialExperiment: ExperimentId }) {
  const [locale, setLocale] = useState<Locale>(initialLocale ?? "en");
  const L = labels(locale);
  const o = L.ocean;
  const [state, dispatch] = useReducer(oceanReducer, initialExperiment, (id: ExperimentId) => initialOceanState(id));
  const rootRef = useRef<HTMLDivElement>(null);
  const fs = useRootFontPx(rootRef);

  const { id, t, playing, chart, controls } = state;
  const exp = EXPERIMENTS[id];
  const currents = useMemo<Current[]>(() => experimentCurrents(id, controls), [id, controls]);
  const facts = useMemo(() => currents.map(currentFacts), [currents]);
  const posBox = useMemo(() => positionBox(currents, exp.end), [currents, exp.end]);
  const answer = useMemo(() => (state.answer ? answerText(L, id) : null), [state.answer, L, id]);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  // The address bar follows the experiment and the language, so a reload comes back to the same place.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", oceanQuery(locale, id));
  }, [locale, id]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cmd = oceanKeyCommand({ key: e.key, ctrl: e.ctrlKey, meta: e.metaKey, alt: e.altKey, repeat: e.repeat, target: keyTargetOf(e.target) });
      if (!cmd) return;
      e.preventDefault();
      if (cmd.type === "fullscreen") toggleFullscreen();
      else dispatch(cmd);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggleFullscreen]);

  // One clock, once per animation frame while playing (a long gap, e.g. a hidden tab, counts as 0.1 s).
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = performance.now();
    const loop = (now: number) => {
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      dispatch({ type: "tick", dt });
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [playing]);

  const velocityAxes = useMemo(() => ({ x: o.axisU, y: o.axisV }), [o]);
  const drawLeft = useCallback<Draw>(
    (ctx, w, h) => drawVelocity(ctx, w, h, fs, { currents, t, box: VELOCITY_BOX, axes: velocityAxes, arrows: id === "hemisphere" }),
    [currents, t, fs, velocityAxes, id],
  );
  const drawRight = useCallback<Draw>(
    (ctx, w, h) => {
      if (chart === "eigen") drawEigen(ctx, w, h, fs, { currents, box: complexBox(id), axes: { x: o.axisRe, y: o.axisIm } });
      else if (chart === "time") drawTime(ctx, w, h, fs, { currents, t, box: timeBox(exp.end), axes: { x: o.axisT, y: o.axisU } });
      else drawPosition(ctx, w, h, fs, { currents, t, box: posBox, axes: { x: o.axisX, y: o.axisY } });
    },
    [chart, currents, t, fs, id, exp.end, posBox, o],
  );

  const atEnd = t >= exp.end;
  const stopped = !playing && exp.pauseAt !== null && t === exp.pauseAt;
  const markLeft = exp.pauseAt === null ? null : exp.pauseAt / exp.end;

  return (
    <div ref={rootRef} className="oc-root">
      <style>{OC_CSS}</style>
      <div className="oc-page">
        <header className="oc-top">
          <div className="oc-brand">
            <b>{o.brand}</b>
            <span>{o.brandSub}</span>
          </div>
          <nav className="oc-tabs" aria-label={o.experimentsAria}>
            {EXPERIMENT_ORDER.map((e) => (
              <button onMouseDown={noFocus} key={e} type="button" className="oc-tab" aria-pressed={e === id} onClick={() => dispatch({ type: "goto", id: e })}>
                <span className="oc-key">{EXPERIMENTS[e].key}</span>
                {experimentName(L, e)}
              </button>
            ))}
          </nav>
          <div className="oc-tools">
            <button onMouseDown={noFocus} type="button" className="oc-link" onClick={() => setLocale(locale === "zh" ? "en" : "zh")}>
              {o.switchLanguage}
            </button>
            <button onMouseDown={noFocus} type="button" className="oc-link" onClick={toggleFullscreen}>
              {o.fullscreen}
            </button>
          </div>
        </header>

        <section className="oc-head">
          <div>
            <h1>{experimentTitle(L, id)}</h1>
            <p className="oc-sub">{fill(o.twoSentences, { a: experimentSub(L, id), b: o.startsEast })}</p>
            {id === "explore" ? (
              <div className="oc-sliders">
                <label className="oc-slider">
                  <span>{o.sliderK}</span>
                  <input
                    type="range"
                    onPointerUp={releaseFocus}
                    min={K_MIN}
                    max={K_MAX}
                    step={K_STEP}
                    value={controls.k}
                    onChange={(e) => dispatch({ type: "controls", k: Number(e.target.value) })}
                  />
                  <output>{fill(o.perHour, { v: kText(controls.k) })}</output>
                </label>
                <label className="oc-slider">
                  <span>{o.sliderLat}</span>
                  <input
                    type="range"
                    onPointerUp={releaseFocus}
                    min={LAT_MIN}
                    max={LAT_MAX}
                    step={1}
                    value={controls.lat}
                    onChange={(e) => dispatch({ type: "controls", lat: Number(e.target.value) })}
                  />
                  <output>{latitudeText(L, controls.lat)}</output>
                </label>
              </div>
            ) : null}
          </div>
          <div className="oc-model">
            <small>{o.modelLead}</small>
            <span className="oc-math">{o.modelEquations}</span>
            <span className="oc-math">{o.modelEigen}</span>
            <span className="oc-math">{o.modelCoriolis}</span>
            <span className="oc-symbols">{o.modelSymbols}</span>
          </div>
        </section>

        <main className="oc-main">
          <figure className="oc-fig">
            <div className="oc-cap">{o.chartVelocity}</div>
            <PlotCanvas draw={drawLeft} label={o.chartVelocity} />
            <p className="oc-note">{id === "hemisphere" ? fill(o.twoSentences, { a: o.noteVelocity, b: o.noteArrows }) : o.noteVelocity}</p>
          </figure>

          <div className="oc-right">
            <figure className="oc-fig">
              <div className="oc-switch" role="group" aria-label={o.chartsAria}>
                {CHART_ORDER.map((c) => (
                  <button onMouseDown={noFocus} key={c} type="button" aria-pressed={c === chart} onClick={() => dispatch({ type: "chart", chart: c })}>
                    {o[CHART_KEY[c]]}
                  </button>
                ))}
              </div>
              <PlotCanvas draw={drawRight} label={o[CHART_KEY[chart]]} />
              <p className="oc-note">{o[CHART_NOTE[chart]]}</p>
            </figure>

            <table className="oc-table">
              <caption>{fill(o.tableAt, { t: fixed(t, 1) })}</caption>
              <thead>
                <tr>
                  <th scope="col">{o.colCurrent}</th>
                  <th scope="col">{o.colLambda}</th>
                  <th scope="col">{o.colPeriod}</th>
                  <th scope="col">{o.colSpeed}</th>
                  <th scope="col">{o.colU}</th>
                  <th scope="col">{o.colV}</th>
                </tr>
              </thead>
              <tbody>
                {currents.map((c, i) => {
                  const s = currentAt(c, t);
                  return (
                    <tr key={i}>
                      <th scope="row">
                        <span className="oc-who">
                          <Swatch tone={c.tone} />
                          {currentName(L, id, c)}
                        </span>
                      </th>
                      <td>{lambdaText(L, facts[i])}</td>
                      <td>{periodText(L, facts[i])}</td>
                      <td>{fixed(s.speed, 3)}</td>
                      <td>{fixed(s.u, 3)}</td>
                      <td>{fixed(s.v, 3)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {id === "explore" ? <p className="oc-class">{classText(L, facts[0])}</p> : null}

            {exp.hasAnswer && answer ? (
              <div className="oc-answer" aria-live="polite">
                <h2>{o.answerHeading}</h2>
                {answer.map((p, i) => (
                  <p key={i}>{p}</p>
                ))}
              </div>
            ) : null}
          </div>
        </main>

        <footer className="oc-bar">
          <button onMouseDown={noFocus} type="button" className="oc-play" onClick={() => dispatch({ type: "togglePlay" })}>
            {playing ? o.pause : atEnd ? o.replay : o.play}
          </button>
          <span className="oc-time">{fill(o.clock, { t: fixed(t, 1) })}</span>
          <span className="oc-status">{stopped ? fill(o.stoppedAt, { t: trimFixed(t, 1) }) : ""}</span>
          <div className="oc-track">
            {markLeft !== null ? (
              <span className="oc-mark" style={{ left: `calc(8px + (100% - 16px) * ${markLeft})` }}>
                {fill(o.hoursValue, { v: String(exp.pauseAt) })}
              </span>
            ) : null}
            <input
              type="range"
              onPointerUp={releaseFocus}
              min={0}
              max={exp.end}
              step={0.1}
              value={t}
              aria-label={o.timelineAria}
              onChange={(e) => dispatch({ type: "seek", t: Number(e.target.value) })}
            />
          </div>
          <span className="oc-end">{fill(o.hoursValue, { v: String(exp.end) })}</span>
          <span className="oc-rate">
            <button onMouseDown={noFocus} type="button" className="oc-btn oc-step" aria-label={o.slower} title={o.slower} onClick={() => dispatch({ type: "rate", faster: false })}>
              −
            </button>
            {fill(o.rate, { r: trimFixed(state.rate, 2) })}
            <button onMouseDown={noFocus} type="button" className="oc-btn oc-step" aria-label={o.faster} title={o.faster} onClick={() => dispatch({ type: "rate", faster: true })}>
              +
            </button>
          </span>
          {exp.hasAnswer ? (
            <button onMouseDown={noFocus} type="button" className="oc-btn" aria-pressed={state.answer} onClick={() => dispatch({ type: "toggleAnswer" })}>
              {state.answer ? o.answerHide : o.answerShow}
            </button>
          ) : null}
          <button onMouseDown={noFocus} type="button" className="oc-btn" onClick={() => dispatch({ type: "restart" })}>
            {o.restart}
          </button>
        </footer>

        <p className="oc-keys">
          <span>{o.keysHint}</span>
          <a href={locale === "zh" ? "/?loc=zh" : "/"}>{o.home}</a>
        </p>
      </div>
    </div>
  );
}
