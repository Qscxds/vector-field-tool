"use client";
/**
 * Round 15 (AD): the simulator's lecture mode, /hurricane?loc=en&mode=lecture&scene=9. Three scenes
 * of the presentation in the order 9 -> 7 -> 6, mathematics first: one velocity phase portrait for
 * every run of the comparison (one clock, one scale, one start (1, 0) m/s), the eigenvalues in the
 * complex plane, the scene's key formula, a table of the numbers with their units, and the sea as a
 * small strip of windows at one map scale (S folds it).
 *
 * Every rule of the presenter's controls is lib/ocean/lecture (pure, tested): entering a scene sets
 * t = 0 and pauses; the clock stops EXACTLY at 24 / 24 / 6 h and goes on with Space; Q asks (and
 * pauses), Q again reveals; a scene change or R clears the trails and the question. This file owns
 * only the animation frame, the canvases and the particles.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fill, labels, type Locale } from "@/lib/labels";
import { closeUpCamera, unionCamera, viewBounds, type Camera } from "@/lib/ocean/camera";
import { eigenPairText, fixed, signedFixed, trimFixed } from "@/lib/ocean/format";
import {
  baseScene,
  initialLectureState,
  lectureAnswer,
  lectureIndex,
  lectureKeyCommand,
  lectureQuery,
  lectureReducer,
  lectureRuns,
  lectureScene,
  LECTURE_ORDER,
  runFacts,
  speedAt,
  turnsAt,
  type KeyTarget,
  type LectureAction,
  type LectureKey,
  type LectureState,
  type RunFacts,
} from "@/lib/ocean/lecture";
import { advectParticles, createParticles, scatterParticles, type Particles } from "@/lib/ocean/particles";
import { cellCount, freeBuoyState } from "@/lib/ocean/run";
import { RUN_COLORS } from "@/lib/ocean/scenes";
import { prepareRun, type PreparedRun } from "@/lib/ocean/simulation";
import { drawLectureComplex, drawLecturePhase, LINE_DASHES, MARKERS, type Series } from "./draw-math";
import { drawOceanTop, drawParticles, fitCanvas, type TrackPoint } from "./draw-ocean";
import { LectureNumbers, LectureQuestion, LineSwatch, Timeline, latitudeText, type LectureRow, type OL } from "./panels";
import { HS_CSS, LECTURE_CSS } from "./styles";

/** Samples of each run's history over the timeline (fixed times, so curves do not shimmer). */
const HISTORY_MAX = 1200;
/** Half the range of the phase portrait's axes, m/s: every lecture run starts at |w| = 1. */
const PHASE_RANGE = 1.25;
/** The sea windows' narrowest half-width, km: a 60° N circle (radius 7.9 km) still fills a good part of its window. */
const SEA_MIN_HALF_WIDTH = 12;

type SeaCanvases = { trail: HTMLCanvasElement | null; top: HTMLCanvasElement | null };

type Live = {
  key: LectureKey;
  runs: PreparedRun[];
  facts: RunFacts[];
  labels: string[];
  seaOpen: boolean;
  fontPx: number;
  L: OL;
};

function newSeries(): Series & { x: Float64Array; y: Float64Array } {
  return {
    t: new Float64Array(HISTORY_MAX),
    u: new Float64Array(HISTORY_MAX),
    v: new Float64Array(HISTORY_MAX),
    x: new Float64Array(HISTORY_MAX),
    y: new Float64Array(HISTORY_MAX),
    n: 0,
  };
}

/** Where a key press lands: an editable field keeps every key, a focused button keeps Space and Enter. */
function keyTargetOf(target: EventTarget | null): KeyTarget {
  if (!(target instanceof HTMLElement)) return "none";
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return "text";
  if (tag === "BUTTON" || tag === "A" || target.getAttribute("role") === "button") return "control";
  return "none";
}

