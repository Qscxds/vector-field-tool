"use client";
/**
 * Round 14 (AC): the Hurricane & Ocean Current Simulator, a full-screen 16:9 presentation.
 * Left (60 %): the real world — particles carried by the ocean's velocity field, the hurricane's
 * cloud, the buoy with its track, velocity and push. Right (40 %): the mathematics — the buoy's
 * equation, the velocity phase portrait, the eigenvalues in the complex plane, the classification
 * and velocity against time. One clock drives everything; keys 1-9 choose the scenes.
 *
 * Every number comes from lib/ocean (pure, tested). This file owns the clock, the cameras, the
 * particles and the drawing loop; React renders the panels at about 10 Hz from a snapshot.
 *
 * Round 15 (AD): ?mode=lecture opens the lecture mode instead (LectureSimulator: scenes 9 -> 7 -> 6,
 * mathematics first); without it this full simulator, scenes 1-9, is unchanged.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { fill, labels, type Locale } from "@/lib/labels";
import { approachCamera, closeUpCamera, particleBoost, STORM_CAMERA, viewBounds, type Camera } from "@/lib/ocean/camera";
import { directionKey, fixed } from "@/lib/ocean/format";
import { latitudeAt, tiltFor, type GlobeView } from "@/lib/ocean/globe";
import { lectureQuery, type HurricaneEntry } from "@/lib/ocean/lecture";
import { advectParticles, createParticles, scatterParticles, type Particles } from "@/lib/ocean/particles";
import { cellCount, type BuoyState } from "@/lib/ocean/run";
import {
  K_MAX,
  K_STEP,
  LAT_PRESETS,
  RUN_COLORS,
  SCENES,
  sceneById,
  sceneByKey,
  snapK,
  snapLat,
  type Controls,
  type SceneDef,
  type SceneId,
} from "@/lib/ocean/scenes";
import { forcingStartTime, prepareRun, type PreparedRun } from "@/lib/ocean/simulation";
import { drawChart, drawComplexPlane, drawPhasePortrait, type Series } from "./draw-math";
import { drawGlobe } from "./draw-globe";
import { drawOceanTop, drawParticles, fitCanvas, type TrackPoint } from "./draw-ocean";
import {
  ClassificationCard,
  CompareTable,
  EquationCard,
  HelpPanel,
  Legend,
  QuestionCard,
  Readout,
  SCENE_KEYS,
  Timeline,
  kindName,
  latitudeText,
  rotationName,
  type OL,
} from "./panels";
import { LectureSimulator } from "./LectureSimulator";
import { HS_CSS } from "./styles";

type WindowCanvases = { trail: HTMLCanvasElement | null; top: HTMLCanvasElement | null };

type WinSnap = { buoy: BuoyState; release: BuoyState; phase: "before" | "during" | "after"; speed: number };
type Snapshot = { t: number; wins: WinSnap[] };

type Live = {
  ready: boolean;
  forcingStart: number;
  scene: SceneDef;
  runs: PreparedRun[];
  controls: Controls;
  rate: number;
  playing: boolean;
  zoom: boolean;
  from: number;
  to: number;
  fontPx: number;
  L: OL;
};

const HISTORY_MAX = 1400;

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

/** The buoy's state where its free motion starts: t = 0 (after the storm, or at the start of a free run). */
function releaseOf(run: PreparedRun): BuoyState {
  return run.buoyAt(0);
}

/** The close-up: the frictionless track from the release over the timeline (independent of k). */
function closeUpOf(run: PreparedRun, horizon: number, aspect: number): Camera {
  const r = releaseOf(run);
  return closeUpCamera(r.x, r.y, r.u, r.v, run.params.f, horizon, aspect);
}

/** The hour-6 question is about 30N with k = 0.03: it is asked only while the controls are the scene's own. */
function questionFits(scene: SceneDef, controls: Controls): boolean {
  return scene.question !== null && controls.lat === scene.controls.lat && controls.k === scene.controls.k;
}

/** The page's client root: the lecture mode (?mode=lecture) or the full simulator. */
export function HurricaneSimulator({ initialLocale, entry }: { initialLocale: Locale | null; entry?: HurricaneEntry }) {
  if (entry?.lecture) return <LectureSimulator initialLocale={initialLocale} initialScene={entry.scene} />;
  return <FullSimulator initialLocale={initialLocale} />;
}

