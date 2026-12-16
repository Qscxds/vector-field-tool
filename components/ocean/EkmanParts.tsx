"use client";
/**
 * Round 18 (AG), round 19 (AH): what the two Ekman views share: the rotation with its three presets, the
 * glide of the picture to new settings, and the bar over the 3D column (the two camera presets and the
 * zoom). Both views keep one set of controls and one camera.
 */
import { useEffect, useMemo, useRef, useState, type Dispatch, type ReactNode } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import { spinNoteText, spinText, worldName } from "@/lib/labels-ekman";
import { CAMERA_3D, CAMERA_ABOVE, isAbove, ZOOM_STEP, type Camera } from "@/lib/ocean/column";
import { glideStep, glidingOf, presetOf, RANGES, snapControls, type EkmanAction, type EkmanControls, type Gliding } from "@/lib/ocean/ekman-lab";
import { trimFixed } from "@/lib/ocean/format";
import { WORLD_ORDER } from "@/lib/ocean/worlds";
import { Hold, noFocus, Slider } from "./ui";

/**
 * The rotation, from none to twice the Earth's, with the Earth's, Mars's and the Moon's as presets. `per` is
 * the unit of time of the page's other numbers.
 */
export function RotationControl({ L, c, dispatch, per }: { L: LabelTable; c: EkmanControls; dispatch: Dispatch<EkmanAction>; per: "second" | "hour" }) {
  const e = L.ekman;
  const note = (of: EkmanControls) => <p className="oc-aside">{spinNoteText(L, of, per)}</p>;
  const preset = presetOf(c);
  // Held as tall as the longest text: a preset's, at a latitude where f has its sign and all its digits
  // (on the equator "f = 0" is a line shorter, and the sliders below would hop as the latitude passes it).
  const longest = WORLD_ORDER.map((id) => note(snapControls({ ...c, lat: -1 }, { world: id })));
  return (
    <Slider
      label={e.sliderSpin}
      value={c.spin}
      {...RANGES.spin}
      output={spinText(L, c.spin)}
      onChange={(v) => dispatch({ type: "controls", patch: { spin: v } })}
      note={<Hold variants={longest}>{note(c)}</Hold>}
    >
      <div className="oc-switch" role="group" aria-label={e.spinPresetsAria}>
        {WORLD_ORDER.map((id) => (
          <button onMouseDown={noFocus} key={id} type="button" aria-pressed={id === preset} onClick={() => dispatch({ type: "controls", patch: { world: id } })}>
            {worldName(L, id)}
          </button>
        ))}
      </div>
    </Slider>
  );
}

/** The controls a picture is drawn with, and the gravity that pulls on its tilted sea. */
export type Drawn = EkmanControls & { g: number };

/**
 * The controls the picture is drawn with: on their way to `c` (lib/ocean/ekman-lab `glideStep`) after a
 * preset or a step of the rotation or the wind, else `c` itself. Words and numbers beside the picture use `c`.
 */
export function useGlide(c: EkmanControls): Drawn {
  const to = useMemo(() => glidingOf(c), [c]);
  const [shown, setShown] = useState<Gliding>(to);
  const target = useRef<Gliding>(to);
  useEffect(() => {
    target.current = to;
  }, [to]);
  const moving = shown.spin !== to.spin || shown.wind !== to.wind || shown.g !== to.g;
  // One loop for as long as the picture lags, however often the target moves meanwhile: a loop begun anew
  // at every step of a dragged slider would never get a frame's time to move in.
  useEffect(() => {
    if (!moving) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let raf = 0;
    let last: number | null = null;
    const frame = (now: number) => {
      // The real time, however slow the frames: a slow computer sees fewer of them, not a longer way.
      const dt = last === null ? 1 / 60 : Math.max(0, (now - last) / 1000);
      last = now;
      setShown((s) => (calm ? target.current : glideStep(s, target.current, dt)));
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(raf);
  }, [moving]);
  return useMemo(() => ({ ...c, ...(moving ? shown : to) }), [c, shown, to, moving]);
}

/** A row of buttons of which one is on, in the controls column. */
export function Choice({ label, note, children }: { label: string; note?: string | null; children: ReactNode }) {
  return (
    <div className="oc-field">
      <span className="oc-fieldname">{label}</span>
      <div className="oc-switch" role="group" aria-label={label}>
        {children}
      </div>
      {note ? <p className="oc-aside">{note}</p> : null}
    </div>
  );
}

/** Over the column: 3D or from above, and the zoom (the only thing that changes the picture's size; its value resets it). */
export function ColumnBar({ L, camera, dispatch }: { L: LabelTable; camera: Camera; dispatch: Dispatch<EkmanAction> }) {
  const e = L.ekman;
  const above = isAbove(camera);
  const look = (c: Camera) => dispatch({ type: "camera", camera: { ...c, zoom: camera.zoom } });
  return (
    <div className="oc-figbar">
      <div className="oc-switch" role="group" aria-label={e.cameraAria}>
        <button onMouseDown={noFocus} type="button" aria-pressed={!above} onClick={() => look(CAMERA_3D)}>
          {e.view3d}
        </button>
        <button onMouseDown={noFocus} type="button" aria-pressed={above} onClick={() => look(CAMERA_ABOVE)}>
          {e.viewAbove}
        </button>
      </div>
      <div className="oc-zoom" role="group" aria-label={e.zoomAria}>
        <button onMouseDown={noFocus} type="button" className="oc-btn oc-step" aria-label={e.zoomOut} title={e.zoomOut} onClick={() => dispatch({ type: "zoom", factor: 1 / ZOOM_STEP })}>
          −
        </button>
        <button onMouseDown={noFocus} type="button" className="oc-zoomvalue" title={e.zoomReset} onClick={() => dispatch({ type: "zoom", factor: 1 / camera.zoom })}>
          {fill(e.zoomValue, { v: trimFixed(camera.zoom, 2) })}
        </button>
        <button onMouseDown={noFocus} type="button" className="oc-btn oc-step" aria-label={e.zoomIn} title={e.zoomIn} onClick={() => dispatch({ type: "zoom", factor: ZOOM_STEP })}>
          +
        </button>
      </div>
    </div>
  );
}
