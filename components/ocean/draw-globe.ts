/**
 * Round 14 (AC): the small globe in the corner of the ocean picture: graticule, the equator, the
 * observation latitude (cyan ring), the observation point (orange), and the Earth's axis with Ω.
 */
import { projectGlobe, type GlobeView } from "@/lib/ocean/globe";

export function drawGlobe(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  view: GlobeView,
  lat: number,
  label: string,
  fontPx: number,
): void {
  ctx.clearRect(0, 0, w, h);
  const R = Math.min(w, h) * 0.36;
  const cx = w / 2;
  const cy = h / 2 + fontPx * 0.2;
  const S = (p: { x: number; y: number }) => [cx + R * p.x, cy - R * p.y] as const;

  // Axis behind the globe (the southern half).
  const south = projectGlobe(view, -90, 0);
  const north = projectGlobe(view, 90, 0);
  ctx.strokeStyle = "rgba(241, 246, 251, 0.5)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  const [sx1, sy1] = S({ x: south.x * 1.28, y: south.y * 1.28 });
  ctx.moveTo(sx1, sy1);
  ctx.lineTo(cx, cy);
  ctx.stroke();

  // The sphere.
  const body = ctx.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  body.addColorStop(0, "#2a6fa3");
  body.addColorStop(0.7, "#0f3d66");
  body.addColorStop(1, "#082642");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(150, 200, 240, 0.5)";
  ctx.lineWidth = 1;
  ctx.stroke();

  const curve = (pts: { x: number; y: number; z: number }[], color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    let pen = false;
    for (const p of pts) {
      if (p.z < 0) {
        pen = false;
        continue;
      }
      const [x, y] = S(p);
      if (!pen) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
      pen = true;
    }
    ctx.stroke();
  };
  const parallel = (latDeg: number) => Array.from({ length: 121 }, (_, i) => projectGlobe(view, latDeg, i * 3));
  for (const la of [-60, -30, 30, 60]) curve(parallel(la), "rgba(150, 200, 240, 0.22)", 1);
  for (let lo = 0; lo < 360; lo += 30) {
    curve(Array.from({ length: 61 }, (_, i) => projectGlobe(view, -90 + i * 3, lo)), "rgba(150, 200, 240, 0.18)", 1);
  }
  curve(parallel(0), "rgba(241, 246, 251, 0.7)", 1.4);
  curve(parallel(lat), "#3fd0e8", 2.2);

  // Axis in front (the northern half) with the rotation arrow.
  ctx.strokeStyle = "rgba(241, 246, 251, 0.8)";
  ctx.lineWidth = 1.5;
  const [nx, ny] = S({ x: north.x * 1.32, y: north.y * 1.32 });
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(nx, ny);
  ctx.stroke();
  ctx.fillStyle = "rgba(241, 246, 251, 0.9)";
  ctx.font = `700 ${(fontPx * 0.85).toFixed(1)}px system-ui, sans-serif`;
  ctx.textAlign = "left";
  ctx.fillText("Ω", nx + 5, ny + 4);
  ctx.beginPath();
  ctx.ellipse(nx, ny + 6, 9, 3, 0, Math.PI * 0.1, Math.PI * 1.75);
  ctx.stroke();

  // Observation point.
  const o = projectGlobe(view, lat, view.lon);
  const [ox, oy] = S(o);
  ctx.fillStyle = "#ff9f1c";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(ox, oy, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = "#f1f6fb";
  ctx.font = `700 ${(fontPx * 0.9).toFixed(1)}px system-ui, sans-serif`;
  ctx.textAlign = "center";
  ctx.fillText(label, cx, h - fontPx * 0.4);
}