function FullSimulator({ initialLocale }: { initialLocale: Locale | null }) {
  const [locale, setLocale] = useState<Locale>(initialLocale ?? "en");
  const L = labels(locale).ocean;
  const [ready, setReady] = useState(false);
  const [sceneId, setSceneId] = useState<SceneId>("before");
  const scene = sceneById(sceneId);
  const [controls, setControls] = useState<Controls>(scene.controls);
  const [playing, setPlaying] = useState(false);
  const [rate, setRate] = useState(scene.rate);
  const [zoom, setZoom] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [help, setHelp] = useState(false);
  const [question, setQuestion] = useState<0 | 1 | 2>(0);
  const [titleCard, setTitleCard] = useState<{ n: number; id: SceneId; visible: boolean } | null>(null);
  const [veil, setVeil] = useState(false);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [stage, setStage] = useState({ w: 1280, h: 720 });

  const marks = useMemo(() => ({ forcingStart: ready ? forcingStartTime() : -19.3 }), [ready]);
  const { k: controlK, lat: controlLat } = controls;
  const runs = useMemo(
    () => (ready ? sceneById(sceneId).runs({ k: controlK, lat: controlLat }).map((spec) => prepareRun(spec)) : []),
    [ready, sceneId, controlK, controlLat],
  );
  const timeline = scene.timeline(marks);
  const fontPx = stage.w * 0.0085;

  const tRef = useRef(scene.start(marks));
  const live = useRef<Live | null>(null);
  const winRefs = useRef<WindowCanvases[]>([]);
  const phaseRef = useRef<HTMLCanvasElement | null>(null);
  const complexRef = useRef<HTMLCanvasElement | null>(null);
  const chartRef = useRef<HTMLCanvasElement | null>(null);
  const globeRef = useRef<HTMLCanvasElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<(Particles | null)[]>([]);
  const fieldsRef = useRef<Float32Array[]>([]);
  const camsRef = useRef<(Camera | null)[]>([]);
  const historyRef = useRef(Array.from({ length: 3 }, newSeries));
  const ghostsRef = useRef<{ k: number; f: number }[][]>([[], [], []]);
  const lastParamsRef = useRef<{ k: number; f: number }[]>([]);
  const animRef = useRef<{ from: number; to: number; start: number; dur: number } | null>(null);
  const globeView = useRef<GlobeView>({ lon: -40, tilt: 10 });
  const scrubRef = useRef<boolean>(false);
  const zoomTimer = useRef<number | null>(null);
  const titleTimer = useRef<number | null>(null);
  const titleCount = useRef(0);
  const scatterRef = useRef<boolean[]>([true, true, true]);

  useEffect(() => {
    setReady(true);
    tRef.current = sceneById("before").start({ forcingStart: forcingStartTime() });
  }, []);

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

  useLayoutEffect(() => {
    live.current = { ready, forcingStart: marks.forcingStart, scene, runs, controls, rate, playing, zoom, from: timeline.from, to: timeline.to, fontPx, L };
  });

  const showTitle = useCallback((id: SceneId) => {
    titleCount.current += 1;
    const n = titleCount.current;
    setTitleCard({ n, id, visible: true });
    if (titleTimer.current) window.clearTimeout(titleTimer.current);
    titleTimer.current = window.setTimeout(() => setTitleCard((c) => (c && c.n === n ? { ...c, visible: false } : c)), 2300);
  }, []);

  const goScene = useCallback(
    (id: SceneId) => {
      const lv = live.current;
      const next = sceneById(id);
      const prev = lv?.scene ?? next;
      const smooth = prev.layout === next.layout && prev.kind === next.kind && prev.id !== next.id;
      if (zoomTimer.current) window.clearTimeout(zoomTimer.current);
      setSceneId(id);
      if (smooth && lv) {
        animRef.current = { from: lv.controls.k, to: next.controls.k, start: performance.now(), dur: 900 };
        setControls({ k: lv.controls.k, lat: next.controls.lat });
      } else {
        animRef.current = null;
        setControls(next.controls);
        setVeil(true);
        requestAnimationFrame(() => requestAnimationFrame(() => setVeil(false)));
      }
      tRef.current = next.start(marks);
      setRate(next.rate);
      setPlaying(true);
      setQuestion(0);
      setZoom(next.camera === "buoy");
      if (next.camera === "stormThenBuoy") zoomTimer.current = window.setTimeout(() => setZoom(true), 1600);
      ghostsRef.current = [[], [], []];
      scatterRef.current = [true, true, true];
      if (prev.layout !== next.layout || next.layout === "compare") {
        particlesRef.current = [];
        camsRef.current = [];
      }
      showTitle(id);
    },
    [marks, showTitle],
  );

  const togglePlay = useCallback(() => {
    const lv = live.current;
    if (!lv) return;
    if (!lv.playing && tRef.current >= lv.to - 1e-9) tRef.current = lv.from;
    setPlaying((p) => !p);
  }, []);

  const setK = useCallback((k: number) => {
    animRef.current = null;
    setControls((c) => ({ ...c, k: snapK(k) }));
  }, []);
  const setLat = useCallback((lat: number) => setControls((c) => ({ ...c, lat: snapLat(lat) })), []);

  const sweepK = useCallback(() => {
    const lv = live.current;
    if (!lv || !lv.scene.adjustable.k) return;
    const to = lv.controls.k >= 0.075 ? 0 : 0.15;
    animRef.current = { from: lv.controls.k, to, start: performance.now(), dur: 5000 };
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) void document.exitFullscreen();
    else void rootRef.current?.requestFullscreen?.();
  }, []);

  // Keyboard: the presentation's remote control.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "SELECT" || target.tagName === "TEXTAREA") && !(e.key === " " || e.key === "Escape")) {
        if (target.getAttribute("type") === "range" && (e.key.startsWith("Arrow") || e.key === "Home" || e.key === "End")) return;
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const lv = live.current;
      if (!lv) return;
      const s = sceneByKey(e.key);
      if (s) {
        e.preventDefault();
        goScene(s.id);
        return;
      }
      switch (e.key) {
        case " ":
          e.preventDefault();
          togglePlay();
          break;
        case "r":
        case "R":
          goScene(lv.scene.id);
          break;
        case "f":
        case "F":
          toggleFullscreen();
          break;
        case "h":
        case "H":
          setShowControls((v) => !v);
          break;
        case "q":
        case "Q":
          if (questionFits(lv.scene, lv.controls)) setQuestion((q) => (q === 0 ? 1 : q === 1 ? 2 : 0));
          break;
        case "z":
        case "Z":
          if (lv.scene.layout === "single") setZoom((z) => !z);
          break;
        case "n":
        case "N":
          if (lv.scene.adjustable.lat) setControls((c) => ({ ...c, lat: -c.lat }));
          break;
        case "k":
        case "K":
          sweepK();
          break;
        case "ArrowLeft":
        case "ArrowRight": {
          e.preventDefault();
          const d = (e.key === "ArrowLeft" ? -1 : 1) * (e.shiftKey ? 6 : 1);
          tRef.current = Math.min(lv.to, Math.max(lv.from, tRef.current + d));
          break;
        }
        case "[":
          setRate((r) => Math.max(0.1, Math.round((r / 1.5) * 100) / 100));
          break;
        case "]":
          setRate((r) => Math.min(8, Math.round(r * 1.5 * 100) / 100));
          break;
        case "?":
          setHelp((h) => !h);
          break;
        case "Escape":
          setHelp(false);
          setQuestion(0);
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goScene, togglePlay, toggleFullscreen, sweepK]);

  // The clock, the cameras, the particles and every canvas, once per animation frame.
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let lastSnap = 0;
    const ghostClocks = [0, 0, 0];
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const lv = live.current;
      if (!lv || !lv.ready || lv.runs.length === 0) return;
      const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
      last = now;

      // Animated control (scene transitions and the k sweep).
      const anim = animRef.current;
      if (anim) {
        const s = Math.min(1, (now - anim.start) / anim.dur);
        const e = s * s * (3 - 2 * s);
        const k = snapK(anim.from + (anim.to - anim.from) * e);
        if (k !== lv.controls.k) setControls((c) => ({ ...c, k }));
        if (s >= 1) animRef.current = null;
      }

      // The clock.
      if (lv.playing && !scrubRef.current) {
        const prev = tRef.current;
        let t = prev + lv.rate * dt;
        const ap = lv.scene.autoPause({ forcingStart: lv.forcingStart });
        if (ap !== null && prev < ap - 1e-9 && t >= ap) {
          t = ap;
          setPlaying(false);
          if (lv.scene.question === "velocityPosition" && questionFits(lv.scene, lv.controls)) setQuestion(1);
        }
        if (t >= lv.to) {
          t = lv.to;
          setPlaying(false);
        }
        tRef.current = t;
      }
      const t = tRef.current;
      const particleHours = lv.rate * dt;

      // Eigenvalue ghosts: remember where the eigenvalues were while a control moves.
      lv.runs.forEach((run, i) => {
        const lp = lastParamsRef.current[i];
        const g = ghostsRef.current[i] ?? (ghostsRef.current[i] = []);
        if (lp && (lp.k !== run.params.k || lp.f !== run.params.f)) {
          g.push({ ...lp });
          if (g.length > 28) g.shift();
        } else if (g.length && now - (ghostClocks[i] ?? 0) > 60) {
          g.shift();
          ghostClocks[i] = now;
        }
        lastParamsRef.current[i] = { ...run.params };
      });

      // Each ocean window.
      const histories = historyRef.current;
      lv.runs.forEach((run, i) => {
        const cv = winRefs.current[i];
        if (!cv || !cv.trail || !cv.top) return;
        const trail = fitCanvas(cv.trail);
        const top = fitCanvas(cv.top);
        if (!trail || !top) return;
        const { w, h } = top;

        // Camera: smooth approach to the target (log scale), the overview or the close-up.
        const closeUp = lv.scene.layout === "compare" || lv.zoom;
        const target = closeUp ? closeUpOf(run, lv.to, w / h) : STORM_CAMERA;
        let cam = camsRef.current[i] ?? target;
        cam = approachCamera(cam, target, 1 - Math.exp(-dt / 0.42));
        const scaleGap = Math.abs(Math.log(cam.halfWidth / target.halfWidth));
        const centerGap = Math.hypot(cam.cx - target.cx, cam.cy - target.cy) / target.halfWidth;
        if (scaleGap < 0.004 && centerGap < 0.003) cam = target;
        const zooming = scaleGap > 0.02;
        const moving = zooming || centerGap > 0.003 || trail.resized;
        camsRef.current[i] = cam;

        // The field now, and the particles it carries.
        const cells2 = 2 * cellCount(run.grid);
        let field = fieldsRef.current[i];
        if (!field || field.length !== cells2) field = fieldsRef.current[i] = new Float32Array(cells2);
        run.fieldAt(t, field);
        let ps = particlesRef.current[i];
        const bounds = viewBounds(cam, w, h);
        const wanted = Math.round(Math.min(9000, Math.max(1500, (w * h) / 140)));
        if (!ps || (trail.resized && Math.abs(wanted - ps.n) > 0.2 * ps.n)) {
          // A new window size (full screen) gets the density of a fresh start.
          ps = particlesRef.current[i] = createParticles(wanted, 7919 * (i + 1));
          scatterParticles(ps, bounds);
        }
        if (zooming) {
          trail.ctx.clearRect(0, 0, w, h);
          scatterRef.current[i] = true;
        } else {
          if (scatterRef.current[i]) {
            scatterParticles(ps, bounds);
            scatterRef.current[i] = false;
          }
          advectParticles(ps, field, run.grid, particleHours, particleBoost(cam), dt, bounds);
          drawParticles(trail.ctx, w, h, ps, cam, moving ? 0 : Math.pow(0.962, dt * 60));
        }

        // History of the buoy on a fixed grid of times (so the curves do not shimmer), plus "now".
        const hs = histories[i];
        const step = Math.max(0.1, (lv.to - lv.from) / (HISTORY_MAX - 2));
        let n = 0;
        for (let s = lv.from; s < t && n < HISTORY_MAX - 1; s += step) {
          const b = run.buoyAt(s);
          hs.t[n] = s;
          hs.u[n] = b.u;
          hs.v[n] = b.v;
          hs.x[n] = b.x;
          hs.y[n] = b.y;
          n++;
        }
        const now = run.buoyAt(t);
        hs.t[n] = t;
        hs.u[n] = now.u;
        hs.v[n] = now.v;
        hs.x[n] = now.x;
        hs.y[n] = now.y;
        hs.n = n + 1;

        const trackFrom = run.storm ? run.forcingStart : 0;
        const track: TrackPoint[] = [];
        for (let j = 0; j < hs.n; j++) if (hs.t[j] >= trackFrom - 1e-9) track.push({ x: hs.x[j], y: hs.y[j], after: hs.t[j] >= 0 });
        const release = releaseOf(run);
        const storm = run.storm;
        drawOceanTop(top.ctx, w, h, {
          t,
          camera: cam,
          storm: lv.scene.layout === "single" ? storm : null,
          buoy: now,
          buoyColor: lv.scene.layout === "compare" ? RUN_COLORS[i] : RUN_COLORS[0],
          track,
          release: { x: release.x, y: release.y },
          releaseLabel: lv.L.releaseLabel,
          stormLabel: fill(lv.L.stormLabel, { v: storm ? String(storm.vmax) : "" }),
          stormDistanceLabel: (d) => fill(lv.L.stormAway, { d: Math.round(d) }),
          velocityLabel: lv.L.velocityArrow,
          forceLabel: lv.L.forceArrow,
          arrowPerMs: Math.min(w, h) * 0.13,
          arrowPerForce: Math.min(w, h) * 0.05,
          showScale: true,
          northLabel: lv.L.northArrow,
          fontPx: lv.fontPx,
          showDisplacement: t > 0,
        });
      });

      // The mathematics.
      const series = lv.runs.map((run, i) => {
        const hs = histories[i];
        const from = run.storm ? run.forcingStart : 0;
        let j0 = 0;
        while (j0 < hs.n - 1 && hs.t[j0] < from - 1e-9) j0++;
        return {
          all: hs as Series,
          trail: { t: hs.t.subarray(j0, hs.n), u: hs.u.subarray(j0, hs.n), v: hs.v.subarray(j0, hs.n), n: hs.n - j0 } as Series,
        };
      });
      const single = lv.scene.layout === "single";
      const colors = single ? [RUN_COLORS[0]] : RUN_COLORS.slice(0, lv.runs.length);
      const phase = phaseRef.current && fitCanvas(phaseRef.current);
      if (phase) {
        drawPhasePortrait(phase.ctx, phase.w, phase.h, {
          runs: lv.runs.map((run, i) => {
            const now = run.buoyAt(t);
            const rel = releaseOf(run);
            return {
              params: run.params,
              color: colors[i],
              history: series[i].trail,
              now: { u: now.u, v: now.v, fx: now.fx, fy: now.fy },
              release: t >= 0 ? { u: rel.u, v: rel.v } : null,
            };
          }),
          showField: single,
          axisU: lv.L.phaseAxisU,
          axisV: lv.L.phaseAxisV,
          fontPx: lv.fontPx,
        });
      }
      const cx = complexRef.current && fitCanvas(complexRef.current);
      if (cx) {
        drawComplexPlane(cx.ctx, cx.w, cx.h, {
          runs: lv.runs.map((run, i) => ({ params: run.params, color: colors[i], ghosts: ghostsRef.current[i] ?? [] })),
          stable: lv.L.complexStable,
          unstable: lv.L.complexUnstable,
          axisRe: lv.L.complexRe,
          axisIm: lv.L.complexIm,
          vectors: single || lv.scene.id === "hemispheres",
          valueText: (r) => `λ = ${r.params.k === 0 ? "" : fixed(-r.params.k, 3) + " "}± ${fixed(Math.abs(r.params.f), 3)}i`,
          fontPx: lv.fontPx,
        });
      }
      const ch = chartRef.current && fitCanvas(chartRef.current);
      if (ch) {
        const run0 = lv.runs[0];
        drawChart(ch.ctx, ch.w, ch.h, {
          from: lv.from,
          to: lv.to,
          t,
          single,
          runs: lv.runs.map((run, i) => ({ color: colors[i], history: series[i].all, label: windowLabel(lv.L, lv.scene, run) })),
          storm: run0.storm ? { from: run0.forcingStart, to: 0 } : null,
          labels: { u: lv.L.chartU, v: lv.L.chartV, speed: lv.L.chartSpeed, axisT: lv.L.chartAxisT },
          fontPx: lv.fontPx,
        });
      }
      const gl = globeRef.current && fitCanvas(globeRef.current);
      if (gl) {
        const gv = globeView.current;
        gv.lon = (gv.lon + dt * 8) % 360;
        gv.tilt += (tiltFor(lv.controls.lat) - gv.tilt) * (1 - Math.exp(-dt / 0.3));
        drawGlobe(gl.ctx, gl.w, gl.h, gv, lv.controls.lat, latitudeText(lv.L, lv.controls.lat), lv.fontPx);
      }

      if (now - lastSnap > 90) {
        lastSnap = now;
        setSnap({
          t,
          wins: lv.runs.map((run) => {
            const b = run.buoyAt(t);
            return { buoy: b, release: releaseOf(run), phase: run.phaseAt(t), speed: Math.hypot(b.u, b.v) };
          }),
        });
      }
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, []);

  const onGlobe = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!scene.adjustable.lat) return;
    const el = e.currentTarget.querySelector("canvas");
    if (!el) return;
    const r = el.getBoundingClientRect();
    const R = Math.min(r.width, r.height) * 0.36;
    const x = (e.clientX - r.left - r.width / 2) / R;
    const y = -(e.clientY - r.top - (r.height / 2 + fontPx * 0.2)) / R;
    const lat = latitudeAt(globeView.current, x, y);
    if (lat !== null) setLat(lat);
  };

  const single = scene.layout === "single";
  const run0 = runs[0];
  const w0 = snap?.wins[0];
  const tNow = snap?.t ?? tRef.current;
  const storm = run0?.storm ?? null;
  const forced = !!storm;
  const phaseName = !w0 ? "" : !forced ? L.phaseFree : w0.phase === "before" ? L.phaseBefore : w0.phase === "during" ? L.phaseDuring : L.phaseAfter;
  const dispKey = !forced ? "readDispFree" : w0 && w0.phase === "after" ? "readDispSinceStop" : "readDispSinceArrive";
  const boost = camsRef.current[0] ? particleBoost(camsRef.current[0]) : 1;
  const [titleKey, subKey] = SCENE_KEYS[sceneId];
  const focusEigen = scene.focusEigen;
  const segs = forced
    ? [
        { from: timeline.from, to: marks.forcingStart, color: "rgba(120,170,215,0.25)" },
        { from: marks.forcingStart, to: 0, color: "rgba(255,93,115,0.55)" },
        { from: 0, to: timeline.to, color: "rgba(63,208,232,0.45)" },
      ]
    : [{ from: timeline.from, to: timeline.to, color: "rgba(63,208,232,0.45)" }];
  const tlMarks = forced
    ? [
        { t: marks.forcingStart, label: L.markArrive },
        { t: 0, label: L.markStop },
        { t: 6, label: L.markHour6 },
      ]
    : [{ t: 6, label: L.markHour6 }];

  const phasePortrait = (
    <div className={`hs-card hs-canvas-card${focusEigen ? "" : ""}`} key="phase">
      <h3>
        <span>{L.phaseTitle}</span>
      </h3>
      <div className="hs-canvas-box">
        <canvas ref={phaseRef} />
      </div>
      <div className="hs-foot">{single ? (forced && w0 && w0.phase === "during" ? L.phaseNoteForced : L.phaseNote) : L.phaseNoteCompare}</div>
    </div>
  );
  const complexPlane = (
    <div className={`hs-card hs-canvas-card${focusEigen ? " hs-focus" : ""}`} key="complex">
      <h3>
        <span>{L.complexTitle}</span>
      </h3>
      <div className="hs-canvas-box">
        <canvas ref={complexRef} />
      </div>
    </div>
  );

  return (
    <div className="hs-root" ref={rootRef}>
      <style>{HS_CSS}</style>
      <div className="hs-stage" style={{ width: stage.w, height: stage.h, fontSize: fontPx }}>
        <header className="hs-top">
          <div className="hs-brand">
            <span>◉</span> {L.title}
          </div>
          <div className="hs-scene-title">
            <b>
              {scene.key} · {L[titleKey]}
            </b>
            <small>{L[subKey]}</small>
          </div>
          <div className="hs-top-actions">
            <a className="hs-link" href={locale === "zh" ? "/?loc=zh" : "/"}>
              {L.backHome}
            </a>
            <a className="hs-link" href={`/hurricane${lectureQuery(locale, "9")}`}>
              {L.lecOpen}
            </a>
            <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => setLocale(locale === "zh" ? "en" : "zh")}>
              {L.switchLanguage}
            </button>
            <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => setHelp((h) => !h)}>
              {L.shortcutsButton}
            </button>
            <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={toggleFullscreen}>
              {L.fullscreenButton}
            </button>
          </div>
        </header>

        <main className="hs-main">
          <section className="hs-left" aria-label={L.realWorld}>
            <div className="hs-panel-label">{L.realWorld}</div>
            <div className="hs-windows" style={{ gridTemplateColumns: `repeat(${single ? 1 : runs.length || 1}, minmax(0, 1fr))` }}>
              {(single ? [0] : runs.map((_, i) => i)).map((i) => (
                <div className="hs-window" key={`${scene.layout}-${i}`}>
                  <canvas
                    ref={(el) => {
                      (winRefs.current[i] ??= { trail: null, top: null }).trail = el;
                    }}
                  />
                  <canvas
                    ref={(el) => {
                      (winRefs.current[i] ??= { trail: null, top: null }).top = el;
                    }}
                  />
                  {!single && runs[i] && snap?.wins[i] && (
                    <>
                      <div className="hs-win-head" style={{ color: RUN_COLORS[i] }}>
                        <b>{windowLabel(L, scene, runs[i])}</b>
                        <div>
                          {kindName(L, runs[i].params)} · {rotationName(L, runs[i].params)}
                        </div>
                      </div>
                      <div className="hs-win-foot">
                        <span style={{ color: RUN_COLORS[i] }}>{fill(L.compareSpeedNow, { s: fixed(snap.wins[i].speed, 3) })}</span>
                        <span>{fill(L.compareTurns, { n: fixed((Math.abs(runs[i].params.f) * Math.max(0, tNow)) / (2 * Math.PI), 2) })}</span>
                        <span>{runs[i].params.f === 0 ? L.noPeriod : `T = ${fixed((2 * Math.PI) / Math.abs(runs[i].params.f), 2)} h`}</span>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
            {single && w0 && (
              <>
                <div className="hs-phase-tag">
                  <b className={w0.phase === "during" ? "hs-during" : w0.phase === "after" ? "hs-after" : ""}>{phaseName}</b>
                  <div className="hs-clock">t = {fixed(tNow, 2)} h</div>
                  <div className="hs-note">{forced ? L.timeNoteStorm : L.timeNoteFree}</div>
                  {!playing && <div className="hs-paused">{L.pausedParticles}</div>}
                </div>
                <Readout L={L} buoy={w0.buoy} release={dispKey === "readDispSinceArrive" ? { x: 0, y: 0 } : w0.release} dispKey={dispKey} forced={forced} />
                <Legend L={L} boost={boost} forced={forced} />
                <div className="hs-globe" onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); onGlobe(e); }} onPointerMove={(e) => { if (e.currentTarget.hasPointerCapture(e.pointerId)) onGlobe(e); }}>
                  <canvas ref={globeRef} />
                  <small>{L.globeHint}</small>
                </div>
                {storm && (
                  <div className="hs-panel-label" style={{ top: "auto", bottom: "0.4em", left: "50%", transform: "translateX(-50%)", textTransform: "none", letterSpacing: 0 }}>
                    {fill(L.stormInfo, { v: storm.vmax, dir: L[directionKey(storm.heading)], s: storm.speed })}
                  </div>
                )}
              </>
            )}
            {!single && !playing && (
              <div className="hs-phase-tag" style={{ top: "auto", bottom: "2.6em" }}>
                <div className="hs-paused">{L.pausedParticles}</div>
              </div>
            )}
            {!single && (
              <div className="hs-phase-tag" style={{ left: "auto", right: "0.8em", top: "0.3em", textAlign: "right" }}>
                <div className="hs-clock" style={{ fontSize: "1.2em" }}>t = {fixed(tNow, 2)} h</div>
              </div>
            )}
          </section>

          <section className="hs-right" aria-label={L.mathWorld}>
            <div className="hs-right-label">{L.mathWorld}</div>
            {run0 && (
              <EquationCard
                L={L}
                params={run0.params}
                lat={controls.lat}
                force={{ fx: w0?.buoy.fx ?? 0, fy: w0?.buoy.fy ?? 0 }}
                forced={forced}
                atRest={forced && !!w0 && w0.phase === "before"}
                compare={!single}
              />
            )}
            <div className="hs-row">{focusEigen ? [complexPlane, phasePortrait] : [phasePortrait, complexPlane]}</div>
            {run0 &&
              (single ? (
                <ClassificationCard L={L} params={run0.params} />
              ) : (
                <CompareTable L={L} rows={runs.map((r, i) => ({ color: RUN_COLORS[i], label: windowLabel(L, scene, r), params: r.params, lat: r.spec.lat }))} />
              ))}
            <div className="hs-card hs-canvas-card hs-chart">
              <h3>
                <span>{L.chartTitle}</span>
              </h3>
              <div className="hs-canvas-box">
                <canvas ref={chartRef} />
              </div>
            </div>
          </section>
        </main>

        <footer className="hs-bottom">
          <div className="hs-timebar">
            <button type="button" className="hs-play" aria-label={playing ? L.pause : L.play} onMouseDown={(e) => e.preventDefault()} onClick={togglePlay}>
              {playing ? "❚❚" : "▶"}
            </button>
            <div className="hs-time">t = {fixed(tNow, 2)} h</div>
            <Timeline
              from={timeline.from}
              to={timeline.to}
              t={tNow}
              segs={segs}
              marks={tlMarks}
              onScrub={(t) => {
                scrubRef.current = true;
                tRef.current = t;
              }}
              onScrubEnd={() => {
                scrubRef.current = false;
              }}
            />
            <div className="hs-rate">
              <button type="button" className="hs-btn" title={L.slower} onMouseDown={(e) => e.preventDefault()} onClick={() => setRate((r) => Math.max(0.1, Math.round((r / 1.5) * 100) / 100))}>
                −
              </button>
              <span>{fill(L.rateLabel, { r: fixed(rate, 2) })}</span>
              <button type="button" className="hs-btn" title={L.faster} onMouseDown={(e) => e.preventDefault()} onClick={() => setRate((r) => Math.min(8, Math.round(r * 1.5 * 100) / 100))}>
                +
              </button>
            </div>
          </div>
          {showControls ? (
            <div className="hs-controls">
              <div className="hs-scenes">
                {SCENES.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    className="hs-btn"
                    aria-pressed={s.id === sceneId}
                    title={`${L[SCENE_KEYS[s.id][0]]} — ${L[SCENE_KEYS[s.id][1]]}`}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => goScene(s.id)}
                  >
                    <kbd>{s.key}</kbd>
                    {L[SCENE_KEYS[s.id][2]]}
                  </button>
                ))}
              </div>
              <label className={`hs-slider${scene.adjustable.k ? "" : " hs-off"}`}>
                {L.kLabel}
                <input
                  type="range"
                  min={0}
                  max={K_MAX}
                  step={K_STEP}
                  value={controls.k}
                  disabled={!scene.adjustable.k}
                  onChange={(e) => setK(Number(e.target.value))}
                />
                <output>{fixed(controls.k, 3)} h⁻¹</output>
              </label>
              <label className={`hs-slider${scene.adjustable.lat ? "" : " hs-off"}`}>
                {L.latLabel}
                <input
                  type="range"
                  min={-90}
                  max={90}
                  step={1}
                  value={controls.lat}
                  disabled={!scene.adjustable.lat}
                  onChange={(e) => setLat(Number(e.target.value))}
                />
                <output>{latitudeText(L, controls.lat)}</output>
              </label>
              {scene.adjustable.lat && (
                <div className="hs-presets">
                  {LAT_PRESETS.map((p) => (
                    <button key={p} type="button" className="hs-btn" aria-pressed={controls.lat === p} onMouseDown={(e) => e.preventDefault()} onClick={() => setLat(p)}>
                      {p === 0 ? "0°" : fill(p > 0 ? L.latButtonNorth : L.latButtonSouth, { v: Math.abs(p) })}
                    </button>
                  ))}
                </div>
              )}
              {single && (
                <button type="button" className="hs-btn" aria-pressed={zoom} onMouseDown={(e) => e.preventDefault()} onClick={() => setZoom((z) => !z)}>
                  {zoom ? L.zoomOut : L.zoomIn}
                </button>
              )}
              {scene.adjustable.lat && (
                <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => setControls((c) => ({ ...c, lat: -c.lat }))}>
                  {L.flip}
                </button>
              )}
              {scene.adjustable.k && (
                <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={sweepK}>
                  {L.sweep}
                </button>
              )}
              <button type="button" className="hs-btn" onMouseDown={(e) => e.preventDefault()} onClick={() => goScene(sceneId)}>
                {L.reset}
              </button>
            </div>
          ) : (
            <div className="hs-hint">{L.controlsHint}</div>
          )}
        </footer>

        {titleCard && (
          <div className="hs-overlay hs-titlecard" style={{ opacity: titleCard.visible ? 1 : 0 }}>
            <b>
              <kbd>{sceneById(titleCard.id).key}</kbd>
              {L[SCENE_KEYS[titleCard.id][0]]}
            </b>
            <div>{L[SCENE_KEYS[titleCard.id][1]]}</div>
          </div>
        )}
        {question > 0 && scene.question && questionFits(scene, controls) && (
          <QuestionCard L={L} id={scene.question} answer={question === 2} onReveal={() => setQuestion(2)} onClose={() => setQuestion(0)} />
        )}
        {help && <HelpPanel L={L} onClose={() => setHelp(false)} />}
        <div className="hs-overlay hs-veil" style={{ opacity: veil ? 1 : 0, transition: veil ? "none" : undefined }} />
      </div>
    </div>
  );
}

/** A comparison window's name: its latitude, or its friction in the friction experiment. */
function windowLabel(L: OL, scene: SceneDef, run: PreparedRun): string {
  if (scene.id === "frictionCompare") return `k = ${fixed(run.spec.k, 3)} h⁻¹`;
  return latitudeText(L, run.spec.lat);
}
