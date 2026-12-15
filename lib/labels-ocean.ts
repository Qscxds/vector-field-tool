/**
 * Round 16 (AE): the words of the ocean-current lab (/hurricane). Every sentence is a lib/labels
 * `ocean` template; every number comes from lib/ocean/experiments' closed forms.
 */
import { fill, type LabelTable } from "./labels";
import { experimentAnswer, type Current, type CurrentFacts, type ExperimentId } from "./ocean/experiments";
import { fixed, trimFixed } from "./ocean/format";

type O = LabelTable["ocean"];

const TITLE: Record<ExperimentId, keyof O> = { drag: "titleDrag", latitude: "titleLatitude", hemisphere: "titleHemisphere", explore: "titleExplore" };
const SUB: Record<ExperimentId, keyof O> = { drag: "subDrag", latitude: "subLatitude", hemisphere: "subHemisphere", explore: "subExplore" };
const NAME: Record<ExperimentId, keyof O> = { drag: "expDrag", latitude: "expLatitude", hemisphere: "expHemisphere", explore: "expExplore" };

export function experimentName(L: LabelTable, id: ExperimentId): string {
  return L.ocean[NAME[id]];
}
export function experimentTitle(L: LabelTable, id: ExperimentId): string {
  return L.ocean[TITLE[id]];
}
export function experimentSub(L: LabelTable, id: ExperimentId): string {
  return L.ocean[SUB[id]];
}

/** 30° N, 30° S, Equator (whole degrees). */
export function latitudeText(L: LabelTable, lat: number): string {
  const v = String(Math.round(Math.abs(lat)));
  if (v === "0") return L.ocean.latEquator;
  return fill(lat > 0 ? L.ocean.latNorth : L.ocean.latSouth, { v });
}

/** A drag value as short as it is exact: 0, 0.01, 0.03, 0.045. */
export function kText(k: number): string {
  return trimFixed(k, 3);
}

/** How a current is named in a table row: by the one factor its experiment changes. */
export function currentName(L: LabelTable, id: ExperimentId, c: Current): string {
  if (id === "drag") return fill(L.ocean.currentK, { k: kText(c.k) });
  if (id === "explore") return fill(L.ocean.currentBoth, { k: kText(c.k), lat: latitudeText(L, c.lat) });
  return latitudeText(L, c.lat);
}

/** λ = −k ± |f| i: "−0.03 ± 0.2625i", "±0.2625i" without drag, "−0.03 (twice)" on the equator. */
export function lambdaText(L: LabelTable, f: Pick<CurrentFacts, "re" | "im">): string {
  const re = trimFixed(f.re, 3);
  const im = fixed(f.im, 4);
  if (im === "0.0000") return fill(L.ocean.lambdaDouble, { re });
  if (re === "0") return fill(L.ocean.lambdaImag, { im });
  return fill(L.ocean.lambdaPair, { re, im });
}

/** One turn T = 2π/|f| in hours to 2 decimals, or "none" on the equator. */
export function periodText(L: LabelTable, f: Pick<CurrentFacts, "period">): string {
  return f.period === null ? L.ocean.noTurn : fixed(f.period, 2);
}

const KIND: Record<CurrentFacts["kind"], keyof O> = {
  spiralSink: "kindSpiralSink",
  spiralSource: "kindSpiralSource",
  center: "kindCenter",
  starSink: "kindStarSink",
  starSource: "kindStarSource",
  frozen: "kindFrozen",
};

/** "Spiral sink: asymptotically stable, turns clockwise." from the exact signs of k and f. */
export function classText(L: LabelTable, f: Pick<CurrentFacts, "kind" | "rotation" | "k">): string {
  const stability = f.k > 0 ? L.ocean.stableAsym : f.k < 0 ? L.ocean.unstable : L.ocean.stableNoDecay;
  const rotation = f.rotation === "clockwise" ? L.ocean.rotCw : f.rotation === "counterclockwise" ? L.ocean.rotCcw : L.ocean.rotNone;
  return fill(L.ocean.classLine, { kind: L.ocean[KIND[f.kind]], stability, rotation });
}

/** The answer's paragraphs at the experiment's mark, or null (explore asks nothing). */
export function answerText(L: LabelTable, id: ExperimentId): string[] | null {
  const a = experimentAnswer(id);
  if (!a) return null;
  const t = trimFixed(a.t, 1);
  const o = L.ocean;
  switch (id) {
    case "drag": {
      const [still, slowed] = a.rows;
      return [
        fill(o.ansDrag, {
          t,
          slow: fixed(slowed.at.speed, 3),
          fast: fixed(still.at.speed, 3),
          period: periodText(L, slowed.facts),
        }),
      ];
    }
    case "latitude": {
      const fastest = a.rows.reduce((best, r) => (r.facts.im > best.facts.im ? r : best));
      const periods = a.rows.map((r) => fill(o.periodAt, { T: periodText(L, r.facts), lat: latitudeText(L, r.current.lat) })).join(o.listSep);
      return [fill(o.ansLatitude, { fastest: latitudeText(L, fastest.current.lat), periods, speed: fixed(a.rows[0].at.speed, 3), t })];
    }
    case "hemisphere": {
      const [n, s] = a.rows;
      const north = latitudeText(L, n.current.lat);
      return [
        fill(o.ansHemisphere, {
          lambda: lambdaText(L, n.facts),
          north,
          south: latitudeText(L, s.current.lat),
          t,
          vN: fixed(n.at.v, 3),
          vS: fixed(s.at.v, 3),
          speed: fixed(n.at.speed, 3),
        }),
        fill(o.ansHemispherePosition, { north, east: fixed(n.at.x, 2), southKm: fixed(-n.at.y, 2) }),
      ];
    }
    case "explore":
      return null;
  }
}
