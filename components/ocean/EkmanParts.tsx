"use client";
/**
 * Round 18 (AG): what the two Ekman views share: the world their ocean is on, and the bar over the 3D
 * column (the two camera presets and the zoom). Both views keep one set of controls and one camera.
 */
import type { Dispatch, ReactNode } from "react";
import { fill, type LabelTable } from "@/lib/labels";
import { worldFactsText, worldName } from "@/lib/labels-ekman";
import { CAMERA_3D, CAMERA_ABOVE, isAbove, ZOOM_STEP, type Camera } from "@/lib/ocean/column";
import type { EkmanAction, EkmanControls } from "@/lib/ocean/ekman-lab";
import { trimFixed } from "@/lib/ocean/format";
import { WORLD_ORDER } from "@/lib/ocean/worlds";
import { noFocus } from "./ui";

/** Earth, Mars or the Moon: whose spin and, where the sea can be tilted (not `flat`), whose gravity. */
export function WorldControl({ L, c, dispatch, flat }: { L: LabelTable; c: EkmanControls; dispatch: Dispatch<EkmanAction>; flat: boolean }) {
  const e = L.ekman;
  return (
    <Choice label={e.worldLabel} note={worldFactsText(L, c.world, c.wind, flat)}>
      {WORLD_ORDER.map((id) => (
        <button onMouseDown={noFocus} key={id} type="button" aria-pressed={id === c.world} onClick={() => dispatch({ type: "controls", patch: { world: id } })}>
          {worldName(L, id)}
        </button>
      ))}
    </Choice>
  );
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

/** Over the column: 3D or from above, and the zoom (the only thing that changes the scale; its value resets it). */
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