/** A run's name in this scene: its friction in 9, its latitude otherwise. */
function runLabel(L: OL, key: LectureKey, f: RunFacts): string {
  return key === "9" ? fill(L.lecRunK, { k: trimFixed(f.params.k, 3) }) : latitudeText(L, f.spec.lat);
}

function listText(L: OL, items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(L.lecListSep)} ${L.lecAnd} ${items[items.length - 1]}`;
}

export function LectureSimulator({ initialLocale, initialScene }: { initialLocale: Locale | null; initialScene: LectureKey }) {
  const [locale, setLocale] = useState<Locale>(initialLocale ?? "en");
  const L = labels(locale).ocean;
  const [ready, setReady] = useState(false);
  const stateRef = useRef<LectureState>(initialLectureState(initialScene));
  const [view, setView] = useState<LectureState>(stateRef.current);
  const [seaOpen, setSeaOpen] = useState(true);
  const [stage, setStage] = useState({ w: 1280, h: 720 });
  const key = view.key;
  const scene = lectureScene(key);

  const runs = useMemo(() => (ready ? lectureRuns(key).map((spec) => prepareRun(spec)) : []), [ready, key]);
  const facts = useMemo(() => lectureRuns(key).map(runFacts), [key]);
  const runNames = facts.map((f) => runLabel(L, key, f));
  const answer = useMemo(() => lectureAnswer(key), [key]);
  const fontPx = stage.w * 0.0105;

  const live = useRef<Live | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const phaseRef = useRef<HTMLCanvasElement | null>(null);
  const complexRef = useRef<HTMLCanvasElement | null>(null);
  const seaRefs = useRef<SeaCanvases[]>([]);
  const particlesRef = useRef<(Particles | null)[]>([]);
  const fieldsRef = useRef<Float32Array[]>([]);
  const historyRef = useRef(Array.from({ length: 3 }, newSeries));
  const scrubRef = useRef(false);
  const pushedRef = useRef<LectureState>(stateRef.current);

  const dispatch = useCallback((a: LectureAction) => {
    const next = lectureReducer(stateRef.current, a);
    if (next === stateRef.current) return;
    stateRef.current = next;
    pushedRef.current = next;
    setView(next);
  }, []);

  useEffect(() => setReady(true), []);

  // The 16:9 stage, fitted to the window.
  useEffect(() => {
    const fit = () => {
      const w = Math.min(window.innerWidth, (window.innerHeight * 16) / 9);
      setStage({ w, h: (w * 9) / 16 });
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale === "zh" ? "zh-CN" : "en";
  }, [locale]);

  // The address bar follows the scene and the language, so a reload comes back to the same step.
  useEffect(() => {
    window.history.replaceState(window.history.state, "", lectureQuery(locale, key));
  }, [locale, key]);

  useLayoutEffect(() => {
    live.current = { key, runs, facts, labels: runNames, seaOpen, fontPx, L };
  });

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
  }, []);

  // The keyboard: a presentation remote (PageDown / PageUp, arrows) or the laptop.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const cmd = lectureKeyCommand({ key: e.key, ctrl: e.ctrlKey, meta: e.metaKey, alt: e.altKey, repeat: e.repeat, target: keyTargetOf(e.target) });
      if (!cmd) return;
      e.preventDefault();
      if (cmd.type === "fullscreen") toggleFullscreen();
      else if (cmd.type === "toggleSea") setSeaOpen((o) => !o);
      else dispatch(cmd);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [dispatch, toggleFullscreen]);

  // One clock for every picture, once per animation frame.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastSnap = 0;
    let epoch = -1;
    let seaCam: { key: string; cam: Camera } | null = null;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const lv = live.current;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;
      if (!lv || lv.runs.length === 0) return;

      // The clock (stops by itself exactly at the scene's mark).
      let s = stateRef.current;
      if (s.playing && !scrubRef.current) {
        const next = lectureReducer(s, { type: "tick", dt });
        stateRef.current = next;
        if (next.playing !== s.playing) {
          pushedRef.current = next;
          setView(next);
          lastSnap = now;
        }
        s = next;
      }
      if (s !== pushedRef.current && now - lastSnap > 90) {
        pushedRef.current = s;
        setView(s);
        lastSnap = now;
      }
      if (s.key !== lv.key) return; // the new scene's runs arrive with the next render

      // A fresh start (scene, reset, replay): no old particles or trails.
      if (s.epoch !== epoch) {
        epoch = s.epoch;
        particlesRef.current = [];
        for (const c of seaRefs.current) c?.trail?.getContext("2d")?.clearRect(0, 0, c.trail.width, c.trail.height);
      }
      const t = s.t;
      const sc = lectureScene(s.key);
      const fs = lv.fontPx;

      // Histories on a fixed grid of times (no shimmer), plus "now".
      const histories = historyRef.current;
      const step = sc.end / (HISTORY_MAX - 2);
      lv.runs.forEach((run, i) => {
        const hs = histories[i];
        let n = 0;
        for (let j = 0; j * step < t && n < HISTORY_MAX - 1; j++) {
          const b = run.buoyAt(j * step);
          hs.t[n] = j * step;
          hs.u[n] = b.u;
          hs.v[n] = b.v;
          hs.x[n] = b.x;
          hs.y[n] = b.y;
          n++;
        }
        const b = run.buoyAt(t);
        hs.t[n] = t;
        hs.u[n] = b.u;
        hs.v[n] = b.v;
        hs.x[n] = b.x;
        hs.y[n] = b.y;
        hs.n = n + 1;
      });

      const phase = phaseRef.current && fitCanvas(phaseRef.current);
      if (phase) {
        drawLecturePhase(phase.ctx, phase.w, phase.h, {
          runs: lv.runs.map((run, i) => {
            const f = lv.facts[i];
            const hs = histories[i];
            const r = speedAt(f.params, t);
            const label = sc.focus === "period" ? `${lv.labels[i]} · ${fill(lv.L.compareTurns, { n: fixed(turnsAt(f.params, t), 2) })}` : lv.labels[i];
            return {
              color: RUN_COLORS[i],
              dash: LINE_DASHES[i],
              marker: MARKERS[i],
              label,
              history: hs,
              now: { u: hs.u[hs.n - 1], v: hs.v[hs.n - 1] },
              ring: sc.focus === "decay" ? { r, label: fill(lv.L.lecRing, { r: fixed(r, 3) }) } : null,
              tangent: sc.focus === "direction" ? { du: f.du0, dv: f.dv0, label: fill(lv.L.lecTangent, { d: signedFixed(f.dv0, 4) }) } : null,
            };
          }),
          range: PHASE_RANGE,
          start: { u: 1, v: 0, label: lv.L.lecStart },
          axisU: lv.L.phaseAxisU,
          axisV: lv.L.phaseAxisV,
          clock: `t = ${fixed(t, 2)} h`,
          fontPx: fs,
        });
      }

      const cx = complexRef.current && fitCanvas(complexRef.current);
      if (cx) {
        const f0 = lv.facts[0];
        const shared = sc.focus === "direction" && lv.facts.every((f) => f.re === f0.re && f.im === f0.im);
        drawLectureComplex(cx.ctx, cx.w, cx.h, {
          runs: lv.facts.map((f, i) => ({
            color: RUN_COLORS[i],
            marker: MARKERS[i],
            re: f.re,
            im: f.im,
            label:
              sc.focus === "decay"
                ? fill(lv.L.lecBracketRe, { re: trimFixed(f.re, 3) })
                : sc.focus === "period"
                  ? `${lv.labels[i]}: ${fill(lv.L.lecBracketIm, { f: fixed(f.im, 4) })}`
                  : `${lv.labels[i]}: λ = ${eigenPairText(f.re, f.im)}`,
          })),
          focus: sc.focus,
          axisRe: lv.L.complexRe,
          axisIm: lv.L.complexIm,
          stable: lv.L.complexStable,
          unstable: lv.L.complexUnstable,
          shared: shared ? fill(lv.L.lecSameEigen, { lam: eigenPairText(f0.re, f0.im) }) : null,
          fontPx: fs,
        });
      }

      // The sea: one window per run, every window at the same map scale.
      if (lv.seaOpen) {
        lv.runs.forEach((run, i) => {
          const cv = seaRefs.current[i];
          if (!cv || !cv.trail || !cv.top) return;
          const trail = fitCanvas(cv.trail);
          const top = fitCanvas(cv.top);
          if (!trail || !top) return;
          const { w, h } = top;
          const camKey = `${s.key}:${w}x${h}`;
          if (!seaCam || seaCam.key !== camKey) {
            const cams = lv.runs.map((r) => {
              const b = r.buoyAt(0);
              return closeUpCamera(b.x, b.y, b.u, b.v, r.params.f, sc.end, w / h, SEA_MIN_HALF_WIDTH);
            });
            seaCam = { key: camKey, cam: unionCamera(cams, w / h) };
          }
          const cam = seaCam.cam;
          const cells2 = 2 * cellCount(run.grid);
          let field = fieldsRef.current[i];
          if (!field || field.length !== cells2) field = fieldsRef.current[i] = new Float32Array(cells2);
          run.fieldAt(t, field);
          const bounds = viewBounds(cam, w, h);
          let ps = particlesRef.current[i];
          const wanted = Math.round(Math.min(4000, Math.max(500, (w * h) / 60)));
          if (!ps || (trail.resized && Math.abs(wanted - ps.n) > 0.2 * ps.n)) {
            ps = particlesRef.current[i] = createParticles(wanted, 7919 * (i + 1));
            scatterParticles(ps, bounds);
            trail.ctx.clearRect(0, 0, w, h);
          }
          // True speed (boost 1): the windows only illustrate, and the buoy beside them moves at its true speed.
          advectParticles(ps, field, run.grid, s.rate * dt, 1, dt, bounds);
          drawParticles(trail.ctx, w, h, ps, cam, trail.resized ? 0 : Math.pow(0.962, dt * 60));
          const hs = histories[i];
          const track: TrackPoint[] = [];
          for (let j = 0; j < hs.n; j++) track.push({ x: hs.x[j], y: hs.y[j], after: true });
          const nowB = run.buoyAt(t);
          drawOceanTop(top.ctx, w, h, {
            t,
            camera: cam,
            storm: null,
            buoy: nowB,
            buoyColor: RUN_COLORS[i],
            track,
            release: { x: 0, y: 0 },
            releaseLabel: lv.L.releaseLabel,
            stormLabel: "",
            stormDistanceLabel: () => "",
            velocityLabel: "",
            forceLabel: "",
            arrowPerMs: Math.min(w, h) * 0.22,
            arrowPerForce: 0,
            showScale: true,
            northLabel: lv.L.northArrow,
            fontPx: fs * 0.72,
            showDisplacement: false,
          });
        });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  // Panels from the React copy of the state (about 10 times a second while the clock runs).
  const t = view.t;
  // The closed form (what a free run's buoyAt returns), so the numbers are right before the runs exist.
  const rows: LectureRow[] = facts.map((f, i) => {
    const b = freeBuoyState(f.params, t);
    return {
      color: RUN_COLORS[i],
      dash: LINE_DASHES[i],
      label: runNames[i],
      facts: f,
      speed: speedAt(f.params, t),
      u: b.u,
      v: b.v,
      turns: turnsAt(f.params, t),
    };
  });
  const base = baseScene(key);
  const kText = trimFixed(base.controls.k, 3);
  const titleKey = key === "9" ? "lecTitle9" : key === "7" ? "lecTitle7" : "lecTitle6";
  const sub =
    key === "9"
      ? fill(L.lecSub9, { lat: latitudeText(L, base.controls.lat), k: kText })
      : fill(key === "7" ? L.lecSub7 : L.lecSub6, { lats: listText(L, facts.map((f) => latitudeText(L, f.spec.lat))), k: kText });
  const index = lectureIndex(key);
  const status = view.playing
    ? ""
    : t === 0
      ? L.lecStatusStart
      : t >= scene.end
        ? L.lecStatusEnd
        : t === scene.pauseAt
          ? fill(L.lecStatusMark, { t: fixed(scene.pauseAt, 0) })
          : L.lecStatusPaused;
  const qButton = view.qa === "hidden" ? L.lecQuestionBtn : view.qa === "question" ? L.lecRevealBtn : L.lecHideBtn;
  const shortKey = (k: LectureKey) => (k === "9" ? L.lecShort9 : k === "7" ? L.lecShort7 : L.lecShort6);
  const noFocus = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="hs-root" ref={rootRef}>
      <style>{HS_CSS + LECTURE_CSS}</style>
      <div className="hs-stage hs-lec" style={{ width: stage.w, height: stage.h, fontSize: fontPx }}>
        <header className="hs-top">
          <div className="hs-brand">
            <span>◉</span> {L.title}
            <span className="hs-lec-badge">{L.lecBadge}</span>
          </div>
          <div className="hs-scene-title">
            <b>
              <span className="hs-lec-step">{fill(L.lecStep, { n: index + 1, total: LECTURE_ORDER.length })}</span>
              {key} · {L[titleKey]}
            </b>
            <small>{sub}</small>
          </div>
          <div className="hs-top-actions">
            <a className="hs-link" href={locale === "zh" ? "/hurricane?loc=zh" : "/hurricane"}>
              {L.lecExit}
            </a>
            <button type="button" className="hs-btn" onMouseDown={noFocus} onClick={() => setLocale(locale === "zh" ? "en" : "zh")}>
              {L.switchLanguage}
            </button>
            <button type="button" className="hs-btn" onMouseDown={noFocus} onClick={toggleFullscreen}>
              {L.fullscreenButton}
            </button>
          </div>
        </header>

        <main className="hs-lec-main">
          <section className="hs-lec-left" aria-label={L.phaseTitle}>
            <div className="hs-card hs-canvas-card">
              <h3>
                <span>{L.phaseTitle} (u, v)</span>
                <span className="hs-lec-eq">
                  <i>u</i>′ = <i>f</i>&thinsp;<i>v</i> − <i>k</i>&thinsp;<i>u</i>, &nbsp;<i>v</i>′ = −<i>f</i>&thinsp;<i>u</i> − <i>k</i>&thinsp;<i>v</i>
                </span>
              </h3>
              <div className="hs-canvas-box">
                <canvas ref={phaseRef} />
              </div>
              <div className="hs-lec-symbols">{L.lecSymbols}</div>
            </div>
          </section>

          <section className="hs-lec-right" aria-label={L.mathWorld}>
            <div className="hs-card hs-canvas-card hs-lec-complex">
              <h3>
                <span>{L.complexTitle}</span>
                <span>λ = −k ± f i</span>
              </h3>
              <div className="hs-canvas-box">
                <canvas ref={complexRef} />
              </div>
            </div>
            <LectureNumbers L={L} focus={scene.focus} rows={rows} t={t} />
            {seaOpen ? (
              <div className="hs-card hs-lec-sea">
                <h3>
                  <span>{L.lecSea}</span>
                  <span className={view.playing ? "hs-lec-seanote hs-true" : "hs-lec-seanote"}>{view.playing ? L.legendTrue : L.pausedParticles}</span>
                  <button type="button" className="hs-btn" onMouseDown={noFocus} onClick={() => setSeaOpen(false)}>
                    {L.lecSeaHide}
                  </button>
                </h3>
                <div className="hs-lec-sea-row" style={{ gridTemplateColumns: `repeat(${facts.length}, minmax(0, 1fr))` }}>
                  {facts.map((f, i) => (
                    <div className="hs-window" key={`${key}-${i}`}>
                      <canvas
                        ref={(el) => {
                          (seaRefs.current[i] ??= { trail: null, top: null }).trail = el;
                        }}
                      />
                      <canvas
                        ref={(el) => {
                          (seaRefs.current[i] ??= { trail: null, top: null }).top = el;
                        }}
                      />
                      <div className="hs-lec-wlabel" style={{ color: RUN_COLORS[i] }}>
                        <LineSwatch color={RUN_COLORS[i]} dash={LINE_DASHES[i]} />
                        {runNames[i]}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="hs-card hs-lec-sea-folded">
                <h3>
                  <span>{L.lecSea}</span>
                </h3>
                <button type="button" className="hs-btn" onMouseDown={noFocus} onClick={() => setSeaOpen(true)}>
                  {L.lecSeaShow}
                </button>
              </div>
            )}
            <LectureQuestion
              L={L}
              stage={view.qa}
              answer={answer}
              labelOf={(i) => runNames[i] ?? ""}
              onReveal={() => dispatch({ type: "reveal" })}
              onClose={() => dispatch({ type: "closeQuestion" })}
            />
          </section>
        </main>

        <footer className="hs-bottom">
          <div className="hs-timebar">
            <button type="button" className="hs-play" aria-label={view.playing ? L.pause : L.play} onMouseDown={noFocus} onClick={() => dispatch({ type: "togglePlay" })}>
              {view.playing ? "❚❚" : "▶"}
            </button>
            <div className="hs-time">t = {fixed(t, 2)} h</div>
            <Timeline
              from={0}
              to={scene.end}
              t={t}
              segs={[{ from: 0, to: scene.end, color: "rgba(63,208,232,0.45)" }]}
              marks={[{ t: scene.pauseAt, label: fill(L.lecMark, { t: fixed(scene.pauseAt, 0) }) }]}
              onScrub={(x) => {
                scrubRef.current = true;
                dispatch({ type: "seek", t: x });
              }}
              onScrubEnd={() => {
                scrubRef.current = false;
              }}
            />
            <div className="hs-rate">
              <button type="button" className="hs-btn" title={L.slower} onMouseDown={noFocus} onClick={() => dispatch({ type: "rate", faster: false })}>
                −
              </button>
              <span>{fill(L.rateLabel, { r: fixed(view.rate, 2) })}</span>
              <button type="button" className="hs-btn" title={L.faster} onMouseDown={noFocus} onClick={() => dispatch({ type: "rate", faster: true })}>
                +
              </button>
            </div>
          </div>
          <div className="hs-lec-controls">
            <button type="button" className="hs-btn" disabled={index === 0} onMouseDown={noFocus} onClick={() => dispatch({ type: "back" })}>
              {L.lecBack}
            </button>
            {LECTURE_ORDER.map((k) => (
              <button key={k} type="button" className="hs-btn hs-chip9" aria-pressed={k === key} onMouseDown={noFocus} onClick={() => dispatch({ type: "goto", key: k })}>
                {k} · {shortKey(k)}
              </button>
            ))}
            <button type="button" className="hs-btn" disabled={index === LECTURE_ORDER.length - 1} onMouseDown={noFocus} onClick={() => dispatch({ type: "next" })}>
              {L.lecNext}
            </button>
            <span className="hs-lec-sep" />
            <button type="button" className={`hs-btn${view.qa === "hidden" ? "" : " hs-primary"}`} onMouseDown={noFocus} onClick={() => dispatch({ type: "question" })}>
              {qButton}
            </button>
            <button type="button" className="hs-btn" onMouseDown={noFocus} onClick={() => dispatch({ type: "reset" })}>
              {L.reset}
            </button>
            <span className="hs-lec-status">{status}</span>
            <span className="hs-lec-keys">{L.lecKeys}</span>
          </div>
        </footer>
      </div>
    </div>
  );
}
