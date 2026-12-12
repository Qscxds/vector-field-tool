/**
 * Round 14 (AC): one run of the simulator, ready to be drawn: a storm run (before / during / after
 * the hurricane, the push tabulated once and the cheap exact steps re-run for a new k or latitude)
 * or a free run (no storm; the wake the default storm left, the buoy from u = 1, v = 0).
 *
 * The Southern Hemisphere is the exact mirror image: the storm turns clockwise and moves along the
 * mirrored track, the push and the wake are mirrored (y -> -y, v -> -v). The buoy's starting
 * velocity u = 1, v = 0 is its own mirror image, so both hemispheres start from the same velocity.
 */
import { coriolis, type FlowParams } from "./physics";
import {
  cellCount,
  forcingTable,
  freeBuoyState,
  GRID,
  integrateField,
  mirrorField,
  mirrorTable,
  runBuoy,
  sampleField,
  sampleFreeField,
  buoyStateAt,
  type BuoyRun,
  type BuoyState,
  type FieldRun,
  type ForcingTable,
  type Grid,
} from "./run";
import {
  buoyForcing,
  DEFAULT_K,
  DEFAULT_LAT,
  forcingWindowAtBuoy,
  mirrorStorm,
  presentationStorm,
  type BuoyForcing,
  type Storm,
} from "./storm";

export type RunKind = "storm" | "free";
export type RunSpec = { kind: RunKind; k: number; lat: number };
export type Hemisphere = "north" | "south" | "equator";
export type Phase = "before" | "during" | "after";

export function hemisphereOf(lat: number): Hemisphere {
  return lat > 0 ? "north" : lat < 0 ? "south" : "equator";
}

export function paramsOf(spec: Pick<RunSpec, "k" | "lat">): FlowParams {
  return { k: spec.k, f: coriolis(spec.lat) };
}

type HemisphereData = { storm: Storm; table: ForcingTable; buoyForcing: BuoyForcing };

const cache: { north?: HemisphereData; south?: HemisphereData; wakeNorth?: Float32Array; wakeSouth?: Float32Array } = {};

/** The storm, its push on the map and at the buoy, for one hemisphere (computed once each). */
export function hemisphereData(h: Hemisphere): HemisphereData {
  const south = h === "south";
  if (!cache.north) {
    const storm = presentationStorm().storm;
    cache.north = { storm, table: forcingTable(storm, GRID), buoyForcing: buoyForcing(storm) };
  }
  if (!south) return cache.north;
  if (!cache.south) {
    const n = cache.north;
    const bf = n.buoyForcing;
    cache.south = {
      storm: mirrorStorm(n.storm),
      table: mirrorTable(n.table),
      buoyForcing: { t0: bf.t0, dt: bf.dt, fx: bf.fx.slice(), fy: bf.fy.map((v) => -v) },
    };
  }
  return cache.south;
}

/**
 * The wake: the field at t = 0 of the default storm run (30° N, k = 0.03), mirrored for the south.
 * A free run starts from it; the buoy's node there moves at about 1 m/s east.
 */
export function wakeField(h: Hemisphere): Float32Array {
  if (!cache.wakeNorth) {
    const d = hemisphereData("north");
    const run = integrateField(d.table, paramsOf({ k: DEFAULT_K, lat: DEFAULT_LAT }));
    const out = new Float32Array(2 * cellCount(GRID));
    sampleField(run, 0, out);
    cache.wakeNorth = out;
  }
  if (h !== "south") return cache.wakeNorth;
  if (!cache.wakeSouth) cache.wakeSouth = mirrorField(cache.wakeNorth, GRID);
  return cache.wakeSouth;
}

export type PreparedRun = {
  spec: RunSpec;
  params: FlowParams;
  hemisphere: Hemisphere;
  grid: Grid;
  /** The storm as drawn (mirrored in the south); null for a free run. */
  storm: Storm | null;
  /** The push at the buoy is non-zero on [forcingStart, 0) (storm runs). */
  forcingStart: number;
  buoyAt(t: number): BuoyState;
  /** Writes the field at t (u, v interleaved on the grid). */
  fieldAt(t: number, out: Float32Array): void;
  phaseAt(t: number): Phase;
};

export function prepareRun(spec: RunSpec): PreparedRun {
  const params = paramsOf(spec);
  const hemisphere = hemisphereOf(spec.lat);
  if (spec.kind === "storm") {
    const d = hemisphereData(hemisphere);
    const field: FieldRun = integrateField(d.table, params);
    const buoy: BuoyRun = runBuoy(d.buoyForcing, params);
    const start = forcingWindowAtBuoy(d.storm).start;
    return {
      spec,
      params,
      hemisphere,
      grid: GRID,
      storm: d.storm,
      forcingStart: start,
      buoyAt: (t) => buoyStateAt(buoy, t),
      fieldAt: (t, out) => sampleField(field, t, out),
      // The push is zero up to and including forcingStart (run.ts: t <= t0), so that instant is still "before".
      phaseAt: (t) => (t <= start ? "before" : t < 0 ? "during" : "after"),
    };
  }
  const w0 = wakeField(hemisphere);
  return {
    spec,
    params,
    hemisphere,
    grid: GRID,
    storm: null,
    forcingStart: 0,
    buoyAt: (t) => freeBuoyState(params, Math.max(0, t)),
    fieldAt: (t, out) => sampleFreeField(w0, params, Math.max(0, t), out),
    phaseAt: () => "after",
  };
}

/** The start of the push at the buoy (the same in both hemispheres): the "wind arrives" mark. */
export function forcingStartTime(): number {
  return forcingWindowAtBuoy(hemisphereData("north").storm).start;
}
